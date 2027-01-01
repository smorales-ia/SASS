/**
 * #63 RF-18 · el plan que se pagó, el pago sin plan y su aviso a los operadores. Datos inventados (RO-86); el correo y el
 * proveedor de cobro son dobles y la base un MemoryStore, nunca red. Los intentos usan los nombres de RF-21
 * (`Suscripcion.intentos`, `IntentoCobro.suscripcionExterna`; contrato de nombres del bloque 2).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { textoAviso } from "../src/avisos/textos";
import type { Pack } from "../src/types";
import type { ProveedorCobro } from "../src/cobro/proveedor";
import { entrarComoOperador } from "./ayudantes/operador";
import { correoCon } from "./ayudantes/correos";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const T = Date.parse("2026-12-21T15:00:00.000Z");
const INICIO = "2026-12-21T15:00:00.000Z";
const FIN = "2027-01-21T15:00:00.000Z";
const APP = "https://app.ejemplo.test";
const IP = "203.0.113.7";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const simulado = () =>
  ({
    id: "ensayo",
    iniciar: async () => ({ tipo: "redirigir", url: "https://pago.ejemplo.test/p-1" }),
    cambiarPlan: async () => undefined,
    cancelar: async () => undefined,
    reanudar: async () => undefined,
    procesarNotificacion: async () => [],
    sincronizar: async () => [],
  }) as unknown as ProveedorCobro;

const dirs: string[] = [];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  enviar: ReturnType<typeof vi.fn>;
  ctl: { error?: string };
  oid: string;
  cookie: string;
  op1: string;
  op2: string;
  registrar: (empresa: string, email: string) => Promise<{ oid: string; cookie: string }>;
}

async function mundo(): Promise<Mundo> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-plan-"));
  dirs.push(dir);
  const ctl: { error?: string } = {};
  const enviar = vi.fn(async (_m: unknown) => {
    if (ctl.error) throw new Error(ctl.error);
  });
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro: simulado() } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void ((x.precioMensual = "49000"), (x.nombre = "Inicial")));
  await planes.update("profesional", (x) => void ((x.precioMensual = "99000"), (x.nombre = "Profesional")));
  const h = createHandlers(app);
  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Ana Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { oid: j.org.id as string, cookie: cookieDe(res) };
  };
  const A = await registrar("Empresa Prueba", "admin@prueba.test");
  const op1 = await entrarComoOperador(app, h, { email: "op1@ejemplo.test", nombre: "Operador Uno", ip: IP });
  const op2 = await entrarComoOperador(app, h, { email: "op2@ejemplo.test", nombre: "Operador Dos", ip: IP });
  await store.collection<Ent>("operadores").update(op2.id, (x) => void (x.activo = false));
  await esperaReal(60); // los correos del registro no son de esta prueba
  enviar.mockClear();
  return { app, h, store, enviar, ctl, oid: A.oid, cookie: A.cookie, op1: op1.id, op2: op2.id, registrar };
}

const subCol = (w: Mundo, oid = w.oid) => w.store.paraEmpresa(oid).collection<Ent>("suscripciones");
const subDe = async (w: Mundo, oid = w.oid) => structuredClone((await subCol(w, oid).find())[0]);
const fijarSub = (w: Mundo, cambios: Reg, oid = w.oid) => subCol(w, oid).update(`sus_${oid}`, (s) => void Object.assign(s, structuredClone(cambios)));
const cobrosDe = (w: Mundo, oid = w.oid) => w.store.paraEmpresa(oid).collection<Ent>("cobros").find();
const avisosDe = async (w: Mundo, evento: string, oid = w.oid) => (await w.store.paraEmpresa(oid).collection<Ent>("avisos").find()).filter((a) => a.evento === evento);
const eventosCobro = async (w: Mundo) => (await w.store.collection<Ent>("eventos_cobro").find()).map((e) => e.id);

const I = (s: string, planId: string, monto: string, extra: Reg = {}) => ({ suscripcionExterna: s, planId, proveedor: "ensayo", monto, creado: "2026-12-20T12:00:00.000Z", ...extra });
const P = (orgId: string, s: string | undefined, monto: string, id: string) => ({
  tipo: "pago_confirmado",
  orgId,
  idExterno: id,
  monto,
  moneda: "CLP",
  fecha: "2026-12-21",
  periodo: "2026-12",
  ...(s === undefined ? {} : { suscripcionExterna: s }),
});
const aplicar = (w: Mundo, eventos: unknown[], proveedor = "ensayo"): Promise<number> => (w.app as any).cobro.aplicar(proveedor, eventos);

const PIDIO_DOS = () => ({
  estado: "prueba",
  planId: "profesional",
  planProximo: "profesional",
  intentos: [I("sus-ext-1", "inicial", "49000", { anulado: true }), I("sus-ext-2", "profesional", "99000")],
});
async function pidioDos(cambiosIntento1: Reg = {}): Promise<Mundo> {
  const w = await mundo();
  const sub = PIDIO_DOS();
  Object.assign(sub.intentos[0], cambiosIntento1);
  await fijarSub(w, sub);
  return w;
}
const PAGADA = () => ({ estado: "activa", planId: "inicial", suscripcionExterna: "sus-ext-1", intentos: [I("sus-ext-1", "inicial", "49000", { pagado: true })] });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#63 RF-18 · el plan que se pagó", () => {
  it("C1 · pagar el primer enlace activa el plan barato", async () => {
    const w = await pidioDos();
    const antes = await subDe(w);
    await aplicar(w, [P(w.oid, "sus-ext-1", "49000", "pago-1")]);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "inicial", suscripcionExterna: "sus-ext-1", periodoInicio: INICIO, periodoFin: FIN });
    expect(sub.planProximo).toBeUndefined();
    expect(sub.intentos).toHaveLength(2);
    expect(sub.intentos[0]).toMatchObject({ suscripcionExterna: "sus-ext-1", pagado: true, anulado: true });
    expect(sub.intentos[1]).toEqual(antes.intentos[1]);
    const cobros = await cobrosDe(w);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "pagado", idExterno: "pago-1" });
    const recibos = await avisosDe(w, "pago_recibido");
    expect(recibos).toHaveLength(2);
    for (const a of recibos) expect(a.cuerpo).toContain("por el plan Inicial de Empresa Prueba");
  });

  it("C2 · pagar el segundo enlace activa el plan caro", async () => {
    const w = await pidioDos();
    await aplicar(w, [P(w.oid, "sus-ext-2", "99000", "pago-2")]);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "profesional", suscripcionExterna: "sus-ext-2" });
    expect(sub.planProximo).toBeUndefined();
    expect(sub.intentos[1]).toMatchObject({ suscripcionExterna: "sus-ext-2", pagado: true });
    expect(sub.intentos[0].pagado).toBeUndefined();
    const recibos = await avisosDe(w, "pago_recibido");
    expect(recibos).toHaveLength(2);
    for (const a of recibos) expect(a.cuerpo).toContain("por el plan Profesional de Empresa Prueba");
  });

  it("C3 · un pago que no calza se registra y no activa nada", async () => {
    const casos: Array<[string, string, string, string]> = [
      ["a: suscripción sin intento", "sus-ext-9", "49000", "pago-9"],
      ["b: monto distinto del intento", "sus-ext-1", "99000", "pago-8"],
      ["c: empresa sin intentos", "sus-ext-1", "49000", "pago-7"],
    ];
    for (const [nombre, sus, monto, id] of casos) {
      const w = await pidioDos();
      const oid = nombre.startsWith("c") ? (await w.registrar("Segunda Empresa", "admin@segunda.test")).oid : w.oid;
      const antes = await subDe(w, oid);
      expect(await aplicar(w, [P(oid, sus, monto, id)]), nombre).toBe(1);
      expect(await subDe(w, oid), nombre).toEqual(antes);
      const cobros = await cobrosDe(w, oid);
      expect(cobros, nombre).toHaveLength(1);
      expect(cobros[0], nombre).toMatchObject({ estado: "pagado", proveedor: "ensayo", idExterno: id });
      expect(await eventosCobro(w), nombre).toContain(`ensayo:${id}`);
      expect(await avisosDe(w, "pago_recibido", oid), nombre).toEqual([]);
      expect(await avisosDe(w, "cuenta_reactivada", oid), nombre).toEqual([]);
    }
  });

  it("C4 · el pago sin plan avisa a los operadores activos", async () => {
    const w = await pidioDos();
    const evento = P(w.oid, "sus-ext-9", "49000", "pago-9");
    await aplicar(w, [evento]);
    await aplicar(w, [evento]);
    await esperaReal(60);
    expect(w.enviar).toHaveBeenCalledTimes(1);
    const enviados = w.enviar.mock.calls.map((c) => c[0] as { para: string; asunto: string; texto: string });
    const m = correoCon(enviados, { asunto: "Pago sin plan asociado", para: "op1@ejemplo.test" });
    expect(m.para).toBe("op1@ejemplo.test");
    expect(m.asunto).toBe("Pago sin plan asociado");
    expect(m.texto.startsWith(`Empresa Prueba pagó $49.000 y el pago no corresponde a ningún plan pedido. Revísalo en la consola: ${APP}/plataforma`)).toBe(true);
    expect(m.texto.trim().endsWith(".")).toBe(true);
    const avisos = await avisosDe(w, "operador_pago_sin_plan");
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ canal: "correo", operadorId: w.op1 });
    expect(avisos[0].uid).toBeUndefined();
    expect(JSON.stringify(avisos)).not.toContain("op1@ejemplo.test");
  });

  it("C5 · el evento operador_pago_sin_plan en el catálogo", async () => {
    const cuerpo = "pagó {monto} y el pago no corresponde a ningún plan pedido. Revísalo en la consola: {enlace}.";
    expect((catalogoAvisos as Reg).operador_pago_sin_plan).toEqual({ destinatarios: "operadores", canales: ["correo"], apagable: false, asunto: "Pago sin plan asociado", cuerpo: `{empresa} ${cuerpo}` });
    expect((textoAviso as (e: string, v: Reg) => unknown)("operador_pago_sin_plan", { empresa: "Empresa Prueba", monto: "$49.000", enlace: "https://app.prueba.test/x" })).toEqual({
      asunto: "Pago sin plan asociado",
      cuerpo: "Empresa Prueba pagó $49.000 y el pago no corresponde a ningún plan pedido. Revísalo en la consola: https://app.prueba.test/x.",
    });
    const w = await mundo();
    const res = await llamar(w.h, "GET", "notifications/preferences", { cookie: w.cookie });
    expect(res.status).toBe(200);
    const texto = JSON.stringify(await res.json());
    expect(texto).toContain("pago_recibido");
    expect(texto).not.toContain("operador_pago_sin_plan");
  });

  it("C6 · sin correo o sin operadores el pago igual se registra", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const caido = await pidioDos();
    caido.ctl.error = "correo caído";
    expect(await aplicar(caido, [P(caido.oid, "sus-ext-9", "49000", "pago-9")])).toBe(1);
    expect(await cobrosDe(caido)).toHaveLength(1);
    const avisos = await avisosDe(caido, "operador_pago_sin_plan");
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ operadorId: caido.op1, estado: "pendiente" });

    const solo = await pidioDos();
    await solo.store.collection<Ent>("operadores").update(solo.op1, (x) => void (x.activo = false));
    expect(await aplicar(solo, [P(solo.oid, "sus-ext-9", "49000", "pago-9")])).toBe(1);
    await esperaReal(60);
    expect(await cobrosDe(solo)).toHaveLength(1);
    expect(await avisosDe(solo, "operador_pago_sin_plan")).toEqual([]);
    expect(solo.enviar).not.toHaveBeenCalled();
  });

  it("C7 · el monto se compara con equalDecimals", async () => {
    const w = await pidioDos({ monto: "49000.0" });
    await aplicar(w, [P(w.oid, "sus-ext-1", "49000", "pago-1")]);
    expect(await subDe(w)).toMatchObject({ estado: "activa", planId: "inicial" });
  });

  it("C8 · la renovación de la suscripción pagada mantiene el plan", async () => {
    for (const [nombre, extra] of [
      ["activa", {}],
      ["suspendida por impago", { estado: "suspendida", suspendidaPor: "impago" }],
    ] as Array<[string, Reg]>) {
      const w = await mundo();
      await fijarSub(w, { ...PAGADA(), ...extra });
      const antes = await subDe(w);
      await aplicar(w, [P(w.oid, "sus-ext-1", "49000", "pago-3")]);
      const sub = await subDe(w);
      expect(sub, nombre).toMatchObject({ estado: "activa", planId: "inicial", periodoInicio: INICIO, periodoFin: FIN });
      expect(sub.intentos, nombre).toEqual(antes.intentos);
      expect(await avisosDe(w, "cuenta_reactivada"), nombre).toHaveLength(nombre === "activa" ? 0 : 2);
      expect(await avisosDe(w, "pago_recibido"), nombre).toHaveLength(2);
      expect(await avisosDe(w, "operador_pago_sin_plan"), nombre).toEqual([]);
    }
  });

  it("C9 · el cambio de plan rige cuando se cobra su precio", async () => {
    for (const [monto, id, planId, proximo] of [
      ["117810", "pago-4", "profesional", undefined], // RF-57: el total (99000 + IVA) del plan próximo
      ["49000", "pago-5", "inicial", "profesional"],
      ["12345", "pago-6", "inicial", "profesional"],
    ] as Array<[string, string, string, string | undefined]>) {
      const w = await mundo();
      await fijarSub(w, { ...PAGADA(), planProximo: "profesional" });
      await aplicar(w, [P(w.oid, "sus-ext-1", monto, id)]);
      const sub = await subDe(w);
      expect(sub, monto).toMatchObject({ estado: "activa", planId, periodoInicio: INICIO });
      expect(sub.planProximo, monto).toBe(proximo);
      expect(await avisosDe(w, "operador_pago_sin_plan"), monto).toEqual([]);
    }
  });

  it("C10 · un evento sin suscripción externa sigue como antes", async () => {
    for (const proveedor of ["ensayo", "manual"]) {
      const w = await mundo();
      await fijarSub(w, { estado: "prueba", planId: "profesional", planProximo: "inicial" });
      await aplicar(w, [P(w.oid, undefined, "49000", "pago-11")], proveedor);
      const sub = await subDe(w);
      expect(sub, proveedor).toMatchObject({ estado: "activa", planId: "inicial" });
      expect(sub.planProximo, proveedor).toBeUndefined();
      expect(await avisosDe(w, "operador_pago_sin_plan"), proveedor).toEqual([]);
    }
  });

  it("C13 · el intento de otro proveedor no calza", async () => {
    const w = await pidioDos({ proveedor: "mercadopago" });
    const antes = await subDe(w);
    await aplicar(w, [P(w.oid, "sus-ext-1", "49000", "pago-12")]);
    expect(await subDe(w)).toEqual(antes);
    expect(await avisosDe(w, "operador_pago_sin_plan")).toHaveLength(1);
  });
});
