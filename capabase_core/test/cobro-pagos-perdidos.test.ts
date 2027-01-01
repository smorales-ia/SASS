/**
 * #91 · cobro: ningún pago se pierde y ningún rechazo ajeno deja en mora. Datos inventados (RO-86). Nada de red: el correo
 * es un doble, el proveedor de cobro `ensayo` es un simulado con espías y la base un MemoryStore. El reloj se fija con
 * `vi.setSystemTime` (solo `Date`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { cobros } from "../src/cobro/morosidad";
import type { EventoCobro, ProveedorCobro } from "../src/cobro/proveedor";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";
import { correoCon } from "./ayudantes/correos";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const AHORA = "2026-12-15T12:00:00.000Z";
const DIA_SIGUIENTE = "2026-12-16T12:00:00.000Z";
const MES_DESPUES = "2027-01-15T12:00:00.000Z";
const FIN = "2027-01-10T12:00:00.000Z";
const APP = "https://app.prueba.test";
const IP = "203.0.113.7";
const MOTIVO_TARJETA = "Tarjeta rechazada de prueba";
const MOTIVO_DEVUELTO = "el pago fue devuelto o desconocido";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

function simulado(id = "ensayo") {
  const espias = {
    iniciar: vi.fn(async (..._a: unknown[]) => ({ tipo: "redirigir", url: "https://pago.prueba.test/p-1" })),
    cambiarPlan: vi.fn(async (..._a: unknown[]) => undefined),
    cancelar: vi.fn(async (..._a: unknown[]) => undefined),
    reanudar: vi.fn(async (..._a: unknown[]) => undefined),
    cerrarCancelacion: vi.fn(async (..._a: unknown[]) => undefined),
    procesarNotificacion: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
    sincronizar: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
  };
  return { id, ...espias } as unknown as ProveedorCobro & typeof espias;
}

const dirs: string[] = [];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));
const enT = (iso: string) => vi.setSystemTime(Date.parse(iso));
let altas = 0;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(ruta === "auth/register" ? { "x-real-ip": `203.0.113.${++altas}` } : {}), ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const segmentos = ruta.split("?")[0].split("/");
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: segmentos }) });
}

interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  sim: ReturnType<typeof simulado>;
  enviar: ReturnType<typeof vi.fn>;
  A: string;
  B: string;
  cookieAdmin: string;
  cookieOp: string;
  op1: string;
}

/**
 * A «Empresa Prueba» (admin, `activa`, `inicial` a 49000), B «Otra Empresa» (en `prueba` sin plan próximo: la tarea
 * `cobros` no la sincroniza) y dos operadores (el segundo inactivo)
 */
async function mundo(proveedor = "ensayo"): Promise<Mundo> {
  enT(AHORA);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-perdidos-"));
  dirs.push(dir);
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const sim = simulado(proveedor);
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro: sim } as never);
  await app.whenReady();
  await store.collection<Ent>("planes").update("inicial", (x) => void ((x.precioMensual = "49000"), (x.nombre = "Inicial")));
  const h = createHandlers(app);
  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Ana Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { id: j.org.id as string, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const a = await registrar("Empresa Prueba", "admin@prueba.test");
  const b = await registrar("Otra Empresa", "admin@otra.test");
  const op1 = await entrarComoOperador(app, h, { email: "op1@ejemplo.test", nombre: "Operador Uno", ip: IP });
  const op2 = await entrarComoOperador(app, h, { email: "op2@ejemplo.test", nombre: "Operador Dos", ip: IP });
  await store.collection<Ent>("operadores").update(op2.id, (x) => void (x.activo = false));
  const w: Mundo = { app, h, store, sim, enviar, A: a.id, B: b.id, cookieAdmin: a.cookie, cookieOp: op1.cookie, op1: op1.id };
  await fijarSub(w, { planId: "inicial", estado: "activa", periodoInicio: "2026-12-10T12:00:00.000Z", periodoFin: FIN });
  await fijarSub(w, { planId: "inicial", estado: "prueba", pruebaHasta: FIN, planProximo: undefined }, w.B);
  await esperaReal(60); // los correos del registro no son de esta prueba
  enviar.mockClear();
  return w;
}

const subCol = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("suscripciones");
const subDe = async (w: Mundo, oid = w.A) => {
  const l = await subCol(w, oid).find();
  expect(l).toHaveLength(1);
  return structuredClone(l[0]);
};
const fijarSub = (w: Mundo, cambios: Reg, oid = w.A) =>
  subCol(w, oid).update(`sus_${oid}`, (s) => {
    for (const [k, v] of Object.entries(cambios)) {
      if (v === undefined) delete s[k];
      else s[k] = v;
    }
  });

const intento = (s: string) => ({ suscripcionExterna: s, planId: "inicial", monto: "49000", proveedor: "ensayo", creado: "2026-12-01T12:00:00.000Z" });
/** A sin suscripción pagada, con los intentos que se den */
const sinPagar = (w: Mundo, cambios: Reg) => fijarSub(w, { suscripcionExterna: undefined, proveedor: "ensayo", ...cambios });

const pago = (w: Mundo, id: string, s: string) =>
  ({ tipo: "pago_confirmado", orgId: w.A, idExterno: id, monto: "49000", moneda: "CLP", fecha: "2026-12-15", periodo: "2026-12", suscripcionExterna: s }) as EventoCobro;
const rechazo = (w: Mundo, id: string, s?: string) =>
  ({ tipo: "pago_rechazado", orgId: w.A, idExterno: id, motivo: MOTIVO_TARJETA, fecha: "2026-12-15", ...(s ? { suscripcionExterna: s } : {}) }) as EventoCobro;
const devolucion = (w: Mundo, id: string, s: string) => ({ ...rechazo(w, id, s), devuelto: true, monto: "49000" }) as EventoCobro;

const aplicar = (w: Mundo, ev: EventoCobro): Promise<number> => (w.app as any).cobro.aplicar("ensayo", [ev]);
function correrCobros(w: Mundo, iso: string) {
  enT(iso);
  return cobros({ store: w.app.store, suscripciones: (w.app as any).suscripciones, avisos: w.app.avisos, cobro: w.app.cobro }, new Date(iso));
}

const avisosDe = async (w: Mundo, oid = w.A) => structuredClone(await w.store.paraEmpresa(oid).collection<Ent>("avisos").find());
const deEvento = async (w: Mundo, evento: string, oid = w.A) => (await avisosDe(w, oid)).filter((a) => a.evento === evento);
const cobrosDe = async (w: Mundo, oid = w.A) => structuredClone(await w.store.paraEmpresa(oid).collection<Ent>("cobros").find());
const registro = async (w: Mundo, id: string) => structuredClone(await w.store.collection<Ent>("eventos_cobro").get(id));
const cobroPagado = (w: Mundo, dia: string, idExterno: string) =>
  w.store
    .paraEmpresa(w.A)
    .collection<Ent>("cobros")
    .insert({ id: `cob_${idExterno}`, orgId: w.A, estado: "pagado", proveedor: "ensayo", monto: "49000", moneda: "CLP", fecha: dia, periodo: dia.slice(0, 7), idExterno });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_IVA", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#91 · suspendidas con un intento pendiente", () => {
  it("C1 · cobros recupera el pago de una cuenta suspendida por fin de prueba", async () => {
    const w = await mundo();
    await sinPagar(w, { estado: "suspendida", suspendidaPor: "fin_prueba", intentos: [intento("pre-1")] });
    w.sim.sincronizar.mockResolvedValue([pago(w, "pago-70", "pre-1")]);
    await correrCobros(w, AHORA);

    expect(w.sim.sincronizar).toHaveBeenCalledTimes(1);
    expect(w.sim.sincronizar.mock.calls[0][0]).toMatchObject({ orgId: w.A });
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "inicial", suscripcionExterna: "pre-1", periodoInicio: AHORA, periodoFin: MES_DESPUES });
    expect(Object.keys(sub)).not.toContain("suspendidaPor");
    expect(sub.intentos).toHaveLength(1);
    expect(sub.intentos[0]).toMatchObject({ suscripcionExterna: "pre-1", pagado: true });
    const lista = await cobrosDe(w);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ estado: "pagado", idExterno: "pago-70" });
    expect(await deEvento(w, "pago_recibido")).toHaveLength(2);
    expect(await deEvento(w, "cuenta_reactivada")).toHaveLength(0);
  });

  it("C2 · cobros recupera el pago de una cuenta suspendida por cancelación", async () => {
    const w = await mundo();
    await sinPagar(w, { estado: "suspendida", suspendidaPor: "cancelacion", intentos: [intento("pre-2")] });
    w.sim.sincronizar.mockResolvedValue([pago(w, "pago-71", "pre-2")]);
    await correrCobros(w, AHORA);

    const sub = await subDe(w);
    expect(sub.estado).toBe("activa");
    expect(Object.keys(sub)).not.toContain("suspendidaPor");
    const lista = await cobrosDe(w);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ estado: "pagado", idExterno: "pago-71" });
    expect(await deEvento(w, "cuenta_reactivada")).toHaveLength(2);
  });

  it("C3 · sin intento pendiente u otra suspensión no se sincroniza", async () => {
    const casos: Array<[string, string, Reg]> = [
      ["intentos pagado y anulado", "ensayo", { suspendidaPor: "fin_prueba", intentos: [{ ...intento("pre-1"), pagado: true }, { ...intento("pre-2"), anulado: true }] }],
      ["fin de prueba sin intentos", "ensayo", { suspendidaPor: "fin_prueba", intentos: undefined }],
      ["cancelación sin intentos", "ensayo", { suspendidaPor: "cancelacion", intentos: undefined }],
      ["suspendida por operador", "ensayo", { suspendidaPor: "operador", intentos: [intento("pre-3")] }],
      ["proveedor manual", "manual", { suspendidaPor: "fin_prueba", intentos: [intento("pre-1")] }],
    ];
    for (const [nombre, proveedor, cambios] of casos) {
      const w = await mundo(proveedor);
      await sinPagar(w, { estado: "suspendida", ...cambios });
      w.sim.sincronizar.mockResolvedValue([pago(w, "pago-70", "pre-1")]);
      const antes = await subDe(w);
      await correrCobros(w, AHORA);
      expect(w.sim.sincronizar, nombre).not.toHaveBeenCalled();
      expect(await subDe(w), nombre).toEqual(antes);
    }
  });
});

describe("#91 · orden de las diarias", () => {
  it("C5 · quien paga el último día de prueba no pasa por suspendida", async () => {
    const w = await mundo();
    await sinPagar(w, { estado: "prueba", pruebaHasta: "2026-12-15T10:00:00.000Z", planProximo: "inicial", intentos: [intento("pre-1")] });
    w.sim.sincronizar.mockResolvedValue([pago(w, "pago-72", "pre-1")]);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);

    // el arranque ya corrió las diarias de hoy y dejó sus candados: se liberan los dos que esta prueba mira
    for (const id of ["cobros:2026-12-15", "prueba:2026-12-15"]) await w.store.collection<Ent>("tareas_corridas").remove(id);

    const { tareas } = await w.app.tareas.correr(new Date(AHORA), { solo: "diarias" });

    const nombres = tareas.map((t) => t.tarea);
    expect(nombres).toContain("cobros");
    expect(nombres).toContain("prueba");
    expect(nombres.indexOf("cobros")).toBeLessThan(nombres.indexOf("prueba"));
    expect(tareas.find((t) => t.tarea === "prueba")?.detalle).toEqual({ suspendidas: 0 });
    const sub = await subDe(w);
    expect(sub.estado).toBe("activa");
    expect(Object.keys(sub)).not.toContain("suspendidaPor");
    const lista = await cobrosDe(w);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ estado: "pagado", idExterno: "pago-72" });
  });
});

/** A en `prueba` con su intento; la primera aplicación de `pago-50` se corta después del cobro */
async function cortado(): Promise<Mundo> {
  const w = await mundo();
  await sinPagar(w, { estado: "prueba", pruebaHasta: FIN, planProximo: "inicial", intentos: [intento("pre-1")] });
  vi.spyOn((w.app as any).suscripciones, "pagoConfirmado").mockRejectedValueOnce(new Error("corte de prueba"));
  await expect(aplicar(w, pago(w, "pago-50", "pre-1"))).rejects.toThrow("corte de prueba");
  return w;
}

/** El estado final de un `pago-50` cortado y después terminado: nada duplicado y el período del instante recibido */
async function terminadoSinDuplicar(w: Mundo) {
  expect(await subDe(w)).toMatchObject({ estado: "activa", periodoInicio: AHORA, periodoFin: MES_DESPUES });
  expect((await cobrosDe(w)).filter((c) => c.idExterno === "pago-50")).toHaveLength(1);
  expect(await deEvento(w, "pago_recibido")).toHaveLength(2);
  expect(await registro(w, "ensayo:pago-50")).toMatchObject({ terminado: true });
}

describe("#91 · evento terminado", () => {
  it("C6 · el registro de un evento aplicado queda terminado", async () => {
    const w = await mundo();
    await fijarSub(w, { proveedor: "ensayo", suscripcionExterna: "pre-1" });
    expect(await aplicar(w, pago(w, "pago-50", "pre-1"))).toBe(1);
    expect(await registro(w, "ensayo:pago-50")).toMatchObject({ terminado: true });
  });

  it("C7 · un evento cortado se termina con el reintento sin duplicar", async () => {
    const w = await cortado();
    expect(await registro(w, "ensayo:pago-50")).toMatchObject({ terminado: false });
    enT(DIA_SIGUIENTE);
    expect(await aplicar(w, pago(w, "pago-50", "pre-1"))).toBe(1);
    expect(await aplicar(w, pago(w, "pago-50", "pre-1"))).toBe(0);
    await terminadoSinDuplicar(w);
  });

  it("C8 · la sincronización termina un evento cortado", async () => {
    const w = await cortado();
    expect(await registro(w, "ensayo:pago-50")).toMatchObject({ terminado: false });
    w.sim.sincronizar.mockResolvedValue([pago(w, "pago-50", "pre-1")]);
    await correrCobros(w, DIA_SIGUIENTE);
    await correrCobros(w, DIA_SIGUIENTE);
    expect(w.sim.sincronizar).toHaveBeenCalledTimes(2);
    await terminadoSinDuplicar(w);
  });

  it("C7 · un efecto que siempre falla no frena a los demás eventos del lote", async () => {
    const w = await mundo();
    await sinPagar(w, { estado: "prueba", pruebaHasta: FIN, planProximo: "inicial", intentos: [intento("pre-1")] });
    const suscripciones = (w.app as any).suscripciones;
    const real = suscripciones.pagoConfirmado.bind(suscripciones);
    vi.spyOn(suscripciones, "pagoConfirmado").mockImplementation(async (...args: unknown[]) => {
      if (args[0] === w.A) throw new Error("corte de prueba");
      return real(...args);
    });
    const lote = [pago(w, "pago-90", "pre-1"), { ...pago(w, "pago-91", "pre-9"), orgId: w.B } as EventoCobro];
    const aplicarLote = (): Promise<number> => (w.app as any).cobro.aplicar("ensayo", lote);

    await expect(aplicarLote()).rejects.toThrow("corte de prueba");
    expect(await registro(w, "ensayo:pago-90")).toMatchObject({ terminado: false });
    expect(await registro(w, "ensayo:pago-91")).toMatchObject({ terminado: true });

    await expect(aplicarLote()).rejects.toThrow("corte de prueba");
    expect(await registro(w, "ensayo:pago-90")).toMatchObject({ terminado: false });
    expect(await registro(w, "ensayo:pago-91")).toMatchObject({ terminado: true });
    expect((await cobrosDe(w, w.B)).filter((c) => c.idExterno === "pago-91")).toHaveLength(1);
  });

  it("C9 · un registro guardado antes cuenta como terminado", async () => {
    const w = await mundo();
    await sinPagar(w, { estado: "prueba", pruebaHasta: FIN, planProximo: "inicial", intentos: [intento("pre-1")] });
    await w.store.collection<Ent>("eventos_cobro").insert({ id: "ensayo:pago-60", proveedor: "ensayo", tipo: "pago_confirmado", orgId: w.A, recibido: "2026-12-01T12:00:00.000Z" });
    expect(await aplicar(w, pago(w, "pago-60", "pre-1"))).toBe(0);
    expect(await cobrosDe(w)).toHaveLength(0);
    expect((await subDe(w)).estado).toBe("prueba");
    expect(await deEvento(w, "pago_recibido")).toHaveLength(0);
  });
});

describe("#91 · rechazo y devolución de otra suscripción", () => {
  it("C10 · el rechazo de otra suscripción no deja en mora", async () => {
    const w = await mundo();
    await fijarSub(w, { proveedor: "ensayo", suscripcionExterna: "pre-B", morosaDesde: undefined });
    await cobroPagado(w, "2026-12-15", "pago-B1");
    const antes = await subDe(w);
    expect(await aplicar(w, rechazo(w, "cuota-A1:rechazado", "pre-A"))).toBe(1);
    expect(await registro(w, "ensayo:cuota-A1:rechazado")).toMatchObject({ terminado: true });
    expect(await subDe(w)).toEqual(antes);
    expect(await deEvento(w, "pago_fallido")).toHaveLength(0);
  });

  it("C11 · el rechazo de la suscripción pagada o sin suscripción sigue la regla de hoy", async () => {
    const casos: Array<[string, Reg, string, string | undefined]> = [
      ["de la pagada", { estado: "activa", suscripcionExterna: "pre-B" }, "cuota-B2:rechazado", "pre-B"],
      ["sin suscripción en el evento", { estado: "activa", suscripcionExterna: "pre-B" }, "cuota-B3:rechazado", undefined],
      ["sin suscripción en la cuenta", { estado: "prueba", planProximo: "inicial", suscripcionExterna: undefined }, "cuota-A4:rechazado", "pre-A"],
    ];
    for (const [nombre, cambios, id, s] of casos) {
      const w = await mundo();
      await fijarSub(w, { proveedor: "ensayo", ...cambios });
      await aplicar(w, rechazo(w, id, s));
      expect(await subDe(w), nombre).toMatchObject({ estado: "pago_pendiente", morosaDesde: AHORA, motivoMora: MOTIVO_TARJETA });
      expect(await deEvento(w, "pago_fallido"), nombre).toHaveLength(2);
    }
  });

  it("C12 · la devolución de la suscripción pagada marca el cobro y abre la mora", async () => {
    const w = await mundo();
    await fijarSub(w, { proveedor: "ensayo", suscripcionExterna: "pre-B" });
    await cobroPagado(w, "2026-12-15", "cuota-9");
    const antes = await cobrosDe(w);
    await aplicar(w, devolucion(w, "cuota-9:devuelto", "pre-B"));

    expect(await cobrosDe(w)).toEqual([{ ...antes[0], estado: "devuelto" }]);
    expect(await subDe(w)).toMatchObject({ estado: "pago_pendiente", motivoMora: MOTIVO_DEVUELTO });
    const avisos = await deEvento(w, "operador_pago_devuelto");
    expect(avisos).toHaveLength(1);
    expect(avisos[0].operadorId).toBe(w.op1);

    const historial = await llamar(w.h, "GET", "account/payments", { cookie: w.cookieAdmin });
    expect(historial.status).toBe(200);
    expect((await historial.json()).items).toEqual([expect.objectContaining({ id: "cob_cuota-9", estado: "devuelto" })]);
    const consola = await llamar(w.h, "GET", "plataforma/payments?estado=devuelto", { cookie: w.cookieOp });
    expect(consola.status).toBe(200);
    expect((await consola.json()).items).toEqual([expect.objectContaining({ id: "cob_cuota-9", estado: "devuelto" })]);
  });

  it("C13 · la devolución de otra suscripción marca el cobro y no cambia la cuenta", async () => {
    const w = await mundo();
    await fijarSub(w, { proveedor: "ensayo", suscripcionExterna: "pre-B" });
    await cobroPagado(w, "2026-12-14", "cuota-A5");
    const antes = await subDe(w);
    const cobrosAntes = await cobrosDe(w);
    await aplicar(w, devolucion(w, "cuota-A5:devuelto", "pre-A"));

    expect(await cobrosDe(w)).toEqual([{ ...cobrosAntes[0], estado: "devuelto" }]);
    expect(await subDe(w)).toEqual(antes);
    expect(await deEvento(w, "pago_fallido")).toHaveLength(0);
    expect(await deEvento(w, "operador_pago_devuelto")).toHaveLength(0);
  });
});

describe("#91 · empresa inexistente", () => {
  it("C18 · el pago de una empresa inexistente avisa a los operadores", async () => {
    for (const caido of [false, true]) {
      const nombre = caido ? "correo caído" : "correo sano";
      const w = await mundo();
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      if (caido) w.enviar.mockRejectedValue(new Error("correo caído de prueba"));
      w.sim.procesarNotificacion.mockResolvedValue([{ ...pago(w, "pago-80", "pre-9"), orgId: "org_no_existe" } as EventoCobro]);

      const res = await llamar(w.h, "POST", "cobro/ensayo/notificacion", { body: {} });

      expect(res.status, nombre).toBe(200);
      expect(await registro(w, "ensayo:pago-80"), nombre).toMatchObject({ terminado: true });
      for (const oid of [w.A, w.B]) expect((await cobrosDe(w, oid)).filter((c) => c.idExterno === "pago-80"), nombre).toHaveLength(0);
      if (caido) continue;
      const enviados = () => w.enviar.mock.calls.map((c) => c[0] as { para: string; asunto: string; texto: string });
      const aOp1 = enviados().filter((m) => m.para === "op1@ejemplo.test");
      expect(aOp1).toHaveLength(1);
      const sinPlan = correoCon(aOp1, { asunto: "Pago sin plan asociado", para: "op1@ejemplo.test" });
      expect(sinPlan.asunto).toBe("Pago sin plan asociado");
      expect(sinPlan.texto.startsWith("______ pagó $49.000 y el pago no corresponde a ningún plan pedido.")).toBe(true);
      expect(enviados().filter((m) => m.para === "op2@ejemplo.test")).toHaveLength(0);

      // un rechazo de la empresa inexistente no envía nada
      w.enviar.mockClear();
      await aplicar(w, { ...rechazo(w, "cuota-80:rechazado", "pre-9"), orgId: "org_no_existe" } as EventoCobro);
      expect(w.enviar).not.toHaveBeenCalled();
    }
  });
});
