/**
 * RF-23 · morosidad: entrar en mora con un cobro fallido, avisos de los días 0, 3 y 7, suspensión por impago, salida de la
 * mora con un pago, tarea `cobros` y sincronización de una empresa desde la consola. Datos inventados (RO-86). Nada de red:
 * el correo es un doble, el proveedor de cobro `ensayo` es un simulado con espías y la base es un MemoryStore. El reloj se
 * fija con `vi.setSystemTime` (solo `Date`).
 *
 * Forma que fija esta prueba (la Spec solo dice que son «funciones del núcleo con `ahora` como parámetro»; RF-28 las llama):
 *   `capabase_core/src/cobro/morosidad.ts` exporta `morosidad(deps, ahora: Date)` y `cobros(deps, ahora: Date)`, ambas
 *   asíncronas, con `deps = { store, suscripciones, avisos, cobro }` (los del motor: `app.store`, `app.suscripciones`,
 *   `app.avisos`, `app.cobro`). Lo que devuelven no se mide aquí (lo fija RF-28). Se importan al usarlas.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";
import type { EventoCobro, ProveedorCobro } from "../src/cobro/proveedor";
import { entrarComoOperador } from "./ayudantes/operador";

const T = Date.parse("2026-12-08T12:00:00.000Z");
const IP = "203.0.113.7";
const ENLACE = "https://app.prueba.test/configuracion/plan";
const MOTIVO_TARJETA = "Tarjeta rechazada de prueba";
const MOTIVO_MANUAL = "no recibimos el pago del período";
const ERR_502 = { error: "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos." };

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

// El módulo `cobro/morosidad` lo crea esta tarea: se importa al usar sus funciones, así cada caso mide su comportamiento.
const RUTA_MOROSIDAD = fileURLToPath(new URL("../src/cobro/morosidad", import.meta.url));
interface Deps {
  store: unknown;
  suscripciones: unknown;
  avisos: unknown;
  cobro: unknown;
}
interface ModuloMorosidad {
  morosidad: (deps: Deps, ahora: Date) => Promise<unknown>;
  cobros: (deps: Deps, ahora: Date) => Promise<unknown>;
}
const cargar = async () => (await import(/* @vite-ignore */ RUTA_MOROSIDAD)) as ModuloMorosidad;

/** Cada alta llega desde su propia IP inventada: el límite de crear cuenta por IP (RF-47) no es lo que se mide aquí */
let altas = 0;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(ruta === "auth/register" ? { "x-real-ip": `203.0.113.${++altas}` } : {}),...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (iso: string | number) => vi.setSystemTime(typeof iso === "number" ? iso : Date.parse(iso));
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

const dirs: string[] = [];
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  sim: Simulado | null;
  A: { oid: string; cookie: string };
  B: { oid: string };
}

async function registrar(w: { h: Handlers; store: MemoryStore }, orgName: string, name: string, email: string) {
  const res = await llamar(w.h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  await w.store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  return { oid: j.org.id as string, uid: j.user.id as string, cookie: cookieDe(res) };
}

/** Empresa A «Empresa Prueba» (admin y un editor, `activa`, plan `inicial`) y B «Otra Empresa»; `conEnsayo` elige el simulado */
async function mundo(o: { conEnsayo?: boolean } = {}): Promise<Mundo> {
  enT(T);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-moro-"));
  dirs.push(dir);
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const sim = o.conEnsayo ? simulado() : null;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, ...(sim ? { cobro: sim } : {}) } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void ((x.precioMensual = "49000"), (x.nombre = "Inicial")));
  await planes.update("profesional", (x) => void ((x.precioMensual = "99000"), (x.nombre = "Profesional")));
  const h = createHandlers(app);
  const A = await registrar({ h, store }, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
  await store.collection<Ent>("users").insert({ id: "u_miembro", orgId: A.oid, email: "miembro@prueba.test", name: "Edu Miembro", role: "editor", passwordHash: "x", createdAt: new Date(T).toISOString() });
  const B = await registrar({ h, store }, "Otra Empresa", "Beto Prueba", "admin@otra.test");
  const w = { app, h, store, sim, A: { oid: A.oid, cookie: A.cookie }, B: { oid: B.oid } };
  await fijarSub(w, { planId: "inicial", estado: "activa", periodoInicio: "2026-12-01T12:00:00.000Z", periodoFin: "2027-01-01T12:00:00.000Z", pruebaHasta: "2026-12-30T00:00:00.000Z" }, A.oid);
  await fijarSub(w, { planId: "inicial", estado: "activa", periodoInicio: "2026-12-01T12:00:00.000Z", periodoFin: "2027-01-01T12:00:00.000Z" }, B.oid);
  await esperaReal(60); // los correos del registro no son de esta prueba
  return w;
}

const subCol = (w: { store: MemoryStore }, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("suscripciones");
const subDe = async (w: { store: MemoryStore }, oid: string) => {
  const l = await subCol(w, oid).find();
  expect(l).toHaveLength(1);
  return l[0];
};
const fijarSub = (w: { store: MemoryStore }, cambios: Reg, oid: string) =>
  subCol(w, oid).update(`sus_${oid}`, (s) => {
    for (const [k, v] of Object.entries(cambios)) {
      if (v === undefined) delete s[k];
      else s[k] = v;
    }
  });
const avisosDe = (w: { store: MemoryStore }, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("avisos").find();
const deEvento = (l: Ent[], evento: string) => l.filter((a) => a.evento === evento);
const nuevos = (antes: Ent[], despues: Ent[]) => despues.filter((d) => !antes.some((a) => a.id === d.id));

const aplicar = (w: Mundo, proveedor: string, ev: EventoCobro) => (w.app as any).cobro.aplicar(proveedor, [ev]);
const RECHAZO = (oid: string, id: string, motivo = MOTIVO_TARJETA): EventoCobro => ({ tipo: "pago_rechazado", orgId: oid, idExterno: id, motivo });
const PAGO = (oid: string, id: string): EventoCobro => ({ tipo: "pago_confirmado", orgId: oid, idExterno: id, monto: "49000", moneda: "CLP", fecha: "2026-12-21", periodo: "2026-12" });

const depsDe = (w: { app: Capabase }): Deps => ({ store: w.app.store, suscripciones: (w.app as any).suscripciones, avisos: w.app.avisos, cobro: w.app.cobro });
/** Corre la tarea `morosidad` o `cobros` con el reloj y `ahora` en `iso` */
async function correr(w: { app: Capabase }, tarea: "morosidad" | "cobros", iso: string) {
  enT(iso);
  const mod = await cargar();
  expect(typeof mod[tarea], `cobro/morosidad exporta ${tarea}`).toBe("function");
  await mod[tarea](depsDe(w), new Date(iso));
}

/** Los dos avisos (app y correo) de un evento, solo del admin de A (nunca del miembro) */
function delAdmin(l: Ent[], evento: string, n = 2) {
  const dados = deEvento(l, evento);
  expect(dados, evento).toHaveLength(n);
  for (const a of dados) expect(a.uid, evento).not.toBe("u_miembro");
  expect(dados.map((a) => a.canal).sort()).toEqual(Array.from({ length: n / 2 }, () => ["app", "correo"]).flat());
  return dados;
}

/** A activa, reloj al 10-dic 12:00 UTC y un rechazo aplicado: la mora del día 0 (C1) */
async function abrirMora(w: Mundo, orgId = w.A.oid) {
  enT("2026-12-10T12:00:00.000Z");
  await aplicar(w, "manual", RECHAZO(orgId, "pago-1"));
}
const enMora = (w: Mundo) => fijarSub(w, { estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z", motivoMora: MOTIVO_TARJETA, suspendidaPor: undefined }, w.A.oid);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-23 · morosidad", () => {
  it("C1 · un rechazo abre la mora y avisa el día 0", async () => {
    const w = await mundo();
    const antesB = structuredClone(await avisosDe(w, w.B.oid));
    await abrirMora(w);
    const sub = await subDe(w, w.A.oid);
    expect(sub).toMatchObject({ estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z", motivoMora: MOTIVO_TARJETA });
    const dados = delAdmin(await avisosDe(w, w.A.oid), "pago_fallido");
    for (const a of dados) {
      expect(a.asunto).toBe("No pudimos cobrar tu plan");
      expect(a.cuerpo).toContain(`No pudimos cobrar el plan Inicial de Empresa Prueba: ${MOTIVO_TARJETA}.`);
      expect(a.cuerpo).toContain(`${ENLACE} antes del 20 de diciembre de 2026`);
    }
    expect(await avisosDe(w, w.B.oid)).toEqual(antesB);
  });

  it("C2 · un segundo rechazo no reinicia la mora", async () => {
    const w = await mundo();
    await abrirMora(w);
    enT("2026-12-12T12:00:00.000Z");
    await aplicar(w, "manual", RECHAZO(w.A.oid, "pago-2", "Otro motivo de prueba"));
    const sub = await subDe(w, w.A.oid);
    expect(sub).toMatchObject({ estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z", motivoMora: MOTIVO_TARJETA });
    expect(deEvento(await avisosDe(w, w.A.oid), "pago_fallido")).toHaveLength(2);
  });

  it("C3 · aviso del día 3", async () => {
    const w = await mundo();
    await abrirMora(w);
    const antes = await avisosDe(w, w.A.oid);
    await correr(w, "morosidad", "2026-12-13T12:00:00.000Z");
    const despues = await avisosDe(w, w.A.oid);
    const fallidos = deEvento(despues, "pago_fallido");
    expect(fallidos).toHaveLength(4);
    const nuevosAvisos = deEvento(nuevos(antes, despues), "pago_fallido");
    expect(nuevosAvisos).toHaveLength(2);
    for (const a of nuevosAvisos) {
      expect(a.cuerpo).toContain(MOTIVO_TARJETA);
      expect(a.cuerpo).toContain("antes del 20 de diciembre de 2026");
    }
    expect((await subDe(w, w.A.oid)).estado).toBe("pago_pendiente");
  });

  it("C4 · la tarea repetida no duplica avisos", async () => {
    const w = await mundo();
    await abrirMora(w);
    await correr(w, "morosidad", "2026-12-13T12:00:00.000Z");
    expect(deEvento(await avisosDe(w, w.A.oid), "pago_fallido")).toHaveLength(4);
    await correr(w, "morosidad", "2026-12-13T12:00:00.000Z");
    await correr(w, "morosidad", "2026-12-15T12:00:00.000Z");
    expect(deEvento(await avisosDe(w, w.A.oid), "pago_fallido")).toHaveLength(4);
  });

  it("C5 · aviso del día 7", async () => {
    const w = await mundo();
    await abrirMora(w);
    await correr(w, "morosidad", "2026-12-13T12:00:00.000Z");
    await correr(w, "morosidad", "2026-12-15T12:00:00.000Z");
    await correr(w, "morosidad", "2026-12-17T12:00:00.000Z");
    await correr(w, "morosidad", "2026-12-18T12:00:00.000Z");
    const fallidos = deEvento(await avisosDe(w, w.A.oid), "pago_fallido");
    expect(fallidos).toHaveLength(6);
    expect(fallidos.filter((a) => a.canal === "app")).toHaveLength(3);
    expect(fallidos.filter((a) => a.canal === "correo")).toHaveLength(3);
    expect((await subDe(w, w.A.oid)).estado).toBe("pago_pendiente");
  });

  it("C6 · día 10 sin pago suspende por impago y avisa", async () => {
    const w = await mundo();
    // sin cierre por inactividad (RF-52): la cookie se usa días después de registrarse
    await w.store.collection<Ent>("orgs").update(w.A.oid, (o) => void (o.settings = { ...(o.settings as object), inactividadMinutos: 0 }));
    await enMora(w);
    const antesB = structuredClone(await avisosDe(w, w.B.oid));
    await correr(w, "morosidad", "2026-12-19T12:00:00.000Z");
    expect((await subDe(w, w.A.oid)).estado).toBe("pago_pendiente");
    expect(deEvento(await avisosDe(w, w.A.oid), "cuenta_suspendida")).toHaveLength(0);
    await correr(w, "morosidad", "2026-12-20T12:00:00.000Z");
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });
    const dados = delAdmin(await avisosDe(w, w.A.oid), "cuenta_suspendida");
    for (const a of dados) {
      expect(a.asunto).toBe("Tu cuenta quedó suspendida");
      expect(a.cuerpo).toContain("quedó suspendida (falta de pago)");
      expect(a.cuerpo).toContain(`activa un plan en ${ENLACE}`);
    }
    await correr(w, "morosidad", "2026-12-21T12:00:00.000Z");
    expect(deEvento(await avisosDe(w, w.A.oid), "cuenta_suspendida")).toHaveLength(2);
    const cuenta = await llamar(w.h, "GET", "account", { cookie: w.A.cookie });
    expect(cuenta.status).toBe(200);
    expect(await cuenta.json()).toMatchObject({ estado: "suspendida", motivoSuspension: "impago" });
    expect(await avisosDe(w, w.B.oid)).toEqual(antesB);
  });

  it("C7 · días de gracia por variable", async () => {
    const w = await mundo();
    await enMora(w);
    vi.stubEnv("CAPABASE_DIAS_GRACIA", "5");
    await correr(w, "morosidad", "2026-12-14T12:00:00.000Z");
    expect((await subDe(w, w.A.oid)).estado).toBe("pago_pendiente");
    await correr(w, "morosidad", "2026-12-15T12:00:00.000Z");
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });

    await fijarSub(w, { estado: "pago_pendiente", suspendidaPor: undefined, morosaDesde: "2026-12-10T12:00:00.000Z" }, w.A.oid);
    vi.stubEnv("CAPABASE_DIAS_GRACIA", "abc");
    await correr(w, "morosidad", "2026-12-19T12:00:00.000Z");
    expect((await subDe(w, w.A.oid)).estado).toBe("pago_pendiente");
  });

  it("C8 · un rechazo no saca de ninguna suspensión", async () => {
    for (const motivo of ["impago", "operador", "cancelacion", "fin_prueba"]) {
      const w = await mundo();
      await fijarSub(w, { estado: "suspendida", suspendidaPor: motivo, ...(motivo === "impago" ? { morosaDesde: "2026-12-01T12:00:00.000Z", motivoMora: MOTIVO_TARJETA } : {}) }, w.A.oid);
      const antes = structuredClone(await subDe(w, w.A.oid));
      enT("2026-12-10T12:00:00.000Z");
      await aplicar(w, "manual", RECHAZO(w.A.oid, `pago-9-${motivo}`));
      expect(await subDe(w, w.A.oid), motivo).toEqual(antes);
      expect(deEvento(await avisosDe(w, w.A.oid), "pago_fallido"), motivo).toHaveLength(0);
    }
  });

  it("C9 · un pago reactiva la cuenta suspendida por impago o cancelación y avisa", async () => {
    for (const motivo of ["impago", "cancelacion"]) {
      const w = await mundo();
      await fijarSub(w, { estado: "suspendida", suspendidaPor: motivo, ...(motivo === "impago" ? { morosaDesde: "2026-12-01T12:00:00.000Z", motivoMora: MOTIVO_TARJETA } : {}) }, w.A.oid);
      enT("2026-12-21T12:00:00.000Z");
      await aplicar(w, "manual", PAGO(w.A.oid, `pago-10-${motivo}`));
      const sub = await subDe(w, w.A.oid);
      expect(sub.estado, motivo).toBe("activa");
      for (const k of ["suspendidaPor", "morosaDesde", "motivoMora"]) expect(Object.keys(sub), `${motivo} ${k}`).not.toContain(k);
      const dados = delAdmin(await avisosDe(w, w.A.oid), "cuenta_reactivada");
      for (const a of dados) expect(a.asunto).toBe("Tu cuenta está activa");
    }
  });

  it("C10 · la suspensión del operador manda y el fin de prueba no avisa reactivación", async () => {
    const wOp = await mundo();
    await fijarSub(wOp, { estado: "suspendida", suspendidaPor: "operador" }, wOp.A.oid);
    enT("2026-12-21T12:00:00.000Z");
    await aplicar(wOp, "manual", PAGO(wOp.A.oid, "pago-11-operador"));
    expect(await subDe(wOp, wOp.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "operador" });
    expect(deEvento(await avisosDe(wOp, wOp.A.oid), "cuenta_reactivada")).toHaveLength(0);

    const wFp = await mundo();
    await fijarSub(wFp, { estado: "suspendida", suspendidaPor: "fin_prueba" }, wFp.A.oid);
    enT("2026-12-21T12:00:00.000Z");
    await aplicar(wFp, "manual", PAGO(wFp.A.oid, "pago-11-fin_prueba"));
    const sub = await subDe(wFp, wFp.A.oid);
    expect(sub.estado).toBe("activa");
    expect(Object.keys(sub)).not.toContain("suspendidaPor");
    expect(deEvento(await avisosDe(wFp, wFp.A.oid), "cuenta_reactivada")).toHaveLength(0);
    // gemelo de presencia: el pago sí se aplicó (aviso del recibo)
    expect(deEvento(await avisosDe(wFp, wFp.A.oid), "pago_recibido").length).toBeGreaterThan(0);
  });

  it("C11 · un pago cierra la mora", async () => {
    const w = await mundo();
    await enMora(w);
    enT("2026-12-11T12:00:00.000Z");
    await aplicar(w, "manual", PAGO(w.A.oid, "pago-12"));
    await correr(w, "morosidad", "2026-12-20T12:00:00.000Z");
    const sub = await subDe(w, w.A.oid);
    expect(sub.estado).toBe("activa");
    for (const k of ["morosaDesde", "motivoMora"]) expect(Object.keys(sub), k).not.toContain(k);
    const avisos = await avisosDe(w, w.A.oid);
    for (const ev of ["pago_fallido", "cuenta_suspendida", "cuenta_reactivada"]) expect(deEvento(avisos, ev), ev).toHaveLength(0);
  });

  it("C12 · la cancelación del proveedor no corta la mora", async () => {
    const w = await mundo();
    await enMora(w);
    enT("2026-12-11T12:00:00.000Z");
    await aplicar(w, "manual", { tipo: "suscripcion_cancelada", orgId: w.A.oid });
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z", motivoMora: MOTIVO_TARJETA });
    await correr(w, "morosidad", "2026-12-20T12:00:00.000Z");
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });
    const dados = delAdmin(await avisosDe(w, w.A.oid), "cuenta_suspendida");
    for (const a of dados) expect(a.cuerpo).toContain("quedó suspendida (falta de pago)");
  });

  it("C13 · una mora nueva vuelve a avisar la suspensión", async () => {
    const w = await mundo();
    await enMora(w);
    await correr(w, "morosidad", "2026-12-20T12:00:00.000Z");
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });
    expect(deEvento(await avisosDe(w, w.A.oid), "cuenta_suspendida")).toHaveLength(2);
    enT("2026-12-21T12:00:00.000Z");
    await aplicar(w, "manual", PAGO(w.A.oid, "pago-13"));
    enT("2027-01-05T12:00:00.000Z");
    await aplicar(w, "manual", RECHAZO(w.A.oid, "pago-14", "Fondos insuficientes de prueba"));
    expect((await subDe(w, w.A.oid)).morosaDesde).toBe("2027-01-05T12:00:00.000Z");
    await correr(w, "morosidad", "2027-01-15T12:00:00.000Z");
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });
    expect(deEvento(await avisosDe(w, w.A.oid), "cuenta_suspendida")).toHaveLength(4);
  });

  it("C14 · el aviso de mora nombra el plan próximo", async () => {
    const w = await mundo();
    await fijarSub(w, { planId: "profesional", planProximo: "inicial" }, w.A.oid);
    enT("2026-12-10T12:00:00.000Z");
    await aplicar(w, "manual", RECHAZO(w.A.oid, "pago-15"));
    await correr(w, "morosidad", "2026-12-13T12:00:00.000Z");
    const fallidos = deEvento(await avisosDe(w, w.A.oid), "pago_fallido");
    expect(fallidos).toHaveLength(4);
    for (const a of fallidos) {
      expect(a.cuerpo).toContain("No pudimos cobrar el plan Inicial de Empresa Prueba:");
      expect(a.cuerpo).not.toContain("Profesional");
    }
  });

  it("C15 · manual: período vencido sin pago abre la mora con su motivo", async () => {
    const w = await mundo();
    const C = await registrar(w, "Empresa Tres", "Carla Prueba", "admin@tres.test");
    await esperaReal(60);
    await fijarSub(w, { planId: "inicial", estado: "activa", periodoFin: "2026-12-01T12:00:00.000Z" }, w.A.oid);
    await fijarSub(w, { planId: "inicial", estado: "activa", periodoFin: "2027-01-01T12:00:00.000Z" }, w.B.oid);
    await fijarSub(w, { planId: "inicial", estado: "prueba", periodoFin: "2026-12-01T12:00:00.000Z" }, C.oid);
    const antesB = structuredClone({ sub: await subDe(w, w.B.oid), avisos: await avisosDe(w, w.B.oid) });
    const antesC = structuredClone({ sub: await subDe(w, C.oid), avisos: await avisosDe(w, C.oid) });
    await correr(w, "cobros", "2026-12-02T12:00:00.000Z");
    await correr(w, "cobros", "2026-12-02T12:00:00.000Z");
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "pago_pendiente", morosaDesde: "2026-12-02T12:00:00.000Z", motivoMora: MOTIVO_MANUAL });
    const tras1 = await avisosDe(w, w.A.oid);
    const d1 = delAdmin(tras1, "pago_fallido");
    for (const a of d1) {
      expect(a.cuerpo).toContain(`No pudimos cobrar el plan Inicial de Empresa Prueba: ${MOTIVO_MANUAL}.`);
      expect(a.cuerpo).toContain("antes del 12 de diciembre de 2026");
    }
    await correr(w, "morosidad", "2026-12-05T12:00:00.000Z");
    const tras2 = await avisosDe(w, w.A.oid);
    expect(deEvento(tras2, "pago_fallido")).toHaveLength(4);
    for (const a of deEvento(nuevos(tras1, tras2), "pago_fallido")) {
      expect(a.cuerpo).toContain(`No pudimos cobrar el plan Inicial de Empresa Prueba: ${MOTIVO_MANUAL}.`);
      expect(a.cuerpo).toContain("antes del 12 de diciembre de 2026");
    }
    expect({ sub: await subDe(w, w.B.oid), avisos: await avisosDe(w, w.B.oid) }).toEqual(antesB);
    expect({ sub: await subDe(w, C.oid), avisos: await avisosDe(w, C.oid) }).toEqual(antesC);
  });

  it("C16 · cobros sincroniza activas, pendientes y pruebas con plan próximo", async () => {
    const w = await mundo({ conEnsayo: true });
    const sim = w.sim!;
    const extra = async (nombre: string, email: string) => {
      const e = await registrar(w, nombre, nombre, email);
      return e.oid;
    };
    const D = await extra("Empresa D", "d@prueba.test");
    const E = await extra("Empresa E", "e@prueba.test");
    const F = await extra("Empresa F", "f@prueba.test");
    const G = await extra("Empresa G", "g@prueba.test");
    const H = await extra("Empresa H", "h@prueba.test");
    await esperaReal(60);
    const base = { planId: "inicial", proveedor: "ensayo", periodoFin: "2027-01-01T12:00:00.000Z" };
    await fijarSub(w, { ...base, estado: "activa" }, w.A.oid);
    await fijarSub(w, { ...base, estado: "activa" }, w.B.oid);
    await fijarSub(w, { ...base, estado: "activa" }, D);
    await fijarSub(w, { ...base, estado: "suspendida", suspendidaPor: "impago" }, E);
    await fijarSub(w, { ...base, estado: "pago_pendiente", morosaDesde: "2026-12-05T12:00:00.000Z", motivoMora: MOTIVO_TARJETA }, F);
    await fijarSub(w, { ...base, estado: "prueba", planProximo: "inicial" }, G);
    await fijarSub(w, { ...base, estado: "prueba" }, H);
    const respuestas: Record<string, () => Promise<EventoCobro[]>> = {
      [w.A.oid]: async () => [RECHAZO(w.A.oid, "pago-20", "Fondos insuficientes de prueba")],
      [w.B.oid]: async () => {
        throw new Error("Proveedor respondió 503");
      },
      [D]: async () => [],
      [F]: async () => [PAGO(F, "pago-21")],
      [G]: async () => [],
    };
    sim.sincronizar.mockImplementation(async (s: any) => (respuestas[s.orgId] ? respuestas[s.orgId]() : []));
    const antes = structuredClone({ B: await subDe(w, w.B.oid), D: await subDe(w, D), E: await subDe(w, E), G: await subDe(w, G), H: await subDe(w, H) });
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await correr(w, "cobros", "2026-12-10T12:00:00.000Z");

    const llamadasA = (oid: string) => sim.sincronizar.mock.calls.filter((c) => (c[0] as any).orgId === oid).length;
    // #63 RF-23: E, suspendida por impago, también se sincroniza
    for (const [nombre, oid] of [["A", w.A.oid], ["B", w.B.oid], ["D", D], ["E", E], ["F", F], ["G", G]] as const) expect(llamadasA(oid), nombre).toBe(1);
    expect(llamadasA(H), "H").toBe(0);
    expect(error).toHaveBeenCalled();
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z" });
    const fallidos = delAdmin(await avisosDe(w, w.A.oid), "pago_fallido");
    for (const a of fallidos) expect(a.cuerpo).toContain("Fondos insuficientes de prueba");
    const f = await subDe(w, F);
    expect(f.estado).toBe("activa");
    expect(Object.keys(f)).not.toContain("morosaDesde");
    expect({ B: await subDe(w, w.B.oid), D: await subDe(w, D), E: await subDe(w, E), G: await subDe(w, G), H: await subDe(w, H) }).toEqual(antes);
  });

  it("C17 · la consola sincroniza una empresa con la misma función", async () => {
    const w = await mundo({ conEnsayo: true });
    const sim = w.sim!;
    const op = await entrarComoOperador(w.app, w.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    await fijarSub(w, { estado: "suspendida", suspendidaPor: "impago", proveedor: "ensayo" }, w.A.oid);
    sim.sincronizar.mockImplementation(async () => [PAGO(w.A.oid, "pago-30")]);
    const sync = () => llamar(w.h, "POST", `plataforma/orgs/${w.A.oid}/sync`, { cookie: op.cookie, body: { motivo: "Revisión de prueba" } });
    const bitPlat = async () => (await w.store.collection<Ent>("bitacora_plataforma").find()).filter((f) => f.accion === "sync");
    const bitEmp = () => w.store.paraEmpresa(w.A.oid).collection<Ent>("org_audit").find();

    const r1 = await sync();
    expect(r1.status).toBe(200);
    expect((await subDe(w, w.A.oid)).estado).toBe("activa");
    expect((await bitPlat()).at(-1)).toMatchObject({ accion: "sync", detalle: "ensayo: 1 eventos nuevos" });
    expect(String((await bitEmp()).at(-1)!.detail)).toContain("ensayo: 1 eventos nuevos");
    const r2 = await sync();
    expect(r2.status).toBe(200);
    expect((await bitPlat()).at(-1)).toMatchObject({ detalle: "ensayo: 0 eventos nuevos" });

    // el proveedor falla: 502 sin bitácora ni cambios
    sim.sincronizar.mockImplementation(async () => {
      throw new Error("Proveedor respondió 503");
    });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const antes = structuredClone({ sub: await subDe(w, w.A.oid), plat: await w.store.collection<Ent>("bitacora_plataforma").find(), emp: await bitEmp() });
    const r3 = await sync();
    expect(r3.status).toBe(502);
    expect(await r3.json()).toEqual(ERR_502);
    expect({ sub: await subDe(w, w.A.oid), plat: await w.store.collection<Ent>("bitacora_plataforma").find(), emp: await bitEmp() }).toEqual(antes);

    // cobro manual: queda como hoy
    const wm = await mundo();
    const opm = await entrarComoOperador(wm.app, wm.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    const espia = simulado();
    const r4 = await llamar(wm.h, "POST", `plataforma/orgs/${wm.A.oid}/sync`, { cookie: opm.cookie, body: { motivo: "Revisión de prueba" } });
    expect(r4.status).toBe(200);
    const filas = (await wm.store.collection<Ent>("bitacora_plataforma").find()).filter((f) => f.accion === "sync");
    expect(filas.at(-1)).toMatchObject({ detalle: "cobro manual: sin cambios" });
    expect(espia.sincronizar).not.toHaveBeenCalled();
  });
});
