/**
 * #63 RF-23 · mora falsa, devoluciones, cancelación hecha en la pasarela y suspendidas con pago. Datos inventados (RO-86).
 * Nada de red: el correo es un doble, el proveedor de cobro `ensayo` es un simulado con espías y la base un MemoryStore.
 * El reloj se fija con `vi.setSystemTime` (solo `Date`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { cobros, sincronizarEmpresa } from "../src/cobro/morosidad";
import type { EventoCobro, ProveedorCobro } from "../src/cobro/proveedor";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const AHORA = "2026-12-15T12:00:00.000Z";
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

/** Un `ProveedorCobro` de prueba con métodos espía; con `id: "manual"` es el proveedor elegido `manual` */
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

/** Cada alta llega desde su propia IP inventada: el límite de crear cuenta por IP (RF-47) no es lo que se mide aquí */
let altas = 0;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(ruta === "auth/register" ? { "x-real-ip": `203.0.113.${++altas}` } : {}),...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  sim: ReturnType<typeof simulado>;
  enviar: ReturnType<typeof vi.fn>;
  A: string;
  B: string;
  op1: string;
  op2: string;
  registrar: (empresa: string, email: string) => Promise<string>;
}

/** A «Empresa Prueba» (admin y un miembro, `activa`, `inicial`), B «Otra Empresa» y dos operadores (el segundo inactivo) */
async function mundo(proveedor = "ensayo"): Promise<Mundo> {
  enT(AHORA);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-cierre-"));
  dirs.push(dir);
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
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
    return j.org.id as string;
  };
  const A = await registrar("Empresa Prueba", "admin@prueba.test");
  await store.collection<Ent>("users").insert({ id: "u_miembro", orgId: A, email: "miembro@prueba.test", name: "Edu Miembro", role: "editor", passwordHash: "x", createdAt: AHORA });
  const B = await registrar("Otra Empresa", "admin@otra.test");
  const op1 = await entrarComoOperador(app, h, { email: "op1@ejemplo.test", nombre: "Operador Uno", ip: IP });
  const op2 = await entrarComoOperador(app, h, { email: "op2@ejemplo.test", nombre: "Operador Dos", ip: IP });
  await store.collection<Ent>("operadores").update(op2.id, (x) => void (x.activo = false));
  const w: Mundo = { app, h, store, sim, enviar, A, B, op1: op1.id, op2: op2.id, registrar };
  for (const oid of [A, B]) await fijarSub(w, { planId: "inicial", estado: "activa", periodoInicio: "2026-12-10T12:00:00.000Z", periodoFin: FIN }, oid);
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
const avisosDe = async (w: Mundo, oid = w.A) => structuredClone(await w.store.paraEmpresa(oid).collection<Ent>("avisos").find());
const deEvento = async (w: Mundo, evento: string, oid = w.A) => (await avisosDe(w, oid)).filter((a) => a.evento === evento);
const eventosCobro = async (w: Mundo) => (await w.store.collection<Ent>("eventos_cobro").find()).map((e) => e.id);
const cobroPagado = (w: Mundo, dia: string, idExterno = `cuota-${dia}`) =>
  w.store
    .paraEmpresa(w.A)
    .collection<Ent>("cobros")
    .insert({ id: `cob_${idExterno}`, orgId: w.A, estado: "pagado", proveedor: "ensayo", monto: "49000", moneda: "CLP", fecha: dia, periodo: dia.slice(0, 7), idExterno });

const aplicar = (w: Mundo, ev: EventoCobro): Promise<number> => (w.app as any).cobro.aplicar("ensayo", [ev]);
const rechazo = (w: Mundo, id: string, fecha?: string) => ({ tipo: "pago_rechazado", orgId: w.A, idExterno: id, motivo: MOTIVO_TARJETA, ...(fecha ? { fecha } : {}) }) as EventoCobro;
const devolucion = (w: Mundo, id: string, fecha: string, monto: string | null = "49000") =>
  ({ tipo: "pago_rechazado", orgId: w.A, idExterno: id, motivo: "Mercado Pago rechazó el cobro", fecha, devuelto: true, ...(monto === null ? {} : { monto }) }) as EventoCobro;
const cancelacion = (w: Mundo, s: string) => ({ tipo: "suscripcion_cancelada", orgId: w.A, idExterno: `${s}:cancelada`, suscripcionExterna: s }) as EventoCobro;

function correrCobros(w: Mundo, iso: string) {
  enT(iso);
  return cobros({ store: w.app.store, suscripciones: (w.app as any).suscripciones, avisos: w.app.avisos, cobro: w.app.cobro }, new Date(iso));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_COBRO", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#63 RF-23 · mora falsa", () => {
  it("C1 · un rechazo anterior al último pago no abre la mora", async () => {
    const w = await mundo();
    await cobroPagado(w, "2026-12-10");
    expect(await aplicar(w, rechazo(w, "cuota-1:rechazado", "2026-11-10"))).toBe(1);
    expect(await eventosCobro(w)).toContain("ensayo:cuota-1:rechazado");
    const sub = await subDe(w);
    expect(sub.estado).toBe("activa");
    expect(Object.keys(sub)).not.toContain("morosaDesde");
    expect(Object.keys(sub)).not.toContain("motivoMora");
    expect(await deEvento(w, "pago_fallido")).toHaveLength(0);
  });

  it("C1 · en un mismo lote de sincronizar, el pago confirmado se aplica antes que un rechazo o una devolución anteriores", async () => {
    const pago = (w: Mundo) =>
      ({ tipo: "pago_confirmado", orgId: w.A, idExterno: "cuota-12", monto: "49000", fecha: "2026-12-10", periodo: "2026-12", suscripcionExterna: "pre-1" }) as EventoCobro;
    const casos: Array<[string, (w: Mundo) => EventoCobro]> = [
      ["rechazo", (w) => rechazo(w, "cuota-11:rechazado", "2026-12-09")],
      ["devolución", (w) => devolucion(w, "cuota-11:devuelto", "2026-12-09")],
    ];
    for (const [nombre, anterior] of casos) {
      const w = await mundo();
      await fijarSub(w, { proveedor: "ensayo", suscripcionExterna: "pre-1" });
      // el proveedor lista el rechazo o la devolución antes que el pago
      const lote = [anterior(w), pago(w)];
      const ids = lote.map((e) => e.idExterno);
      w.sim.sincronizar.mockResolvedValue(lote);
      expect(await sincronizarEmpresa(w.app.cobro, (await subDe(w)) as never), nombre).toEqual({ proveedor: "ensayo", nuevos: 2 });
      expect(w.sim.sincronizar, nombre).toHaveBeenCalledTimes(1);
      expect(await eventosCobro(w), nombre).toEqual(expect.arrayContaining(ids.map((id) => `ensayo:${id}`)));
      const sub = await subDe(w);
      expect(sub.estado, nombre).toBe("activa");
      expect(Object.keys(sub), nombre).not.toContain("morosaDesde");
      expect(Object.keys(sub), nombre).not.toContain("motivoMora");
      expect(await deEvento(w, "pago_recibido"), nombre).not.toHaveLength(0);
      expect(await deEvento(w, "pago_fallido"), nombre).toHaveLength(0);
      expect(await deEvento(w, "operador_pago_devuelto"), nombre).toHaveLength(0);
      // el arreglo que devolvió el proveedor no cambia de orden
      expect(lote.map((e) => e.idExterno), nombre).toEqual(ids);
    }
  });

  it("C2 · un rechazo del mismo día o posterior al último pago abre la mora", async () => {
    for (const [id, fecha] of [["cuota-2:rechazado", "2026-12-10"], ["cuota-3:rechazado", "2026-12-14"]]) {
      const w = await mundo();
      await cobroPagado(w, "2026-12-10");
      await aplicar(w, rechazo(w, id, fecha));
      expect(await subDe(w), fecha).toMatchObject({ estado: "pago_pendiente", morosaDesde: AHORA, motivoMora: MOTIVO_TARJETA });
      const avisos = await deEvento(w, "pago_fallido");
      expect(avisos, fecha).toHaveLength(2);
      for (const a of avisos) {
        expect(a.cuerpo).toContain(`No pudimos cobrar el plan Inicial de Empresa Prueba: ${MOTIVO_TARJETA}.`);
        expect(a.cuerpo).toContain("antes del 25 de diciembre de 2026");
      }
    }
  });

  it("C3 · sin fecha o sin pagos el rechazo se aplica como antes", async () => {
    const casos: Array<[string, (w: Mundo) => Promise<unknown>]> = [
      [
        "sin fecha",
        async (w) => {
          await cobroPagado(w, "2026-12-10");
          return aplicar(w, rechazo(w, "cuota-4:rechazado"));
        },
      ],
      [
        "prueba sin cobros",
        async (w) => {
          await fijarSub(w, { estado: "prueba", planProximo: "inicial" });
          return aplicar(w, rechazo(w, "cuota-5:rechazado", "2026-11-10"));
        },
      ],
    ];
    for (const [nombre, hacer] of casos) {
      const w = await mundo();
      await hacer(w);
      expect(await subDe(w), nombre).toMatchObject({ estado: "pago_pendiente", morosaDesde: AHORA });
      expect(await deEvento(w, "pago_fallido"), nombre).toHaveLength(2);
    }
  });
});

describe("#63 RF-23 · devoluciones", () => {
  it("C5 · la devolución del cobro vigente abre la mora con su motivo", async () => {
    const w = await mundo();
    await cobroPagado(w, "2026-12-10", "cuota-9");
    const antesB = await avisosDe(w, w.B);
    expect(await aplicar(w, devolucion(w, "cuota-9:devuelto", "2026-12-10"))).toBe(1);
    expect(await aplicar(w, devolucion(w, "cuota-9:devuelto", "2026-12-10"))).toBe(0);
    expect(await subDe(w)).toMatchObject({ estado: "pago_pendiente", morosaDesde: AHORA, motivoMora: MOTIVO_DEVUELTO });
    const avisos = await deEvento(w, "pago_fallido");
    expect(avisos).toHaveLength(2);
    for (const a of avisos) expect(a.cuerpo).toContain(`No pudimos cobrar el plan Inicial de Empresa Prueba: ${MOTIVO_DEVUELTO}.`);
    expect(await avisosDe(w, w.B)).toEqual(antesB);
  });

  it("C6 · la devolución que abre la mora avisa a los operadores activos", async () => {
    for (const monto of ["49000", null]) {
      const w = await mundo();
      await cobroPagado(w, "2026-12-10", "cuota-9");
      await aplicar(w, devolucion(w, "cuota-9:devuelto", "2026-12-10", monto));
      await aplicar(w, devolucion(w, "cuota-9:devuelto", "2026-12-10", monto));
      const avisos = await deEvento(w, "operador_pago_devuelto");
      expect(avisos, String(monto)).toHaveLength(1);
      expect(avisos[0]).toMatchObject({ canal: "correo", operadorId: w.op1, asunto: "Pago devuelto" });
      const resto = "fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala en la consola: https://app.prueba.test/plataforma.";
      expect(avisos[0].cuerpo).toBe(`El pago de ${monto === null ? "______" : "$49.000"} de Empresa Prueba ${resto}`);
      expect((await avisosDe(w)).filter((a) => a.operadorId === w.op2)).toHaveLength(0);
      const enviados = w.enviar.mock.calls.map((c) => c[0] as { para: string; asunto: string });
      expect(enviados.filter((m) => m.para === "op1@ejemplo.test" && m.asunto === "Pago devuelto")).toHaveLength(1);
      expect(enviados.filter((m) => m.para === "op2@ejemplo.test")).toHaveLength(0);
    }
  });

  it("C7 · sin entrar en mora por una devolución no se avisa a los operadores", async () => {
    // a: se devuelve un cobro que ya no es el vigente
    const a = await mundo();
    await cobroPagado(a, "2026-11-10", "cuota-8");
    await cobroPagado(a, "2026-12-10", "cuota-9");
    await aplicar(a, devolucion(a, "cuota-8:devuelto", "2026-11-10"));
    const subA = await subDe(a);
    expect(subA.estado).toBe("activa");
    expect(Object.keys(subA)).not.toContain("morosaDesde");
    expect(await deEvento(a, "pago_fallido")).toHaveLength(0);
    expect(await deEvento(a, "operador_pago_devuelto")).toHaveLength(0);

    // b: entra en mora por un rechazo, no por una devolución
    const b = await mundo();
    await cobroPagado(b, "2026-12-10", "cuota-9");
    await aplicar(b, rechazo(b, "cuota-10:rechazado", "2026-12-14"));
    expect((await subDe(b)).estado).toBe("pago_pendiente");
    expect(await deEvento(b, "operador_pago_devuelto")).toHaveLength(0);

    // c: ya estaba en mora
    const c = await mundo();
    await cobroPagado(c, "2026-12-10", "cuota-9");
    await fijarSub(c, { estado: "pago_pendiente", morosaDesde: "2026-12-12T12:00:00.000Z", motivoMora: MOTIVO_TARJETA });
    await aplicar(c, devolucion(c, "cuota-9:devuelto", "2026-12-10"));
    expect(await subDe(c)).toMatchObject({ morosaDesde: "2026-12-12T12:00:00.000Z", motivoMora: MOTIVO_TARJETA });
    expect(await deEvento(c, "pago_fallido")).toHaveLength(0);
    expect(await deEvento(c, "operador_pago_devuelto")).toHaveLength(0);
  });
});

describe("#63 RF-23 · cancelación en la pasarela", () => {
  const PAGADA = { estado: "activa", proveedor: "ensayo", suscripcionExterna: "pre-1", cancelarAlFinal: undefined, periodoFin: FIN };

  it("C11 · la cancelación del cliente en la pasarela corta el plan al fin del período", async () => {
    const w = await mundo();
    await fijarSub(w, PAGADA);
    const antes = await avisosDe(w);
    await aplicar(w, cancelacion(w, "pre-1"));
    expect(await subDe(w)).toMatchObject({ estado: "activa", cancelarAlFinal: true, suscripcionExternaCancelada: "pre-1", periodoFin: FIN });
    expect(await avisosDe(w)).toEqual(antes);
    await correrCobros(w, FIN);
    expect(await subDe(w)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    const avisos = await deEvento(w, "cuenta_suspendida");
    expect(avisos).toHaveLength(2);
    for (const a of avisos) expect(a.cuerpo).toContain("quedó suspendida (plan cancelado)");
    expect(w.sim.cerrarCancelacion).not.toHaveBeenCalled();
  });

  it("C12 · la cancelación de un intento abandonado u otra suscripción no toca la cuenta", async () => {
    const casos: Array<[string, string | undefined, (w: Mundo) => EventoCobro]> = [
      ["intento abandonado", "pre-1", (w) => cancelacion(w, "pre-abandonada")],
      ["otra suscripción", "pre-1", (w) => cancelacion(w, "pre-0")],
      ["evento sin suscripción", "pre-1", (w) => ({ tipo: "suscripcion_cancelada", orgId: w.A, idExterno: "pre-9:cancelada" })],
      ["cuenta sin suscripción pagada", undefined, (w) => cancelacion(w, "pre-1")],
    ];
    for (const [nombre, pagada, evento] of casos) {
      const w = await mundo();
      await fijarSub(w, { ...PAGADA, suscripcionExterna: pagada });
      const antes = { sub: await subDe(w), avisos: await avisosDe(w) };
      const ev = evento(w);
      expect(await aplicar(w, ev), nombre).toBe(1);
      expect(await eventosCobro(w), nombre).toContain(`ensayo:${ev.idExterno}`);
      expect(await subDe(w), nombre).toEqual(antes.sub);
      expect(await avisosDe(w), nombre).toEqual(antes.avisos);
    }
  });

  it("C13 · la cancelación no cambia el estado de una cuenta en prueba, suspendida, en mora o ya cancelada", async () => {
    const casos: Array<[string, Reg]> = [
      ["a: prueba", { estado: "prueba", planProximo: "inicial" }],
      ["b: suspendida por cancelación", { estado: "suspendida", suspendidaPor: "cancelacion" }],
      ["c: suspendida por impago", { estado: "suspendida", suspendidaPor: "impago" }],
      ["d: en mora", { estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z", motivoMora: MOTIVO_TARJETA }],
      ["e: ya cancelada", { estado: "activa", cancelarAlFinal: true }],
    ];
    for (const [nombre, cambios] of casos) {
      const w = await mundo();
      await fijarSub(w, { ...PAGADA, ...cambios });
      const antes = { sub: await subDe(w), avisos: await avisosDe(w) };
      await aplicar(w, cancelacion(w, "pre-1"));
      expect(await subDe(w), nombre).toEqual({ ...antes.sub, suscripcionExternaCancelada: "pre-1" });
      expect(await avisosDe(w), nombre).toEqual(antes.avisos);
    }
  });

  it("C13 · un cobro de la suscripción que la pasarela ya informó cancelada deja la cuenta activa hasta el nuevo fin", async () => {
    const NUEVO_FIN = "2027-01-15T12:00:00.000Z";
    const CANCELADA = { ...PAGADA, suscripcionExternaCancelada: "pre-1" };
    const pago = (w: Mundo, suscripcionExterna?: string) =>
      ({ tipo: "pago_confirmado", orgId: w.A, idExterno: "cuota-13", monto: "49000", fecha: "2026-12-15", periodo: "2026-12", ...(suscripcionExterna ? { suscripcionExterna } : {}) }) as EventoCobro;

    const conMarca: Array<[string, Reg]> = [
      ["en mora", { estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z", motivoMora: MOTIVO_TARJETA }],
      ["suspendida por impago", { estado: "suspendida", suspendidaPor: "impago" }],
    ];
    for (const [nombre, cambios] of conMarca) {
      const w = await mundo();
      await fijarSub(w, { ...CANCELADA, ...cambios });
      expect(await aplicar(w, pago(w, "pre-1")), nombre).toBe(1);
      expect(await subDe(w), nombre).toMatchObject({ estado: "activa", cancelarAlFinal: true, periodoFin: NUEVO_FIN, suscripcionExterna: "pre-1", suscripcionExternaCancelada: "pre-1" });
    }

    // control: un pago manual no marca la cancelación
    const manual = await mundo();
    await fijarSub(manual, { ...CANCELADA, estado: "suspendida", suspendidaPor: "impago" });
    expect(await (manual.app as any).cobro.aplicar("manual", [pago(manual)])).toBe(1);
    const subManual = await subDe(manual);
    expect(subManual).toMatchObject({ estado: "activa", proveedor: "manual", periodoInicio: FIN, periodoFin: "2027-02-10T12:00:00.000Z" });
    expect(Object.keys(subManual)).not.toContain("cancelarAlFinal");

    // control: el pago de `pre-3` por un intento, con `pre-2` cancelada, tampoco
    const otra = await mundo();
    const intento = { proveedor: "ensayo", suscripcionExterna: "pre-3", planId: "inicial", monto: "49000", creado: AHORA };
    await fijarSub(otra, { ...PAGADA, estado: "suspendida", suspendidaPor: "impago", suscripcionExterna: "pre-2", suscripcionExternaCancelada: "pre-2", intentos: [intento] });
    expect(await aplicar(otra, pago(otra, "pre-3"))).toBe(1);
    const subOtra = await subDe(otra);
    expect(subOtra).toMatchObject({ estado: "activa", periodoFin: NUEVO_FIN, suscripcionExterna: "pre-3", suscripcionExternaCancelada: "pre-2" });
    expect(Object.keys(subOtra)).not.toContain("cancelarAlFinal");
  });

  it("C14 · el cierre no llama al proveedor si la suscripción pagada ya está cancelada", async () => {
    const casos: Array<[string | undefined, number]> = [
      [undefined, 1],
      ["pre-0", 1],
      ["pre-1", 0],
    ];
    for (const [cancelada, llamadas] of casos) {
      const w = await mundo();
      await fijarSub(w, { ...PAGADA, cancelarAlFinal: true, suscripcionExternaCancelada: cancelada });
      await correrCobros(w, FIN);
      expect(await subDe(w), String(cancelada)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
      expect(await deEvento(w, "cuenta_suspendida"), String(cancelada)).toHaveLength(2);
      expect(w.sim.cerrarCancelacion, String(cancelada)).toHaveBeenCalledTimes(llamadas);
    }
  });

  it("C17 · la cancelación se aplica una sola vez aunque la traigan la notificación y la tarea", async () => {
    const w = await mundo();
    await fijarSub(w, PAGADA);
    await fijarSub(w, { estado: "suspendida", suspendidaPor: "operador" }, w.B);
    w.sim.sincronizar.mockImplementation(async (s: any) => (s.orgId === w.A ? [cancelacion(w, "pre-1")] : []));
    const antes = await avisosDe(w);
    await aplicar(w, cancelacion(w, "pre-1"));
    const tras = await subDe(w);
    expect(tras).toMatchObject({ cancelarAlFinal: true, suscripcionExternaCancelada: "pre-1" });
    await correrCobros(w, "2026-12-16T12:00:00.000Z");
    await correrCobros(w, "2026-12-16T12:00:00.000Z");
    expect(w.sim.sincronizar).toHaveBeenCalledTimes(2);
    expect((await eventosCobro(w)).filter((id) => id === "ensayo:pre-1:cancelada")).toHaveLength(1);
    expect(await subDe(w)).toEqual(tras);
    expect(await avisosDe(w)).toEqual(antes);
  });
});

describe("#63 RF-23 · suspendida con pago", () => {
  it("C18 · cobros sincroniza las suspendidas por impago", async () => {
    for (const proveedor of ["ensayo", "manual"]) {
      const w = await mundo(proveedor);
      for (const oid of [w.A, w.B]) await fijarSub(w, { estado: "suspendida", suspendidaPor: "operador" }, oid);
      const crear = async (nombre: string, cambios: Reg) => {
        const oid = await w.registrar(`Empresa ${nombre}`, `${nombre.toLowerCase()}@prueba.test`);
        await fijarSub(w, { planId: "inicial", proveedor: "ensayo", estado: "suspendida", periodoFin: FIN, ...cambios }, oid);
        return oid;
      };
      const E = await crear("E", { suspendidaPor: "impago", morosaDesde: "2026-11-20T12:00:00.000Z" });
      const otras = [await crear("O", { suspendidaPor: "operador" }), await crear("K", { suspendidaPor: "cancelacion" }), await crear("P", { suspendidaPor: "fin_prueba" })];
      w.sim.sincronizar.mockImplementation(async (s: any) =>
        s.orgId === E ? [{ tipo: "pago_confirmado", orgId: E, idExterno: "pago-40", monto: "49000", moneda: "CLP", fecha: "2026-12-09", periodo: "2026-12" }] : [],
      );
      const antes = await Promise.all(otras.map((o) => subDe(w, o)));
      await correrCobros(w, "2026-12-10T12:00:00.000Z");
      expect(await Promise.all(otras.map((o) => subDe(w, o)))).toEqual(antes);
      const sub = await subDe(w, E);
      if (proveedor === "manual") {
        expect(w.sim.sincronizar).not.toHaveBeenCalled();
        expect(sub).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });
        continue;
      }
      expect(w.sim.sincronizar).toHaveBeenCalledTimes(1);
      expect((w.sim.sincronizar.mock.calls[0][0] as { orgId: string }).orgId).toBe(E);
      expect(sub.estado).toBe("activa");
      expect(Object.keys(sub)).not.toContain("suspendidaPor");
      expect(Object.keys(sub)).not.toContain("morosaDesde");
      const avisos = await deEvento(w, "cuenta_reactivada", E);
      expect(avisos).toHaveLength(2);
      for (const a of avisos) expect(a.asunto).toBe("Tu cuenta está activa");
    }
  });
});
