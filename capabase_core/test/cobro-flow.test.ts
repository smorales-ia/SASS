/**
 * RF-43 · adaptador de cobro Flow (`capabase_core/src/cobro/flow.ts`): plan, cliente, registro y suscripción, firma `s`,
 * notificación confirmada consultando, sincronización, batería de contrato y las rutas de la cuenta. Datos inventados
 * (RO-86). Nada de red: `fetch` es un simulador, el correo es un doble y la base es un MemoryStore.
 *
 * Formas de respuesta que simula (la referencia de Flow no trae todas; lo por confirmar, spec §6):
 *   plans/get                  200 `{ planId, amount }` · 400 `{ code, message }` si no existe
 *   customer/create            `{ customerId }`
 *   customer/register          `{ url, token }`
 *   subscription/create        `{ subscriptionId }`
 *   subscription/get           `{ subscriptionId, external_subscription_id, status, invoices: [importe] }`; 4 = cancelada
 *   importe (invoice)          `{ id, subscriptionId, amount, due_date, payment: PaymentStatus | null }`
 *   payment/getStatus          `{ flowOrder, commerceOrder, status, amount, paymentData: { date } }`
 *   invoice/getOverDue         `{ total, hasMore, data: [importe] }`
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { casosContrato, probarContrato, type ArnesContrato } from "../src/cobro/contrato.test-kit";
import { flowFromEnv } from "../src/cobro/flow";
import { SIN_SUSCRIPCION_PAGADA } from "../src/cobro/mercadopago";
import { MOTIVO_DEVUELTO } from "../src/cobro/morosidad";
import { cobroFromEnv, type EventoCobro, type NotificacionCobro, type ProveedorCobro } from "../src/cobro/proveedor";
import type { Org, Pack, Plan, Suscripcion } from "../src/types";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const API = "https://flow.prueba.test/api";
const APP = "https://app.prueba.test";
const APIKEY = "clave-api-prueba";
const SECRETO = "secreto-prueba";
const ENV: Record<string, string> = { FLOW_API_URL: API, FLOW_API_KEY: APIKEY, FLOW_SECRET_KEY: SECRETO, CAPABASE_APP_URL: APP, CAPABASE_COBRO: "flow" };
const PRODUCTO = "Producto Prueba";
const URL_REGISTRO = "https://flow.prueba.test/app/register";
const CANCELADA_EN_PROVEEDOR = "Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar. Podrás contratar un plan desde el 10 de enero de 2027.";
const GENERICO = "Algo no salió bien. Inténtalo de nuevo en unos segundos.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: PRODUCTO, jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const PERFIL = { razonSocial: "Cliente Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Falsa 123", comuna: "Santiago", correoFacturacion: "facturacion@prueba.test" };
const ORG = { id: "org_prueba", name: "Cliente Prueba", packId: "demo", settings: { language: "es", defaultFormat: "docx", defaultLevel: "equilibrado", notifyByEmail: false, retentionDays: 90 }, createdAt: "2026-12-01T12:00:00.000Z", perfilFacturacion: PERFIL } as unknown as Org;
const PLAN: Plan = { id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 150, miembros: 10 }, visible: true, orden: 1 };
const SUS = {
  id: "sus_org_prueba",
  orgId: "org_prueba",
  planId: "profesional",
  estado: "activa",
  proveedor: "flow",
  suscripcionExterna: "sus_flow_1",
  pruebaHasta: "2026-12-01T00:00:00.000Z",
  periodoInicio: "2026-12-10T15:00:00.000Z",
  periodoFin: "2027-01-10T15:00:00.000Z",
} as Suscripcion;

// ───────────── el simulador de Flow ─────────────
interface Peticion {
  metodo: string;
  url: string;
  /** El servicio: la ruta bajo la base, p. ej. `plans/get` */
  servicio: string;
  /** Los parámetros: de la query en un GET, del cuerpo en un POST */
  params: Record<string, string>;
  query: string;
  cuerpo: string;
  tipoCuerpo: string;
  init: RequestInit;
}
type Servicio = (params: Record<string, string>) => Response;

const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/json" } });
const noExiste = () => json({ code: 400, message: "no existe" }, 400);

const pago = (flowOrder: number, commerceOrder: string, status: number) => ({ flowOrder, commerceOrder, status, amount: 58310, currency: "CLP", paymentData: { date: "2027-01-10 12:00:00" } });
const importe = (id: string, subscriptionId: string, payment: Reg | null = null) => ({ id, subscriptionId, amount: 58310, due_date: "2027-01-12", payment });
const PAGOS: Record<string, Reg> = {
  tok_pago_1: pago(9001, "inv_1", 2),
  tok_pago_no: pago(9005, "inv_5", 3),
  tok_pago_dev: pago(9006, "inv_6", 4),
};
const suscripcionFlow = (cambios: Reg = {}) => ({ subscriptionId: "sus_flow_1", external_subscription_id: "org_prueba", status: 1, invoices: [] as Reg[], ...cambios });

/** Las respuestas por omisión: ningún plan existe todavía y no hay importes vencidos */
function porOmision(): Record<string, Servicio> {
  return {
    "plans/get": noExiste,
    "plans/create": (p) => json({ planId: p.planId, amount: Number(p.amount) }),
    "customer/create": () => json({ customerId: "cus_prueba_1" }),
    "customer/register": () => json({ url: URL_REGISTRO, token: "tok_reg_1" }),
    "customer/getRegisterStatus": () => json({ status: "1", customerId: "cus_prueba_1" }),
    "subscription/create": () => json({ subscriptionId: "sus_flow_1" }),
    "subscription/get": () => json(suscripcionFlow()),
    "subscription/changePlan": () => json({}),
    "subscription/cancel": () => json(suscripcionFlow()),
    "payment/getStatus": (p) => (PAGOS[p.token] ? json(PAGOS[p.token]) : noExiste()),
    "invoice/get": (p) => json(importe(p.invoiceId, "sus_flow_1")),
    "invoice/getOverDue": () => json({ total: 0, hasMore: 0, data: [] }),
  };
}

function simulador(cambios: Record<string, Servicio> = {}) {
  const rutas = { ...porOmision(), ...cambios };
  const peticiones: Peticion[] = [];
  const fn = async (entrada: unknown, init: RequestInit = {}): Promise<Response> => {
    const url = String(entrada);
    const u = new URL(url);
    const metodo = (init.method ?? "GET").toUpperCase();
    // `Request` calcula el `Content-Type` y el texto del cuerpo como los mandaría `fetch`
    const req = new Request(url, { method: metodo, headers: init.headers, body: init.body });
    const cuerpo = init.body == null ? "" : await req.text();
    const params = Object.fromEntries(metodo === "GET" ? u.searchParams : new URLSearchParams(cuerpo));
    const servicio = url.startsWith(`${API}/`) ? u.pathname.slice(new URL(API).pathname.length + 1) : url;
    peticiones.push({ metodo, url, servicio, params, query: u.search, cuerpo, tipoCuerpo: req.headers.get("content-type") ?? "", init });
    return rutas[servicio]?.(params) ?? json({}, 404);
  };
  return { fetch: fn as unknown as typeof fetch, peticiones };
}
/** Instala el simulador como `fetch` global */
function simular(cambios: Record<string, Servicio> = {}) {
  const s = simulador(cambios);
  vi.stubGlobal("fetch", s.fetch);
  return s;
}
const de = (l: Peticion[], servicio: string) => l.filter((p) => p.servicio === servicio);
const orden = (l: Peticion[]) => l.map((p) => `${p.metodo} ${p.servicio}`);

function adaptador(): ProveedorCobro {
  const a = flowFromEnv(ENV, { producto: PRODUCTO });
  if (!a) throw new Error("flowFromEnv devolvió null con las variables completas");
  return a;
}
const notificacion = (cuerpo: string): NotificacionCobro => ({ cabeceras: { "content-type": "application/x-www-form-urlencoded" }, query: {}, cuerpo });
async function errorDe(p: () => Promise<unknown>): Promise<any> {
  try {
    await p();
  } catch (e) {
    return e;
  }
  return undefined;
}

// ───────────── el motor y las llamadas HTTP ─────────────
const AHORA = "2026-12-15T12:00:00.000Z";
const IP = "203.0.113.7";
const CLAVE = "secreta123";
const ADMIN = "admin@prueba.test";
const LECTORA = "lector@prueba.test";
const dirs: string[] = [];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function motor(cobro: ProveedorCobro) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-flow-"));
  dirs.push(dir);
  const correo = { proveedor: "brevo", enviar: vi.fn(async (_m: unknown) => undefined) } as unknown as Correo;
  const store = new MemoryStore();
  for (const [i, [id, nombre, precioMensual, miembros]] of ([["inicial", "Inicial", "19000", 3], ["profesional", "Profesional", "49000", 10]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual, limites: { trabajosMes: 150, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro } as never);
  await app.whenReady();
  return { app, store };
}

async function llamar(h: Handlers, metodo: "GET" | "POST", ruta: string, init: { cookie?: string; body?: unknown } = {}): Promise<Response> {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

/** Una empresa con admin y lectora, y su suscripción con `cambios` sobre la de `proveedor: flow` en `activa` */
async function mundo(cambios: Reg = {}, cobro: ProveedorCobro = adaptador()) {
  const { app, store } = await motor(cobro);
  const h = createHandlers(app);
  const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Cliente Prueba", name: "Ana Prueba", email: ADMIN, password: CLAVE } });
  expect(res.status).toBe(201);
  const j = await res.json();
  const A = j.org.id as string;
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  await store.collection<Ent>("users").insert({ id: "u_lector", orgId: A, email: LECTORA, name: "Lola Lectora", role: "lector", passwordHash: await hashPassword(CLAVE), correoVerificado: true, createdAt: AHORA });
  const subs = store.paraEmpresa(A).collection<Ent>("suscripciones");
  await subs.update(`sus_${A}`, (s) => {
    Object.assign(s, { planId: "profesional", estado: "activa", proveedor: "flow", suscripcionExterna: "sus_flow_1", periodoInicio: SUS.periodoInicio, periodoFin: SUS.periodoFin, ...cambios });
  });
  await esperaReal(60); // los correos del registro no son de esta prueba
  const sub = async () => {
    const l = await subs.find();
    expect(l).toHaveLength(1);
    return structuredClone(l[0]);
  };
  const entrar = async (email: string) => {
    const r = await llamar(h, "POST", "auth/login", { body: { email, password: CLAVE } });
    expect(r.status).toBe(200);
    return (r.headers.get("set-cookie") ?? "").split(";")[0];
  };
  return { h, sub, entrar };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(AHORA));
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_IVA", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

// ───────────── C1 · la batería de contrato sobre el simulador ─────────────
function armarArnes(): ArnesContrato {
  const sim = simulador({
    "subscription/get": () => json(suscripcionFlow({ invoices: [importe("inv_2", "sus_flow_1", pago(9002, "inv_2", 2))] })),
  });
  const peticiones: ArnesContrato["peticiones"] = [];
  const simuladorAnotado = (async (entrada: unknown, init: RequestInit = {}) => {
    const res = await sim.fetch(entrada as string, init);
    const p = sim.peticiones[sim.peticiones.length - 1];
    peticiones.push({ metodo: p.metodo, url: p.url, ...(p.params.amount === undefined ? {} : { monto: p.params.amount }) });
    return res;
  }) as typeof fetch;
  const flow = adaptador();

  let listo: Promise<Awaited<ReturnType<typeof motor>>> | undefined;
  const base = () =>
    (listo ??= (async () => {
      const m = await motor(flow);
      await m.store.collection<Ent>("orgs").insert(ORG as never);
      await m.store.collection<Ent>("users").insert({ id: "usr_arnes", orgId: ORG.id, email: ADMIN, name: "Ana Prueba", role: "admin", passwordHash: "x", createdAt: ORG.createdAt });
      await m.store.paraEmpresa(ORG.id).collection<Ent>("suscripciones").insert(structuredClone(SUS) as never);
      return m;
    })());

  const pagado = { idExterno: "9001", monto: "58310", suscripcionExterna: "sus_flow_1" };
  return {
    adaptador: flow,
    org: ORG,
    plan: PLAN,
    suscripcion: SUS,
    fetch: simuladorAnotado,
    peticiones,
    notificaciones: {
      valida: notificacion("token=tok_pago_1"),
      // Flow no firma sus avisos: un cuerpo sin `token` es la «firma inválida» (S4)
      firmaInvalida: notificacion("otro=1"),
      rechazo: notificacion("token=tok_pago_no"),
      devolucion: notificacion("token=tok_pago_dev"),
    },
    intentoAbandonado: "sus_flow_abandonada",
    pagoInformado: pagado,
    pagoPerdido: { idExterno: "9002", monto: "58310", suscripcionExterna: "sus_flow_1" },
    esperadas: {
      cambiarPlan: { metodo: "POST", url: "/subscription/changePlan" },
      cancelar: { metodo: "POST", url: "/subscription/cancel" },
      // exento: `sinReanudar` (C15)
      reanudar: { metodo: "POST", url: "/subscription/reanudar" },
    },
    aplicar: async (eventos: EventoCobro[]) => void (await ((await base()).app as any).cobro.aplicar(flow.id, eventos)),
    contarCobros: async () => (await (await base()).store.paraEmpresa(ORG.id).collection("cobros").find()).length,
  };
}

probarContrato("RF-43 · Flow", armarArnes());

describe("RF-43 · adaptador Flow", () => {
  it("C1 · la batería de contrato trae sus seis casos y Flow declara que no reanuda", () => {
    const arnes = armarArnes();
    expect(arnes.adaptador.id).toBe("flow");
    expect(casosContrato(arnes)).toHaveLength(6);
    expect((arnes.adaptador as Reg).sinReanudar).toBe(true);
  });

  it("C2 · contratar crea plan, cliente, registro y suscripción", async () => {
    const s = simular();
    const r = await adaptador().iniciar(ORG, PLAN);
    expect(orden(s.peticiones)).toEqual(["GET plans/get", "POST plans/create", "POST customer/create", "POST customer/register", "POST subscription/create"]);
    const [get, crear, cliente, registro, sus] = s.peticiones.map((p) => p.params);
    expect(get).toMatchObject({ planId: "profesional" });
    expect(crear).toMatchObject({ planId: "profesional", name: `${PRODUCTO} · plan Profesional`, amount: "58310", currency: "CLP", interval: "3", urlCallback: `${APP}/api/cobro/flow/notificacion` });
    expect(cliente).toMatchObject({ name: "Cliente Prueba SpA", email: "facturacion@prueba.test", externalId: "org_prueba" });
    expect(registro).toMatchObject({ customerId: "cus_prueba_1", url_return: `${APP}/api/cobro/flow/vuelta` });
    expect(sus).toMatchObject({ planId: "profesional", customerId: "cus_prueba_1", external_subscription_id: "org_prueba", trial_period_days: "0" });
    expect(r).toEqual({ tipo: "redirigir", url: `${URL_REGISTRO}?token=tok_reg_1`, idExterno: "sus_flow_1" });
  });

  it("C3 · un cambio de precio usa `<planId>_v<n>`", async () => {
    // (a) el plan base tiene otro monto y la versión 2 no existe: se crea
    const a = simular({ "plans/get": (p) => (p.planId === "profesional" ? json({ planId: p.planId, amount: 50000 }) : noExiste()) });
    await adaptador().iniciar(ORG, PLAN);
    expect(de(a.peticiones, "plans/create")).toHaveLength(1);
    expect(de(a.peticiones, "plans/create")[0].params).toMatchObject({ planId: "profesional_v2", amount: "58310" });
    expect(de(a.peticiones, "subscription/create")).toHaveLength(1);
    expect(de(a.peticiones, "subscription/create")[0].params.planId).toBe("profesional_v2");

    // (b) la versión 2 ya tiene el monto (con decimales en cero): no se crea nada
    const b = simular({ "plans/get": (p) => json({ planId: p.planId, amount: p.planId === "profesional_v2" ? "58310.0" : 50000 }) });
    await adaptador().iniciar(ORG, PLAN);
    expect(de(b.peticiones, "plans/create")).toHaveLength(0);
    expect(de(b.peticiones, "subscription/create")).toHaveLength(1);
    expect(de(b.peticiones, "subscription/create")[0].params.planId).toBe("profesional_v2");
  });

  it("C4 · firma `s` y formato de cada llamada", async () => {
    const tope = vi.spyOn(AbortSignal, "timeout");
    const s = simular();
    const a = adaptador();
    await a.iniciar(ORG, PLAN);
    await a.cambiarPlan(SUS, PLAN);
    await a.cancelar(SUS);
    await a.anular!("sus_flow_viejo");
    await a.procesarVuelta!({ token: "tok_reg_1" });
    await a.procesarNotificacion(notificacion("token=tok_pago_1"));
    await a.sincronizar(SUS);

    const servicios = new Set(s.peticiones.map((p) => p.servicio));
    for (const x of ["plans/get", "plans/create", "customer/create", "customer/register", "subscription/create", "subscription/changePlan", "subscription/cancel", "customer/getRegisterStatus", "payment/getStatus", "invoice/get", "subscription/get", "invoice/getOverDue"])
      expect(servicios, x).toContain(x);
    for (const p of s.peticiones) {
      const nombre = `${p.metodo} ${p.servicio}`;
      expect(p.url.startsWith(`${API}/`), nombre).toBe(true);
      const { s: firma, ...resto } = p.params;
      expect(resto.apiKey, nombre).toBe(APIKEY);
      const texto = Object.keys(resto).sort().map((k) => `${k}${resto[k]}`).join("");
      expect(firma, nombre).toBe(createHmac("sha256", SECRETO).update(texto).digest("hex"));
      if (p.metodo === "GET") {
        expect(p.init.body ?? undefined, nombre).toBeUndefined();
      } else {
        expect(p.metodo, nombre).toBe("POST");
        expect(p.tipoCuerpo.startsWith("application/x-www-form-urlencoded"), nombre).toBe(true);
        expect(p.query, nombre).toBe("");
      }
      expect(p.init.signal, nombre).toBeInstanceOf(AbortSignal);
    }
    expect(tope).toHaveBeenCalledTimes(s.peticiones.length);
    for (const [ms] of tope.mock.calls) expect(ms).toBe(10_000);
  });

  it("C5 · notificación sin token válido: 401 sin consultar", async () => {
    const s = simular();
    const a = adaptador();
    for (const [nombre, cuerpo] of [["vacío", "token="], ["sin token", "otro=1"], ["sin cuerpo", ""], ["201 caracteres", `token=${"a".repeat(201)}`]]) {
      const e = await errorDe(() => a.procesarNotificacion(notificacion(cuerpo)));
      expect(e?.status, nombre).toBe(401);
      expect(s.peticiones, nombre).toHaveLength(0);
    }
    // gemelo de presencia: con 200 caracteres sí se consulta
    await errorDe(() => a.procesarNotificacion(notificacion(`token=${"a".repeat(200)}`)));
    expect(de(s.peticiones, "payment/getStatus")).toHaveLength(1);
  });

  it("C6 · pago pagado: se confirma consultando y se une a la empresa", async () => {
    const s = simular();
    const eventos = await adaptador().procesarNotificacion(notificacion("token=tok_pago_1"));
    expect(eventos).toEqual([{ tipo: "pago_confirmado", orgId: "org_prueba", idExterno: "9001", monto: "58310", moneda: "CLP", fecha: "2027-01-10", periodo: "2027-01", suscripcionExterna: "sus_flow_1" }]);
    expect(de(s.peticiones, "payment/getStatus").map((p) => p.params.token)).toEqual(["tok_pago_1"]);
    expect(de(s.peticiones, "invoice/get").map((p) => p.params.invoiceId)).toEqual(["inv_1"]);
    expect(de(s.peticiones, "subscription/get").map((p) => p.params.subscriptionId)).toEqual(["sus_flow_1"]);
  });

  it("C7 · rechazado, anulado y pendiente", async () => {
    const con = async (status: number) => {
      simular({ "payment/getStatus": () => json(pago(9001, "inv_1", status)) });
      return adaptador().procesarNotificacion(notificacion("token=tok_pago_1"));
    };
    const rechazado = await con(3);
    expect(rechazado).toHaveLength(1);
    expect(rechazado[0]).toMatchObject({ tipo: "pago_rechazado", orgId: "org_prueba", idExterno: "9001:rechazado", motivo: "Flow rechazó el cobro" });
    expect((rechazado[0] as Reg).devuelto).toBeUndefined();
    const anulado = await con(4);
    expect(anulado).toHaveLength(1);
    expect(anulado[0]).toMatchObject({ tipo: "pago_rechazado", orgId: "org_prueba", idExterno: "9001:devuelto", devuelto: true, motivo: MOTIVO_DEVUELTO, monto: "58310" });
    expect(await con(1)).toEqual([]);
  });

  it("C8 · la vuelta consulta el registro y nunca devuelve eventos", async () => {
    const s = simular();
    const a = adaptador();
    expect(await a.procesarVuelta!({})).toEqual([]);
    expect(s.peticiones).toHaveLength(0);
    expect(await a.procesarVuelta!({ token: "tok_reg_1" })).toEqual([]);
    expect(orden(s.peticiones)).toEqual(["GET customer/getRegisterStatus"]);
    expect(s.peticiones[0].params.token).toBe("tok_reg_1");
  });

  it("C9 · cambiar de plan desde el fin del período", async () => {
    const s = simular();
    const intentos = [{ suscripcionExterna: "sus_flow_abandonada", planId: "inicial", monto: "22610", proveedor: "flow", creado: AHORA }];
    await adaptador().cambiarPlan({ ...SUS, intentos } as Suscripcion, PLAN);
    const cambios = de(s.peticiones, "subscription/changePlan");
    expect(cambios).toHaveLength(1);
    expect(cambios[0].metodo).toBe("POST");
    expect(cambios[0].params).toMatchObject({ subscriptionId: "sus_flow_1", newPlanId: "profesional", startDateOfNewPlan: "2027-01-10" });
    expect(s.peticiones.filter((p) => p.url.includes("sus_flow_abandonada") || p.cuerpo.includes("sus_flow_abandonada"))).toEqual([]);
  });

  it("C10 · cancelar al final del período, anular y sin suscripción pagada", async () => {
    const s = simular();
    const a = adaptador();
    await a.cancelar(SUS);
    expect(orden(s.peticiones)).toEqual(["POST subscription/cancel"]);
    expect(s.peticiones[0].params).toMatchObject({ subscriptionId: "sus_flow_1", at_period_end: "1" });
    s.peticiones.length = 0;
    await a.anular!("sus_flow_viejo");
    expect(orden(s.peticiones)).toEqual(["POST subscription/cancel"]);
    expect(s.peticiones[0].params).toMatchObject({ subscriptionId: "sus_flow_viejo", at_period_end: "0" });
    s.peticiones.length = 0;

    expect(SIN_SUSCRIPCION_PAGADA).toBe("No encontramos una suscripción activa para cambiar. Vuelve a contratar un plan.");
    const sin = { ...SUS, suscripcionExterna: undefined } as Suscripcion;
    for (const [nombre, accion] of [["cancelar", () => a.cancelar(sin)], ["cambiarPlan", () => a.cambiarPlan(sin, PLAN)]] as const) {
      const e = await errorDe(accion);
      expect(e?.status, nombre).toBe(409);
      expect(e?.message, nombre).toBe(SIN_SUSCRIPCION_PAGADA);
    }
    expect(s.peticiones).toHaveLength(0);
  });

  it("C10 · anular es idempotente: un cancel rechazado vale solo si la suscripción ya está cancelada", async () => {
    // (a) Flow rechaza el cancel y la suscripción ya está cancelada (4): termina sin error
    const s = simular({ "subscription/cancel": noExiste, "subscription/get": () => json(suscripcionFlow({ status: 4 })) });
    await expect(adaptador().anular!("sus_flow_viejo")).resolves.toBeUndefined();
    expect(orden(s.peticiones)).toEqual(["POST subscription/cancel", "GET subscription/get"]);
    expect(s.peticiones[1].params.subscriptionId).toBe("sus_flow_viejo");

    // (b) sigue activa (1) o no se puede consultar (500): sube el error del cancel
    for (const [nombre, consulta] of [
      ["activa", () => json(suscripcionFlow({ status: 1 }))],
      ["consulta caída", () => new Response("detalle-interno", { status: 500 })],
    ] as const) {
      const f = simular({ "subscription/cancel": noExiste, "subscription/get": consulta });
      const e = await errorDe(() => adaptador().anular!("sus_flow_viejo"));
      expect(e?.message, nombre).toBe("Flow respondió 400");
      expect(orden(f.peticiones), nombre).toEqual(["POST subscription/cancel", "GET subscription/get"]);
    }
  });

  it("C11 · con Flow no se reanuda", async () => {
    const s = simular();
    const a = adaptador();
    expect((a as Reg).sinReanudar).toBe(true);
    const e = await errorDe(() => a.reanudar(SUS));
    expect(e?.status).toBe(409);
    expect(e?.message).toBe(CANCELADA_EN_PROVEEDOR);
    expect(s.peticiones).toHaveLength(0);
  });

  it("C12 · sincronizar recupera pagos, cancelación y vencidos", async () => {
    const s = simular({
      "subscription/get": () => json(suscripcionFlow({ status: 4, invoices: [importe("inv_2", "sus_flow_1", pago(9002, "inv_2", 2))] })),
      // el vencido propio viene en la segunda página: sin paginar no aparece
      "invoice/getOverDue": (p) =>
        p.start === "0" ? json({ total: 101, hasMore: 1, data: [importe("inv_otro", "sus_otra")] }) : json({ total: 101, hasMore: 0, data: [importe("inv_venc", "sus_flow_1")] }),
    });
    const eventos = await adaptador().sincronizar(SUS);
    expect(eventos).toHaveLength(3);
    const confirmados = eventos.filter((e) => e.tipo === "pago_confirmado");
    expect(confirmados).toHaveLength(1);
    expect(confirmados[0]).toMatchObject({ orgId: "org_prueba", idExterno: "9002", monto: "58310", suscripcionExterna: "sus_flow_1" });
    const canceladas = eventos.filter((e) => e.tipo === "suscripcion_cancelada");
    expect(canceladas).toHaveLength(1);
    expect(canceladas[0]).toMatchObject({ orgId: "org_prueba", suscripcionExterna: "sus_flow_1" });
    const rechazados = eventos.filter((e) => e.tipo === "pago_rechazado");
    expect(rechazados).toHaveLength(1);
    expect(rechazados[0]).toMatchObject({ orgId: "org_prueba", idExterno: "inv_venc:vencido", fecha: "2027-01-12" });
    expect(de(s.peticiones, "invoice/getOverDue").map((p) => [p.params.start, p.params.limit])).toEqual([["0", "100"], ["100", "100"]]);
  });

  it("#91 · C15 · el rechazo, la devolución y el vencido dicen su suscripción", async () => {
    simular({ "invoice/getOverDue": () => json({ total: 1, hasMore: 0, data: [importe("inv_venc", "sus_flow_1")] }) });
    const a = adaptador();
    const rechazado = await a.procesarNotificacion(notificacion("token=tok_pago_no"));
    const devuelto = await a.procesarNotificacion(notificacion("token=tok_pago_dev"));
    const vencido = (await a.sincronizar(SUS)).filter((e) => e.tipo === "pago_rechazado");

    const todos = [...rechazado, ...devuelto, ...vencido] as Reg[];
    expect(todos.map((e) => [e.idExterno, e.suscripcionExterna])).toEqual([
      ["9005:rechazado", "sus_flow_1"],
      ["9006:devuelto", "sus_flow_1"],
      ["inv_venc:vencido", "sus_flow_1"],
    ]);
  });

  it("C13 · apagado sin sus variables", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(cobroFromEnv(ENV, { producto: PRODUCTO }).id).toBe("flow");
    expect(aviso).not.toHaveBeenCalled();
    for (const falta of ["FLOW_SECRET_KEY", "FLOW_API_KEY", "FLOW_API_URL", "CAPABASE_APP_URL"]) {
      aviso.mockClear();
      expect(cobroFromEnv({ ...ENV, [falta]: "" }, { producto: PRODUCTO }).id, falta).toBe("manual");
      expect(aviso, falta).toHaveBeenCalledTimes(1);
      const texto = aviso.mock.calls[0].join(" ");
      for (const parte of ["CAPABASE_COBRO", "manual", falta]) expect(texto, falta).toContain(parte);
      for (const valor of [APIKEY, SECRETO, API]) expect(texto, falta).not.toContain(valor);
    }
  });

  it("C14 · errores con solo el status y claves fuera del objeto", async () => {
    const s = simular({ "subscription/cancel": () => new Response("detalle-interno", { status: 500 }) });
    const a = adaptador();
    const e = await errorDe(() => a.cancelar(SUS));
    expect(de(s.peticiones, "subscription/cancel")).toHaveLength(1);
    expect(e).toBeInstanceOf(Error);
    expect(e.message).toBe("Flow respondió 500");
    const serializado = JSON.stringify(a);
    expect(serializado).toContain("flow");
    for (const valor of [APIKEY, SECRETO]) expect(serializado).not.toContain(valor);
  });

  it("C16 · reanudar con Flow responde 409 sin tocar nada", async () => {
    const s = simular();
    const a = adaptador();
    const w = await mundo({ cancelarAlFinal: true }, a);
    const reanudar = vi.spyOn(a, "reanudar");
    const antes = await w.sub();
    const res = await llamar(w.h, "POST", "account/resume", { cookie: await w.entrar(ADMIN) });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: CANCELADA_EN_PROVEEDOR });
    expect(reanudar).not.toHaveBeenCalled(); // el núcleo responde sin llamar al proveedor (S9)
    expect(s.peticiones).toHaveLength(0);
    expect(await w.sub()).toEqual(antes);
    expect((await w.sub()).cancelarAlFinal).toBe(true);

    // sin cancelación pendiente, la regla vigente se mira antes
    const w2 = await mundo({}, a);
    const res2 = await llamar(w2.h, "POST", "account/resume", { cookie: await w2.entrar(ADMIN) });
    expect(res2.status).toBe(409);
    expect(await res2.json()).toEqual({ error: "Tu plan no tiene una cancelación pendiente" });
    expect(s.peticiones).toHaveLength(0);
  });

  it("C16 · cambiar de plan con Flow y cancelación pendiente responde 409 sin tocar nada", async () => {
    const s = simular();
    const a = adaptador();
    const cambiar = vi.spyOn(a, "cambiarPlan");
    const pedirCambio = async (w: Awaited<ReturnType<typeof mundo>>) => llamar(w.h, "POST", "account/change-plan", { cookie: await w.entrar(ADMIN), body: { planId: "inicial" } });

    const w = await mundo({ cancelarAlFinal: true }, a);
    const antes = await w.sub();
    const res = await pedirCambio(w);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: CANCELADA_EN_PROVEEDOR });
    expect(cambiar).not.toHaveBeenCalled();
    expect(s.peticiones).toHaveLength(0);
    expect(await w.sub()).toEqual(antes);

    // gemelo de presencia: sin cancelación pendiente el mismo pedido sí llega a Flow y anota el plan próximo
    const w2 = await mundo({}, a);
    expect((await pedirCambio(w2)).status).toBe(200);
    expect(cambiar).toHaveBeenCalledTimes(1);
    expect(de(s.peticiones, "subscription/changePlan")).toHaveLength(1);
    expect((await w2.sub()).planProximo).toBe("inicial");

    // una pasarela que sí reanuda conserva el texto vigente, que pide reanudar
    const reanudable: ProveedorCobro = {
      id: "flow",
      iniciar: async () => ({ tipo: "instrucciones", texto: "x" }),
      cambiarPlan: vi.fn(async () => undefined),
      cancelar: async () => undefined,
      reanudar: async () => undefined,
      procesarNotificacion: async () => [],
      sincronizar: async () => [],
    };
    const w3 = await mundo({ cancelarAlFinal: true }, reanudable);
    const res3 = await pedirCambio(w3);
    expect(res3.status).toBe(409);
    expect(await res3.json()).toEqual({ error: "Tu plan tiene una cancelación pendiente. Reanúdalo para cambiar de plan." });
    expect(reanudable.cambiarPlan).not.toHaveBeenCalled();
  });

  it("C17 · cancelar con Flow y su error", async () => {
    // (a) el proveedor responde bien
    const s = simular();
    const w = await mundo();
    const res = await llamar(w.h, "POST", "account/cancel", { cookie: await w.entrar(ADMIN) });
    expect(res.status).toBe(200);
    expect(de(s.peticiones, "subscription/cancel")).toHaveLength(1);
    expect(de(s.peticiones, "subscription/cancel")[0].params).toMatchObject({ subscriptionId: "sus_flow_1", at_period_end: "1" });
    expect((await w.sub()).cancelarAlFinal).toBe(true);

    // (b) el proveedor falla: 500 genérico y sin marca
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const f = simular({ "subscription/cancel": () => new Response("detalle-interno", { status: 500 }) });
    const w2 = await mundo();
    const res2 = await llamar(w2.h, "POST", "account/cancel", { cookie: await w2.entrar(ADMIN) });
    expect(res2.status).toBe(500);
    expect(await res2.json()).toEqual({ error: GENERICO });
    expect(de(f.peticiones, "subscription/cancel")).toHaveLength(1);
    expect((await w2.sub()).cancelarAlFinal).toBeFalsy();
  });

  it("C18 · la cuenta dice cuándo no se puede reanudar", async () => {
    simular();
    const ver = async (w: Awaited<ReturnType<typeof mundo>>) => {
      const res = await llamar(w.h, "GET", "account", { cookie: await w.entrar(LECTORA) });
      expect(res.status).toBe(200);
      const cuerpo = (await res.json()) as Reg;
      expect(cuerpo.estado).toBe("activa");
      return cuerpo;
    };
    expect((await ver(await mundo())).sinReanudar).toBe(true);
    expect(Object.keys(await ver(await mundo({ proveedor: "manual" })))).not.toContain("sinReanudar");
    const sinDeclarar: ProveedorCobro = {
      id: "flow",
      iniciar: async () => ({ tipo: "instrucciones", texto: "x" }),
      cambiarPlan: async () => undefined,
      cancelar: async () => undefined,
      reanudar: async () => undefined,
      procesarNotificacion: async () => [],
      sincronizar: async () => [],
    };
    expect(Object.keys(await ver(await mundo({}, sinDeclarar)))).not.toContain("sinReanudar");
  });
});
