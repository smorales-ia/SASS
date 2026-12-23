/**
 * RF-18 · proveedor de cobro: la interfaz, la elección por `CAPABASE_COBRO`, el punto único que aplica los eventos de
 * pago, las rutas públicas de notificación y de vuelta, y que el manual no llama a ninguna pasarela. Datos inventados;
 * el correo es un doble, el orquestador de cobro es un simulado con espías y la base es un MemoryStore (o un FileStore
 * y PGlite en C5), nunca red. C27 se mide con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers, type Store } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { RUTAS } from "../src/api/rutas";
import { HttpError, sha256 } from "../src/util/misc";
import type { Pack } from "../src/types";
import type { EventoCobro, ProveedorCobro } from "../src/cobro/proveedor";
import { entrarComoOperador } from "./ayudantes/operador";

const T = Date.parse("2026-12-21T15:00:00.000Z");
const IP = "203.0.113.7";
const FIN_PRUEBA = "2026-12-30T00:00:00.000Z";
const RECIBO = "Recibimos el pago de $49.000 por el plan Inicial de Empresa Prueba, período diciembre de 2026. Gracias.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;

// El módulo `cobro/proveedor` lo crea esta tarea: se importa en el momento de usarlo (solo C1, C2 y C26), así el resto de
// los casos mide su comportamiento y no la existencia del archivo.
const RUTA_PROVEEDOR = fileURLToPath(new URL("../src/cobro/proveedor", import.meta.url));
const cobroFromEnv = async (env: Record<string, string | undefined>): Promise<ProveedorCobro> => {
  const mod = (await import(/* @vite-ignore */ RUTA_PROVEEDOR)) as { cobroFromEnv: (e: Record<string, string | undefined>) => ProveedorCobro };
  return mod.cobroFromEnv(env);
};

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; raw?: string; cabeceras?: Record<string, string>; ip?: string } = {}) {
  const [camino, consulta] = ruta.split("?");
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.cabeceras ?? {}),
    },
    body: init.raw !== undefined ? init.raw : init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (ms: number) => vi.setSystemTime(ms);
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Un `ProveedorCobro` de prueba con `id: "ensayo"` y métodos espía */
function simulado() {
  const espias = {
    iniciar: vi.fn(async (..._a: unknown[]) => ({ tipo: "redirigir", url: "https://pago.prueba.test/p-1" })),
    cambiarPlan: vi.fn(async (..._a: unknown[]) => undefined),
    cancelar: vi.fn(async (..._a: unknown[]) => undefined),
    reanudar: vi.fn(async (..._a: unknown[]) => undefined),
    procesarNotificacion: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
    sincronizar: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
  };
  return { id: "ensayo", ...espias } as unknown as ProveedorCobro & typeof espias;
}
type Simulado = ReturnType<typeof simulado>;
const llamadasDe = (s: Simulado) => Object.values({ i: s.iniciar, c: s.cambiarPlan, x: s.cancelar, r: s.reanudar, p: s.procesarNotificacion, s: s.sincronizar }).reduce((n, e) => n + e.mock.calls.length, 0);

const dirs: string[] = [];
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: Store;
  enviar: ReturnType<typeof vi.fn>;
  sim: Simulado | null;
  A: { oid: string; uid: string; cookie: string };
  B: { oid: string; uid: string; cookie: string };
}

async function mundo(o: { store?: Store; sim?: Simulado | null; correoApp?: boolean } = {}): Promise<Mundo> {
  enT(T);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-prov-"));
  dirs.push(dir);
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = o.store ?? new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  if (!(await store.collection<any>("planes").find()).length)
    for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
      await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const sim = o.sim === undefined ? simulado() : o.sim;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, ...(sim ? { cobro: sim } : {}) } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void (x.precioMensual = "49000"));
  await planes.update("profesional", (x) => void (x.precioMensual = "99000"));
  const h = createHandlers(app);
  const reg = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { oid: j.org.id as string, uid: j.user.id as string, cookie: cookieDe(res) };
  };
  const A = await reg("Empresa Prueba", "Ana Prueba", "admin@prueba.test");
  await store.collection<Ent>("users").insert({ id: "u_editor", orgId: A.oid, email: "editor@prueba.test", name: "Edu Editor", role: "editor", passwordHash: "x", createdAt: new Date(T).toISOString() });
  const B = await reg("Otra Empresa", "Beto Prueba", "admin@otra.test");
  await store.paraEmpresa(A.oid).collection<Ent>("suscripciones").update(`sus_${A.oid}`, (s) => {
    s.planId = "inicial";
  });
  await esperaReal(60); // los correos de verificación del registro no son de esta prueba
  enviar.mockClear();
  return { app, h, store, enviar, sim, A, B };
}

const subCol = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("suscripciones");
const subDe = async (w: Mundo, oid: string) => {
  const l = await subCol(w, oid).find();
  expect(l).toHaveLength(1);
  return l[0];
};
const fijarSub = (w: Mundo, cambios: Reg, oid = w.A.oid) =>
  subCol(w, oid).update(`sus_${oid}`, (s) => {
    for (const [k, v] of Object.entries(cambios)) {
      if (v === undefined) delete s[k];
      else s[k] = v;
    }
  });
const cobrosDe = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("cobros").find();
const avisosDe = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("avisos").find();
const eventosCobro = (w: Mundo) => w.store.collection<Ent>("eventos_cobro").find();
const deEvento = (l: Ent[], evento: string) => l.filter((a) => a.evento === evento);
const planDe = async (w: Mundo, id: string) => (await w.store.collection<Ent>("planes").get(id))!;

const E1 = (oid: string): EventoCobro => ({ tipo: "pago_confirmado", orgId: oid, idExterno: "pago-1", monto: "49000", moneda: "CLP", fecha: "2026-12-21", periodo: "2026-12" });
const E2 = (oid: string): EventoCobro => ({ tipo: "pago_rechazado", orgId: oid, idExterno: "pago-2", motivo: "Tarjeta rechazada de prueba" });
const M = (oid: string, id: string): EventoCobro => ({ ...(E1(oid) as Extract<EventoCobro, { tipo: "pago_confirmado" }>), idExterno: id });

/** Los dos avisos (app y correo) de un evento: del admin y de nadie más, con asunto y, si se da, cuerpo */
function avisosDelAdmin(l: Ent[], w: Mundo, evento: string, asunto: string, cuerpo?: string | RegExp) {
  const dados = deEvento(l, evento);
  expect(dados, evento).toHaveLength(2);
  expect(dados.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
  for (const a of dados) {
    expect(a.uid).toBe(w.A.uid);
    expect(a.asunto).toBe(asunto);
    if (typeof cuerpo === "string") expect(a.cuerpo).toBe(cuerpo);
    else if (cuerpo) expect(a.cuerpo).toMatch(cuerpo);
  }
  expect(l.filter((a) => a.uid === "u_editor")).toEqual([]);
  return dados;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  enT(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_COBRO", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-18 · proveedor de cobro", () => {
  it("C1 · sin proveedor configurado el cobro es manual", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const vacio = await cobroFromEnv({});
    const manual = await cobroFromEnv({ CAPABASE_COBRO: "manual" });
    expect(vacio.id).toBe("manual");
    expect(manual.id).toBe("manual");
    expect(warn).not.toHaveBeenCalled();
  });

  it("C2 · sin sus variables se usa manual y el log avisa una vez", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    for (const valor of ["mercadopago", "flow", "otro"]) {
      const antes = warn.mock.calls.length;
      const p = await cobroFromEnv({ CAPABASE_COBRO: valor });
      expect(p.id, valor).toBe("manual");
      expect(warn.mock.calls.length - antes, valor).toBe(1);
      const texto = String(warn.mock.calls[warn.mock.calls.length - 1][0]);
      expect(texto).toContain("CAPABASE_COBRO");
      expect(texto).toContain("manual");
    }
    // el motor lo elige una sola vez al arrancar
    warn.mockClear();
    vi.stubEnv("CAPABASE_COBRO", "mercadopago");
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-prov-"));
    dirs.push(dir);
    const store = new MemoryStore();
    // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
    for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
      await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
    const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo: { proveedor: "consola", enviar: async () => undefined } as Correo });
    await app.whenReady();
    await store.collection<Ent>("planes").update("inicial", (x) => void (x.precioMensual = "49000"));
    const plan = (await store.collection<Ent>("planes").get("inicial"))!;
    for (let i = 0; i < 3; i++) expect((app as any).cobro.proveedorPara(plan).id).toBe("manual");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("CAPABASE_COBRO");
  });

  it("C3 · un plan sin precio usa siempre manual", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubEnv("CAPABASE_COBRO", "manual");
    const w = await mundo();
    const cobro = (w.app as any).cobro;
    expect(cobro.proveedor.id).toBe("ensayo");
    expect(cobro.proveedorPara(await planDe(w, "inicial")).id).toBe("ensayo");
    expect(cobro.proveedorPara(await planDe(w, "empresa")).id).toBe("manual");
    expect(warn).not.toHaveBeenCalled();
  });

  it("C4 · un pago confirmado activa la cuenta con período nuevo y avisa", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "prueba", pruebaHasta: FIN_PRUEBA, periodoFin: FIN_PRUEBA });
    const antesB = structuredClone({ sub: await subDe(w, w.B.oid), cobros: await cobrosDe(w, w.B.oid), avisos: await avisosDe(w, w.B.oid) });
    await (w.app as any).cobro.aplicar("ensayo", [E1(w.A.oid)]);
    const cobros = await cobrosDe(w, w.A.oid);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ orgId: w.A.oid, estado: "pagado", proveedor: "ensayo", monto: "49000", moneda: "CLP", fecha: "2026-12-21", periodo: "2026-12", idExterno: "pago-1" });
    const sub = await subDe(w, w.A.oid);
    expect(sub).toMatchObject({ estado: "activa", proveedor: "ensayo", periodoInicio: "2026-12-21T15:00:00.000Z", periodoFin: "2027-01-21T15:00:00.000Z", pruebaHasta: FIN_PRUEBA });
    expect(sub.suspendidaPor).toBeUndefined();
    const eventos = await eventosCobro(w);
    expect(eventos.map((e) => e.id)).toEqual(["ensayo:pago-1"]);
    const dados = avisosDelAdmin(await avisosDe(w, w.A.oid), w, "pago_recibido", "Recibimos tu pago", RECIBO);
    for (const a of dados) expect(a.clave).toBe(sha256(`pago_recibido|${w.A.oid}|${w.A.uid}|2026-12`));
    expect({ sub: await subDe(w, w.B.oid), cobros: await cobrosDe(w, w.B.oid), avisos: await avisosDe(w, w.B.oid) }).toEqual(antesB);
  });

  it("C5 · un evento repetido se aplica una sola vez", async () => {
    vi.useRealTimers();
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-prov-db-"));
    dirs.push(tmp);
    const db = await PGlite.create();
    const casos: Array<[string, Store]> = [
      ["FileStore", new FileStore(tmp)],
      ["PostgresStore", new PostgresStore(db)],
    ];
    try {
      for (const [nombre, store] of casos) {
        const w = await mundo({ store });
        vi.useRealTimers();
        const E = E1(w.A.oid);
        const aplicar = (w.app as any).cobro.aplicar.bind((w.app as any).cobro);
        await aplicar("ensayo", [E]);
        await aplicar("ensayo", [E]);
        await Promise.all([aplicar("ensayo", [E]), aplicar("ensayo", [E])]);
        expect(await cobrosDe(w, w.A.oid), nombre).toHaveLength(1);
        expect((await eventosCobro(w)).map((e) => e.id), nombre).toEqual(["ensayo:pago-1"]);
        expect(deEvento(await avisosDe(w, w.A.oid), "pago_recibido"), nombre).toHaveLength(2);
      }
    } finally {
      await db.close();
    }
  }, 120_000);

  it("C6 · el pago manual en prueba empieza al fin de la prueba y no se duplica", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "prueba", pruebaHasta: FIN_PRUEBA, periodoFin: FIN_PRUEBA });
    await w.store.paraEmpresa(w.A.oid).collection<Ent>("cobros").insert({ id: "cob_manual1", orgId: w.A.oid, estado: "pagado", proveedor: "manual", monto: "49000", moneda: "CLP", fecha: "2026-12-21", periodo: "2026-12" });
    await (w.app as any).cobro.aplicar("manual", [M(w.A.oid, "cob_manual1")]);
    const cobros = await cobrosDe(w, w.A.oid);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ id: "cob_manual1", estado: "pagado" });
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "activa", proveedor: "manual", periodoInicio: "2026-12-30T00:00:00.000Z", periodoFin: "2027-01-30T00:00:00.000Z" });
    expect((await eventosCobro(w)).map((e) => e.id)).toEqual(["manual:cob_manual1"]);
  });

  it("C7 · el pago manual adelantado sigue desde el fin del período", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "activa", proveedor: "manual", periodoInicio: "2026-11-25T00:00:00.000Z", periodoFin: "2026-12-25T00:00:00.000Z" });
    await (w.app as any).cobro.aplicar("manual", [M(w.A.oid, "cob_manual2")]);
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "activa", periodoInicio: "2026-12-25T00:00:00.000Z", periodoFin: "2027-01-25T00:00:00.000Z" });
    expect(deEvento(await avisosDe(w, w.A.oid), "cuenta_reactivada")).toEqual([]);
    expect(deEvento(await avisosDe(w, w.A.oid), "pago_recibido")).toHaveLength(2); // gemelo de presencia: sí se aplicó
  });

  it("C8 · el pago manual atrasado empieza al aplicarse", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "pago_pendiente", periodoFin: "2026-12-10T00:00:00.000Z" });
    await (w.app as any).cobro.aplicar("manual", [M(w.A.oid, "cob_manual3")]);
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "activa", periodoInicio: "2026-12-21T15:00:00.000Z", periodoFin: "2027-01-21T15:00:00.000Z" });
  });

  it("C9 · un día que no existe cierra el último día del mes", async () => {
    for (const [reloj, fin] of [
      ["2027-01-31T15:00:00.000Z", "2027-02-28T15:00:00.000Z"],
      ["2028-01-31T15:00:00.000Z", "2028-02-29T15:00:00.000Z"],
    ]) {
      const w = await mundo();
      await fijarSub(w, { estado: "activa", periodoInicio: "2026-12-21T15:00:00.000Z", periodoFin: "2026-12-25T00:00:00.000Z" });
      enT(Date.parse(reloj));
      await (w.app as any).cobro.aplicar("ensayo", [M(w.A.oid, "pago-3")]);
      const sub = await subDe(w, w.A.oid);
      expect(sub.periodoInicio, reloj).toBe(reloj);
      expect(sub.periodoFin, reloj).toBe(fin);
    }
  });

  it("C10 · con proveedor propio el período empieza al aplicarse", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "pago_pendiente", periodoFin: "2027-01-05T00:00:00.000Z" });
    await (w.app as any).cobro.aplicar("ensayo", [E1(w.A.oid)]);
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "activa", periodoInicio: "2026-12-21T15:00:00.000Z", periodoFin: "2027-01-21T15:00:00.000Z" });
  });

  it("C11 · la suspensión del operador manda sobre el pago", async () => {
    const w = await mundo();
    const op = await entrarComoOperador(w.app, w.h, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP });
    await fijarSub(w, { estado: "suspendida", suspendidaPor: "operador", periodoFin: "2026-12-01T00:00:00.000Z" });
    await (w.app as any).cobro.aplicar("ensayo", [E1(w.A.oid)]);
    const tras = await subDe(w, w.A.oid);
    expect(tras).toMatchObject({ estado: "suspendida", suspendidaPor: "operador", proveedor: "ensayo", periodoInicio: "2026-12-21T15:00:00.000Z", periodoFin: "2027-01-21T15:00:00.000Z" });
    expect(await cobrosDe(w, w.A.oid)).toHaveLength(1);
    const avisos = await avisosDe(w, w.A.oid);
    expect(deEvento(avisos, "pago_recibido")).toHaveLength(2);
    expect(deEvento(avisos, "cuenta_reactivada")).toEqual([]);
    const res = await llamar(w.h, "POST", `plataforma/orgs/${w.A.oid}/reactivate`, { cookie: op.cookie, body: { motivo: "Pago verificado" } });
    expect(res.status).toBe(200);
    const fin = await subDe(w, w.A.oid);
    expect(fin.estado).toBe("activa");
    expect(fin.suspendidaPor).toBeUndefined();
    expect(fin.periodoInicio).toBe(tras.periodoInicio);
    expect(fin.periodoFin).toBe(tras.periodoFin);
  });

  it("C12 · salir de impago o cancelación avisa la reactivación", async () => {
    for (const motivo of ["impago", "cancelacion", "fin_prueba"]) {
      const w = await mundo();
      await fijarSub(w, { estado: "suspendida", suspendidaPor: motivo });
      await (w.app as any).cobro.aplicar("ensayo", [E1(w.A.oid)]);
      const sub = await subDe(w, w.A.oid);
      expect(sub.estado, motivo).toBe("activa");
      expect(sub.suspendidaPor, motivo).toBeUndefined();
      const avisos = await avisosDe(w, w.A.oid);
      expect(deEvento(avisos, "pago_recibido"), motivo).toHaveLength(2);
      if (motivo === "fin_prueba") expect(deEvento(avisos, "cuenta_reactivada"), motivo).toEqual([]);
      else avisosDelAdmin(avisos, w, "cuenta_reactivada", "Tu cuenta está activa");
    }
  });

  it("C13 · un rechazo deja pago pendiente y avisa", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "activa" });
    await (w.app as any).cobro.aplicar("ensayo", [E2(w.A.oid)]);
    await (w.app as any).cobro.aplicar("ensayo", [E2(w.A.oid)]);
    expect((await subDe(w, w.A.oid)).estado).toBe("pago_pendiente");
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
    expect((await eventosCobro(w)).map((e) => e.id)).toEqual(["ensayo:pago-2"]);
    const dados = avisosDelAdmin(await avisosDe(w, w.A.oid), w, "pago_fallido", "No pudimos cobrar tu plan");
    for (const a of dados) {
      expect(a.cuerpo).toContain("No pudimos cobrar el plan Inicial de Empresa Prueba: Tarjeta rechazada de prueba.");
      expect(a.cuerpo).toContain("https://app.prueba.test/configuracion/plan");
    }
  });

  it("C14 · un rechazo nunca saca de la suspensión", async () => {
    for (const motivo of ["operador", "impago", "cancelacion", "fin_prueba"]) {
      const w = await mundo();
      await fijarSub(w, { estado: "suspendida", suspendidaPor: motivo });
      const antes = structuredClone(await subDe(w, w.A.oid));
      await (w.app as any).cobro.aplicar("ensayo", [E2(w.A.oid)]);
      expect(await subDe(w, w.A.oid), motivo).toEqual(antes);
      expect((await eventosCobro(w)).map((e) => e.id), motivo).toEqual(["ensayo:pago-2"]);
      expect(await cobrosDe(w, w.A.oid), motivo).toEqual([]);
      expect(deEvento(await avisosDe(w, w.A.oid), "pago_fallido"), motivo).toEqual([]);
    }
  });

  it("C15 · el pago abre el plan próximo y el aviso lo nombra", async () => {
    const w1 = await mundo();
    await fijarSub(w1, { estado: "prueba", planId: "profesional", planProximo: "inicial" });
    await (w1.app as any).cobro.aplicar("ensayo", [E1(w1.A.oid)]);
    const s1 = await subDe(w1, w1.A.oid);
    expect(s1.planId).toBe("inicial");
    expect(s1.planProximo).toBeUndefined();
    avisosDelAdmin(await avisosDe(w1, w1.A.oid), w1, "pago_recibido", "Recibimos tu pago", RECIBO);

    const w2 = await mundo();
    await fijarSub(w2, { estado: "activa", planId: "profesional", planProximo: "inicial" });
    await (w2.app as any).cobro.aplicar("ensayo", [E2(w2.A.oid)]);
    const s2 = await subDe(w2, w2.A.oid);
    expect(s2.planId).toBe("profesional");
    expect(s2.planProximo).toBe("inicial");
    const fallidos = deEvento(await avisosDe(w2, w2.A.oid), "pago_fallido");
    expect(fallidos).toHaveLength(2);
    for (const a of fallidos) expect(a.cuerpo).toContain("No pudimos cobrar el plan Inicial de Empresa Prueba:");
  });

  it("C16 · un solo lugar aplica los eventos y los montos siguen en texto", async () => {
    const raiz = fileURLToPath(new URL("../src", import.meta.url));
    const rel = (await fs.readdir(raiz, { recursive: true })).map((r) => String(r).split(path.sep).join("/")).filter((r) => r.endsWith(".ts"));
    const textos = new Map<string, string>();
    for (const r of rel) textos.set(r, await fs.readFile(path.join(raiz, r), "utf8"));
    const con = (literal: string) => [...textos].filter(([, t]) => t.includes(literal)).map(([r]) => r);
    expect(con('"eventos_cobro"')).toEqual(["cobro/aplicar.ts"]);
    expect(con('"diciembre"')).toEqual(["util/chile.ts"]);
    for (const r of ["cobro/aplicar.ts", "cobro/proveedor.ts"]) {
      const t = textos.get(r);
      expect(t, `${r} existe`).toBeTypeOf("string");
      for (const [i, linea] of t!.split("\n").entries()) {
        expect(linea.includes("parseFloat("), `${r}:${i + 1}`).toBe(false);
        expect(linea.includes("parseInt("), `${r}:${i + 1}`).toBe(false);
        expect(linea.includes("monto") && linea.includes("Number("), `${r}:${i + 1}`).toBe(false);
      }
    }
  });

  it("C17 · la notificación se procesa y se aplica una vez", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "prueba" });
    w.sim!.procesarNotificacion.mockResolvedValue([E1(w.A.oid)]);
    const cuerpo = '{"data":{"id":"pago-1"}}';
    const pedir = () => llamar(w.h, "POST", "cobro/ensayo/notificacion?topic=pago&id=pago-1", { raw: cuerpo, cabeceras: { "x-firma": "valida" } });
    expect((await pedir()).status).toBe(200);
    expect((await pedir()).status).toBe(200);
    expect(w.sim!.procesarNotificacion).toHaveBeenCalledTimes(2);
    for (const [arg] of w.sim!.procesarNotificacion.mock.calls as Array<[Reg]>) {
      expect(arg.cuerpo).toBe(cuerpo);
      expect(arg.cabeceras["x-firma"]).toBe("valida");
      expect(arg.query).toEqual({ topic: "pago", id: "pago-1" });
    }
    expect(await cobrosDe(w, w.A.oid)).toHaveLength(1);
    expect((await subDe(w, w.A.oid)).estado).toBe("activa");
  });

  it("C18 · firma inválida: rechazo sin efectos", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "prueba" });
    const sub0 = structuredClone(await subDe(w, w.A.oid));
    const avisos0 = structuredClone(await avisosDe(w, w.A.oid));
    w.sim!.procesarNotificacion.mockRejectedValue(new HttpError(401, "Firma inválida"));
    const res = await llamar(w.h, "POST", "cobro/ensayo/notificacion", { raw: '{"x":1}', cabeceras: { "x-firma": "mala" } });
    expect(res.status).toBe(401);
    expect(await res.text()).toBe('{"error":"Firma inválida"}');
    expect(w.sim!.procesarNotificacion).toHaveBeenCalledTimes(1); // gemelo de presencia: la ruta sí llegó al adaptador
    expect(await eventosCobro(w)).toEqual([]);
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
    expect(await subDe(w, w.A.oid)).toEqual(sub0);
    expect(await avisosDe(w, w.A.oid)).toEqual(avisos0);
  });

  it("C19 · si la consulta falla, el proveedor puede reintentar", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "prueba" });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    w.sim!.procesarNotificacion.mockRejectedValueOnce(new Error("Proveedor respondió 503")).mockResolvedValueOnce([E1(w.A.oid)]);
    const pedir = () => llamar(w.h, "POST", "cobro/ensayo/notificacion?topic=pago&id=pago-1", { raw: '{"data":{"id":"pago-1"}}', cabeceras: { "x-firma": "valida" } });
    const r1 = await pedir();
    expect(r1.status).toBe(500);
    expect(await r1.text()).toBe('{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}');
    expect(await eventosCobro(w)).toEqual([]);
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
    expect((await pedir()).status).toBe(200);
    expect(await cobrosDe(w, w.A.oid)).toHaveLength(1);
  });

  it("C20 · un proveedor que no es el elegido no existe", async () => {
    const w = await mundo();
    const w2 = await mundo({ sim: null });
    const pedido = (m: Mundo, p: string) => llamar(m.h, "POST", `cobro/${p}/notificacion`, { raw: "{}" });
    for (const [m, p] of [[w, "manual"], [w, "otro"], [w2, "mercadopago"]] as Array<[Mundo, string]>) {
      const res = await pedido(m, p);
      expect(res.status, p).toBe(404);
      expect(await res.text(), p).toBe('{"error":"Ruta no encontrada"}');
    }
    expect(llamadasDe(w.sim!)).toBe(0);
    // gemelo de presencia: con el proveedor elegido la ruta sí existe y llega a su adaptador
    const ok = await pedido(w, "ensayo");
    expect(ok.status).toBe(200);
    expect(w.sim!.procesarNotificacion).toHaveBeenCalledTimes(1);
  });

  it("C21 · la vuelta redirige y no activa nada", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "prueba" });
    const antes = structuredClone(await subDe(w, w.A.oid));
    const destino = "https://app.prueba.test/configuracion/plan?pago=confirmando";
    const g = await llamar(w.h, "GET", "cobro/ensayo/vuelta?ref=abc");
    const p = await llamar(w.h, "POST", "cobro/ensayo/vuelta");
    for (const res of [g, p]) {
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(destino);
    }
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    expect(llamadasDe(w.sim!)).toBe(0);
    const otro = await llamar(w.h, "GET", "cobro/otro/vuelta");
    expect(otro.status).toBe(404);
    expect(await otro.text()).toBe('{"error":"Ruta no encontrada"}');
    vi.stubEnv("CAPABASE_APP_URL", "");
    const w2 = await mundo();
    const sinUrl = await llamar(w2.h, "GET", "cobro/ensayo/vuelta");
    expect(sinUrl.status).toBe(303);
    expect(sinUrl.headers.get("location")).toBe("/configuracion/plan?pago=confirmando");
  });

  it("C22 · las rutas de cobro son públicas", () => {
    for (const [metodo, patron] of [["POST", "cobro/:proveedor/notificacion"], ["GET", "cobro/:proveedor/vuelta"], ["POST", "cobro/:proveedor/vuelta"]]) {
      const r = RUTAS.filter((x) => x.metodo === metodo && x.patron === patron);
      expect(r, `${metodo} ${patron}`).toHaveLength(1);
      expect(r[0].sesion).toBe(false);
      expect(r[0].operador).toBeUndefined();
    }
  });

  it("C26 · el manual no llama a ninguna pasarela", async () => {
    const w = await mundo();
    const fetchEspia = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchEspia);
    const manual = await cobroFromEnv({});
    expect(manual.id).toBe("manual");
    const sub = await subDe(w, w.A.oid);
    const plan = await planDe(w, "inicial");
    const m = manual as any;
    expect(await m.sincronizar(sub)).toEqual([]);
    expect(await m.procesarNotificacion({ cabeceras: {}, query: {}, cuerpo: "" })).toEqual([]);
    await expect(m.cambiarPlan(sub, plan)).resolves.not.toThrow();
    await expect(m.cancelar(sub)).resolves.not.toThrow();
    await expect(m.reanudar(sub)).resolves.not.toThrow();
    expect(fetchEspia).not.toHaveBeenCalled();
  });
});
