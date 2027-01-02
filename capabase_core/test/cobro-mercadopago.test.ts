/**
 * RF-21 · adaptador de cobro Mercado Pago (`capabase_core/src/cobro/mercadopago.ts`): suscripción con pago pendiente,
 * firma de la notificación, consulta al proveedor y batería de contrato. Datos inventados (RO-86). Nada de red: `fetch`
 * es un doble (`vi.stubGlobal`), el correo es un doble y la base es un MemoryStore. C13 y la parte de C26 que cuenta
 * texto leen el archivo fuente; sus comandos están en 02-pruebas.md.
 *
 * Forma de `POR_CONFIRMAR_MP` que fija esta prueba (la Spec solo dice qué trae; el adaptador la lee y nada más):
 *   campoEnlacePago          "init_point"
 *   registroNotificacion     texto: cómo se registra la URL de notificación
 *   parametroVuelta          nombre del parámetro de la vuelta con el id de la suscripción
 *   consultaCobro            ruta con `{id}`: GET del cobro autorizado
 *   busquedaCobros           ruta con `{id}` (id de la suscripción): GET de la búsqueda de cobros autorizados
 *   campoCobro               { estadoCuota, pago, estadoPago, importe, fechas, suscripcion } (campos de la cuota; el id es `id`)
 *   estadoCobro              { pagado, rechazado, enProceso } (estados de `payment.status`)
 *   estadoCuotaEnReintento   estado de la cuota mientras Mercado Pago reintenta un rechazo
 *   estadoSuscripcionCancelada
 *   unidadTs                 texto: unidad de `ts` de la firma
 * Formas de respuesta que simula: la cuota con la forma real de `/authorized_payments` (referencia de la API y prueba
 * real en `dev` del 8-dic-2026): `status` de la cuota (`scheduled`, `processed`, `recycling`) y el resultado en
 * `payment { id, status, status_detail }`; búsquedas = `{ results: [...], paging }`; suscripción =
 * `{ id, status, external_reference }`; importe = número JSON (o texto, como en el ejemplo de la referencia).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { inspect } from "node:util";
import os from "node:os";
import path from "node:path";
import { promises as fs, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { HttpError } from "../src/util/misc";
import type { Org, Pack, Plan, Suscripcion } from "../src/types";
import { cobroFromEnv, type EventoCobro, type NotificacionCobro, type ProveedorCobro } from "../src/cobro/proveedor";
import { casosContrato, probarContrato } from "../src/cobro/contrato.test-kit";
import { cobroManual } from "../src/cobro/manual";
import { entrarComoOperador } from "./ayudantes/operador";

type Env = Record<string, string | undefined>;
type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

interface Tabla {
  campoEnlacePago: string;
  registroNotificacion: string;
  parametroVuelta: string;
  consultaCobro: string;
  busquedaCobros: string;
  campoCobro: { estadoCuota: string; pago: string; estadoPago: string; importe: string; fechas: readonly string[]; suscripcion: string };
  estadoCobro: { pagado: string; rechazado: string; enProceso: string };
  estadoCuotaEnReintento: string;
  estadoSuscripcionCancelada: string;
  unidadTs: string;
}
interface ModuloMP {
  mercadoPagoFromEnv: (env: Env, o: { producto: string }) => ProveedorCobro | null;
  POR_CONFIRMAR_MP: Tabla;
}

// El módulo lo crea esta tarea: se importa al usarlo, así cada caso mide su comportamiento y no solo la existencia del archivo.
const RUTA_MP = fileURLToPath(new URL("../src/cobro/mercadopago", import.meta.url));
const cargar = async () => (await import(/* @vite-ignore */ RUTA_MP)) as ModuloMP;
const tabla = async () => (await cargar()).POR_CONFIRMAR_MP;
const cobroDeEnv = cobroFromEnv as (env: Env, o?: { producto: string }) => ProveedorCobro;

const T = Date.parse("2026-12-05T15:00:00.000Z");
const IP = "203.0.113.7";
const BASE = "https://mp.ejemplo.test";
const TOKEN = "token-falso-de-prueba";
const SECRETO = "secreto-falso-de-prueba";
const LINK = "https://mp.ejemplo.test/pagar/pre-1";
const FECHA_PAGO = "2026-12-05T15:00:00Z";
const GENERICO = "Algo no salió bien. Inténtalo de nuevo en unos segundos.";
const YA_CONTRATADO = "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.";
const ENV: Env = { MP_ACCESS_TOKEN: TOKEN, MP_WEBHOOK_SECRET: SECRETO, MP_API_URL: BASE, CAPABASE_APP_URL: "https://app.ejemplo.test", CAPABASE_COBRO: "mercadopago" };
const PRODUCTO = "Producto Prueba";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: PRODUCTO, jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Falsa 123", comuna: "Providencia", correoFacturacion: "facturas@ejemplo.test" };
const ORG = { id: "org_prueba", name: "Empresa Prueba", packId: "demo", settings: { language: "es", defaultFormat: "docx", defaultLevel: "equilibrado", notifyByEmail: false, retentionDays: 90 }, createdAt: "2026-12-01T12:00:00.000Z", perfilFacturacion: PERFIL } as unknown as Org;
const plan = (id: string, nombre: string, precio: string): Plan => ({ id, nombre, descripcion: "", precioMensual: precio, limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1 });
const PROFESIONAL = plan("profesional", "Profesional", "29900");
const SUS: Suscripcion = { id: "sus_org_prueba", orgId: "org_prueba", planId: "inicial", estado: "activa", pruebaHasta: "2026-12-30T00:00:00.000Z", periodoInicio: "2026-12-01T12:00:00.000Z", periodoFin: "2026-12-30T00:00:00.000Z" };

// ───────────── el doble de `fetch` ─────────────
interface Llamada {
  metodo: string;
  url: string;
  init: RequestInit;
  cuerpo?: any;
}
type Ruta = () => Response | Promise<Response>;
const ok = (cuerpo: unknown, status = 200): Ruta => () => new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
const U = (p: string) => `${BASE}${p}`;

/** Instala el doble: una respuesta por «MÉTODO url»; lo que no está responde 404 (o `porDefecto`). Anota cada llamada. */
function simular(rutas: Record<string, Ruta>, porDefecto?: Ruta) {
  const llamadas: Llamada[] = [];
  const fn = vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
    const url = String(entrada);
    const metodo = (init.method ?? "GET").toUpperCase();
    llamadas.push({ metodo, url, init, cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
    const r = rutas[`${metodo} ${url}`] ?? porDefecto;
    return r ? r() : new Response("{}", { status: 404 });
  });
  vi.stubGlobal("fetch", fn);
  return { fn, llamadas, rutas };
}

const urlCobro = (t: Tabla, id: string) => U(t.consultaCobro.replace("{id}", id));
const urlBusquedaCobros = (t: Tabla, id: string) => U(t.busquedaCobros.replace("{id}", id));
const urlBusquedaSus = (orgId: string) => U(`/preapproval/search?external_reference=${orgId}`);
const PRE = (orgId: string, status = "authorized") => ({ id: "pre-1", status, external_reference: orgId });
type EstadoPago = "pagado" | "rechazado" | "enProceso";
/** La cuota de cada resultado del pago, como la deja Mercado Pago: un rechazo sin más reintentos queda `processed` */
const CUOTA_DE: Record<EstadoPago, string> = { pagado: "processed", rechazado: "processed", enProceso: "scheduled" };
const PAGO_DE: Record<EstadoPago, { status: string; status_detail: string }> = {
  pagado: { status: "approved", status_detail: "accredited" },
  rechazado: { status: "rejected", status_detail: "cc_rejected_insufficient_amount" },
  enProceso: { status: "pending", status_detail: "pending_contingency" },
};
/** Una cuota de `/authorized_payments` con la forma real (los nombres literales de la API, no los de la tabla) */
const cuotaMP = (o: { id: string; estado?: EstadoPago; cuota?: string; monto?: number | string; fecha?: string; debito?: string | null; pago?: unknown }) => ({
  id: o.id,
  type: "scheduled",
  date_created: o.fecha ?? FECHA_PAGO,
  last_modified: o.fecha ?? FECHA_PAGO,
  preapproval_id: "pre-1",
  reason: `${PRODUCTO} · plan Profesional`,
  external_reference: "org_prueba",
  currency_id: "CLP",
  transaction_amount: o.monto ?? 29900,
  ...(o.debito === null ? {} : { debit_date: o.debito ?? o.fecha ?? FECHA_PAGO }),
  retry_attempt: 0,
  status: o.cuota ?? CUOTA_DE[o.estado ?? "pagado"],
  summarized: "pending",
  payment: o.pago !== undefined ? o.pago : { id: 19951521071, ...PAGO_DE[o.estado ?? "pagado"] },
});
const cobroMP = (_t: Tabla, id: string, estado: EstadoPago, monto = 29900, fecha = FECHA_PAGO) => cuotaMP({ id, estado, monto, fecha });
/** «Cobro MP X pagado (rechazado, en proceso) por M el F»: la consulta del cobro y la de su suscripción */
function rutasCobro(t: Tabla, orgId: string, id: string, estado: EstadoPago, monto = 29900, fecha = FECHA_PAGO): Record<string, Ruta> {
  return { [`GET ${urlCobro(t, id)}`]: ok(cobroMP(t, id, estado, monto, fecha)), [`GET ${U("/preapproval/pre-1")}`]: ok(PRE(orgId)) };
}

// ───────────── firma ─────────────
const tsActual = () => Math.floor(T / 1000);
function firmar(dataId: string, o: { ts?: number; secreto?: string; textoId?: string; req?: string } = {}): Record<string, string> {
  const ts = o.ts ?? tsActual();
  const req = o.req ?? "req-1";
  const texto = `id:${o.textoId ?? dataId.toLowerCase()};request-id:${req};ts:${ts};`;
  const v1 = createHmac("sha256", o.secreto ?? SECRETO).update(texto).digest("hex");
  return { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": req };
}
const TIPO_PAGO = "subscription_authorized_payment";
const notif = (dataId: string, tipo = TIPO_PAGO, cabeceras: Record<string, string> = firmar(dataId)): NotificacionCobro => ({ cabeceras, query: { "data.id": dataId, type: tipo }, cuerpo: "{}" });
const sinFirmaValida = (c: Record<string, string>) => ({ ...c, "x-signature": c["x-signature"].replace(/.$/, (u) => (u === "0" ? "1" : "0")) });

async function adaptador(env: Env = ENV): Promise<ProveedorCobro> {
  const a = (await cargar()).mercadoPagoFromEnv(env, { producto: PRODUCTO });
  if (!a) throw new Error("mercadoPagoFromEnv devolvió null con las variables completas");
  return a;
}
async function errorDe(p: Promise<unknown>): Promise<any> {
  try {
    await p;
  } catch (e) {
    return e;
  }
  return undefined;
}

// ───────────── el motor y las llamadas HTTP ─────────────
const dirs: string[] = [];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; raw?: string; cabeceras?: Record<string, string> } = {}) {
  const [camino, consulta] = ruta.split("?");
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.cabeceras ?? {}),
    },
    body: init.raw !== undefined ? init.raw : init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
}

interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  enviar: ReturnType<typeof vi.fn>;
  A: { oid: string; uid: string; cookie: string };
  B: { oid: string; uid: string };
}
/** «Motor MP» con «Empresa lista»; `env` pisa valores comunes (`undefined` los quita) */
async function mundo(o: { estado?: Suscripcion["estado"]; suspendidaPor?: string; env?: Env } = {}): Promise<Mundo> {
  for (const [k, v] of Object.entries({ ...ENV, ...(o.env ?? {}) })) vi.stubEnv(k, v ?? "");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-mp-"));
  dirs.push(dir);
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void ((x.precioMensual = "19900"), (x.nombre = "Inicial")));
  await planes.update("profesional", (x) => void ((x.precioMensual = "29900"), (x.nombre = "Profesional")));
  await planes.update("empresa", (x) => void ((x.precioMensual = ""), (x.nombre = "Empresa")));
  const h = createHandlers(app);
  const reg = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { oid: j.org.id as string, uid: j.user.id as string, cookie: cookieDe(res) };
  };
  const A = await reg("Empresa Prueba", "Ana Prueba", "admin@prueba.test");
  const B = await reg("Otra Empresa", "Beto Prueba", "admin@otra.test");
  await store.collection<Ent>("orgs").update(A.oid, (x) => void (x.perfilFacturacion = { ...PERFIL }));
  await store.collection<Ent>("users").insert({ id: "u_editor", orgId: A.oid, email: "editor@prueba.test", name: "Edu Editor", role: "editor", passwordHash: await hashPassword("secreta123"), correoVerificado: true, createdAt: new Date(T).toISOString() });
  await store.paraEmpresa(A.oid).collection<Ent>("suscripciones").update(`sus_${A.oid}`, (s) => {
    s.planId = "inicial";
    s.estado = o.estado ?? "prueba";
    if (o.suspendidaPor) s.suspendidaPor = o.suspendidaPor;
  });
  await esperaReal(60); // los correos del registro no son de esta prueba
  enviar.mockClear();
  return { app, h, store, enviar, A, B };
}
const subDe = async (w: Mundo, oid = w.A.oid) => (await w.store.paraEmpresa(oid).collection<Ent>("suscripciones").find())[0];
const cobrosDe = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("cobros").find();
const eventosCobro = (w: Mundo) => w.store.collection<Ent>("eventos_cobro").find();
const subscribe = (w: Mundo, planId: string, cookie = w.A.cookie) => llamar(w.h, "POST", "account/subscribe", { cookie, body: { planId } });
const notificar = (w: Mundo, dataId: string, o: { cabeceras?: Record<string, string>; raw?: string } = {}) =>
  llamar(w.h, "POST", `cobro/mercadopago/notificacion?data.id=${dataId}&type=${TIPO_PAGO}`, { cabeceras: o.cabeceras ?? firmar(dataId), raw: o.raw ?? "{}" });
const silenciar = () => ({
  error: vi.spyOn(console, "error").mockImplementation(() => undefined),
  warn: vi.spyOn(console, "warn").mockImplementation(() => undefined),
  info: vi.spyOn(console, "info").mockImplementation(() => undefined),
  log: vi.spyOn(console, "log").mockImplementation(() => undefined),
});

// ───────────── #63 · intentos de cobro y respuestas de Mercado Pago ─────────────
const PRECIOS: Record<string, string> = { inicial: "19900", profesional: "29900" };
const intento = (x: string, planId: string, extra: Reg = {}) => ({ suscripcionExterna: x, planId, monto: PRECIOS[planId], proveedor: "mercadopago", creado: "2026-12-01T12:00:00.000Z", ...extra });
const fijarSub = (w: Mundo, cambios: Reg) => w.store.paraEmpresa(w.A.oid).collection<Ent>("suscripciones").update(`sus_${w.A.oid}`, (s) => void Object.assign(s, structuredClone(cambios)));
const urlPre = (x: string) => U(`/preapproval/${x}`);
const preEn = (x: string, status: "pending" | "authorized" | "cancelled", orgId: string): Record<string, Ruta> => ({ [`GET ${urlPre(x)}`]: ok({ id: x, status, external_reference: orgId }) });
const putOk = (x: string): Record<string, Ruta> => ({ [`PUT ${urlPre(x)}`]: ok({}) });
const postNuevo = (y: string): Record<string, Ruta> => ({ [`POST ${U("/preapproval")}`]: ok({ id: y, init_point: `${BASE}/pagar/${y}` }, 201) });
const hechas = (l: Llamada[]) => l.map((x) => `${x.metodo} ${x.url}`);
const POST_PRE = `POST ${U("/preapproval")}`;
const CAIDO = "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.";
type Anulador = ProveedorCobro & { anular: (id: string) => Promise<void> };
const anulador = async () => (await adaptador()) as Anulador;
const IMPAGO = { estado: "suspendida", suspendidaPor: "impago", proveedor: "mercadopago", suscripcionExterna: "pre-P" };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-21 · adaptador de cobro Mercado Pago", () => {
  it("C1 · contratar crea la suscripción con pago pendiente", async () => {
    const sim = simular({ [`POST ${U("/preapproval")}`]: ok({ id: "pre-1", init_point: LINK }, 201) });
    const a = await adaptador();
    expect(a.id).toBe("mercadopago");
    const r = await a.iniciar(ORG, PROFESIONAL);
    expect(sim.fn).toHaveBeenCalledTimes(1);
    const l = sim.llamadas[0];
    expect(l.metodo).toBe("POST");
    expect(l.url).toBe(U("/preapproval"));
    const cab = new Headers(l.init.headers as HeadersInit);
    expect(cab.get("authorization")).toBe(`Bearer ${TOKEN}`);
    expect(cab.get("content-type")).toBe("application/json");
    expect(Object.keys(l.cuerpo).sort()).toEqual(["auto_recurring", "back_url", "external_reference", "payer_email", "reason", "status"]);
    expect(l.cuerpo).toEqual({
      reason: "Producto Prueba · plan Profesional",
      external_reference: "org_prueba",
      payer_email: "facturas@ejemplo.test",
      auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: 35581, currency_id: "CLP" }, // RF-57: 29900 + IVA
      back_url: "https://app.ejemplo.test/api/cobro/mercadopago/vuelta",
      status: "pending",
    });
    expect(r).toEqual({ tipo: "redirigir", url: LINK, idExterno: "pre-1" });
  });

  it("C2 · subscribe con Mercado Pago redirige al enlace de pago", async () => {
    const sim = simular({ [`POST ${U("/preapproval")}`]: ok({ id: "pre-1", init_point: LINK }, 201) });
    const w = await mundo();
    sim.llamadas.length = 0;
    const res = await subscribe(w, "profesional");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ tipo: "redirigir", url: LINK });
    expect(sim.llamadas).toHaveLength(1);
    expect(sim.llamadas[0].metodo).toBe("POST");
    expect(sim.llamadas[0].url).toBe(U("/preapproval"));
    expect(sim.llamadas[0].cuerpo.reason).toBe("Producto Prueba · plan Profesional");
    expect(await subDe(w)).toMatchObject({ planProximo: "profesional", planId: "inicial", estado: "prueba" });
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
  });

  it("C3 · sin sus variables queda el cobro manual", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const casos: Env[] = [{ ...ENV, MP_WEBHOOK_SECRET: undefined }, { ...ENV, MP_ACCESS_TOKEN: undefined }, { ...ENV, CAPABASE_APP_URL: undefined }];
    for (const env of casos) {
      const sim = simular({});
      expect((await cargar()).mercadoPagoFromEnv(env, { producto: PRODUCTO })).toBeNull();
      const antes = warn.mock.calls.length;
      const p = cobroDeEnv(env, { producto: PRODUCTO });
      expect(p.id).toBe("manual");
      expect(warn.mock.calls.length - antes).toBe(1);
      const texto = String(warn.mock.calls[warn.mock.calls.length - 1][0]);
      expect(texto).toContain("CAPABASE_COBRO");
      expect(texto).toContain("manual");
      expect(texto).not.toContain(TOKEN);
      expect(texto).not.toContain(SECRETO);
      const w = await mundo({ env });
      const res = await subscribe(w, "profesional");
      expect(res.status).toBe(200);
      expect((await res.json()).tipo).toBe("instrucciones");
      expect(sim.fn).not.toHaveBeenCalled();
      vi.unstubAllEnvs();
    }
  });

  it("C4 · MP_API_URL por omisión y APP_URL sin barra final", async () => {
    const defecto = "https://api.mercadopago.com";
    const sim = simular({ [`POST ${defecto}/preapproval`]: ok({ id: "pre-1", init_point: LINK }, 201), [`POST ${U("/preapproval")}`]: ok({ id: "pre-1", init_point: LINK }, 201) });
    const sinUrl = await adaptador({ ...ENV, MP_API_URL: undefined });
    await sinUrl.iniciar(ORG, PROFESIONAL);
    const vacia = await adaptador({ ...ENV, MP_API_URL: "" });
    await vacia.iniciar(ORG, PROFESIONAL);
    expect(sim.llamadas.map((l) => l.url)).toEqual([`${defecto}/preapproval`, `${defecto}/preapproval`]);
    const conBarra = await adaptador({ ...ENV, CAPABASE_APP_URL: "https://app.ejemplo.test/" });
    await conBarra.iniciar(ORG, PROFESIONAL);
    expect(sim.llamadas[2].cuerpo.back_url).toBe("https://app.ejemplo.test/api/cobro/mercadopago/vuelta");
  });

  it("C5 · un plan sin precio no va a Mercado Pago", async () => {
    const sim = simular({});
    const w = await mundo();
    const res = await subscribe(w, "empresa");
    expect(res.status).toBe(200);
    expect((await res.json()).tipo).toBe("instrucciones");
    expect(sim.fn).not.toHaveBeenCalled();
  });

  it("C6 · una cuenta con plan contratado no contrata otra vez", async () => {
    const sim = simular({});
    const casos: Array<[string, Mundo]> = [
      ["activa", await mundo({ estado: "activa" })],
      ["pago_pendiente", await mundo({ estado: "pago_pendiente" })],
    ];
    const manual = await mundo({ estado: "activa", env: { CAPABASE_COBRO: "" } });
    await entrarComoOperador(manual.app, manual.h, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP });
    await esperaReal(60);
    manual.enviar.mockClear();
    casos.push(["manual con operador", manual]);
    for (const [nombre, w] of casos) {
      const antes = structuredClone(await subDe(w));
      const res = await subscribe(w, "profesional");
      expect(res.status, nombre).toBe(409);
      expect(await res.json(), nombre).toEqual({ error: YA_CONTRATADO });
      expect(sim.fn, nombre).not.toHaveBeenCalled();
      await esperaReal(60);
      expect(w.enviar, nombre).not.toHaveBeenCalled();
      expect(await subDe(w), nombre).toEqual(antes);
    }
  });

  it("C7 · el 409 va después de rol, plan y datos de facturación", async () => {
    const sim = simular({});
    const w = await mundo({ estado: "activa" });
    const login = await llamar(w.h, "POST", "auth/login", { body: { email: "editor@prueba.test", password: "secreta123" } });
    expect(login.status).toBe(200);
    const editor = await subscribe(w, "profesional", cookieDe(login));
    expect(editor.status).toBe(403);
    expect(await editor.json()).toEqual({ error: "Tu rol no permite esta acción" });
    const sinPlan = await subscribe(w, "no_existe");
    expect(sinPlan.status).toBe(400);
    expect(await sinPlan.json()).toEqual({ error: "El plan no existe" });
    await w.store.collection<Ent>("orgs").update(w.A.oid, (x) => void (x.perfilFacturacion = { ...PERFIL, rut: "" }));
    const sinDatos = await subscribe(w, "profesional");
    expect(sinDatos.status).toBe(400);
    expect(await sinDatos.json()).toEqual({ error: "Completa los datos de facturación de tu empresa" });
    expect(sim.fn).not.toHaveBeenCalled();
    // gemelo de presencia: con los datos completos, el mismo pedido sí llega al 409
    await w.store.collection<Ent>("orgs").update(w.A.oid, (x) => void (x.perfilFacturacion = { ...PERFIL }));
    expect((await subscribe(w, "profesional")).status).toBe(409);
  });

  it("C8 · desde suspendida se vuelve a contratar", async () => {
    simular({ [`POST ${U("/preapproval")}`]: ok({ id: "pre-1", init_point: LINK }, 201) });
    const w = await mundo({ estado: "suspendida", suspendidaPor: "impago" });
    const res = await subscribe(w, "profesional");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ tipo: "redirigir", url: LINK });
  });

  it("C9 · la vuelta consulta y nunca activa sola", async () => {
    const t = await tabla();
    const w = await mundo();
    const sim = simular({ [`GET ${U("/preapproval/pre-1")}`]: ok(PRE(w.A.oid)) });
    const destino = "https://app.ejemplo.test/configuracion/plan?pago=confirmando";
    const con = await llamar(w.h, "GET", `cobro/mercadopago/vuelta?${t.parametroVuelta}=pre-1`);
    const sin = await llamar(w.h, "GET", "cobro/mercadopago/vuelta");
    for (const res of [con, sin]) {
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(destino);
    }
    expect(sim.llamadas.map((l) => `${l.metodo} ${l.url}`)).toEqual([`GET ${U("/preapproval/pre-1")}`]);
    expect((await subDe(w)).estado).toBe("prueba");
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
    expect(await eventosCobro(w)).toEqual([]);
  });

  it("C10 · firma inválida: 401 sin efectos", async () => {
    const sim = simular({});
    const w = await mundo();
    const res = await notificar(w, "PAGO-ABC", { cabeceras: sinFirmaValida(firmar("PAGO-ABC")) });
    expect(res.status).toBe(401);
    expect(sim.fn).not.toHaveBeenCalled();
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
    expect(await eventosCobro(w)).toEqual([]);
  });

  it("C11 · ts viejo o datos de firma ausentes: 401", async () => {
    const t = await tabla();
    const sim = simular(rutasCobro(t, "org_prueba", "pago-abc", "enProceso"));
    const a = await adaptador();
    const { "x-signature": firma, "x-request-id": req } = firmar("pago-abc");
    const sinQuery: NotificacionCobro = { cabeceras: firmar("pago-abc"), query: { type: TIPO_PAGO }, cuerpo: "{}" };
    const rechazadas: Array<[string, NotificacionCobro]> = [
      ["ts de hace 11 minutos", notif("pago-abc", TIPO_PAGO, firmar("pago-abc", { ts: tsActual() - 660 }))],
      ["sin x-signature", notif("pago-abc", TIPO_PAGO, { "x-request-id": req })],
      ["sin x-request-id", notif("pago-abc", TIPO_PAGO, { "x-signature": firma })],
      ["sin data.id", sinQuery],
    ];
    for (const [nombre, n] of rechazadas) {
      const e = await errorDe(a.procesarNotificacion(n));
      expect(e, nombre).toBeInstanceOf(HttpError);
      expect(e.status, nombre).toBe(401);
    }
    expect(sim.fn).not.toHaveBeenCalled();
    // gemelo de presencia: 9 minutos es válido, consulta y no confirma nada
    const eventos = await a.procesarNotificacion(notif("pago-abc", TIPO_PAGO, firmar("pago-abc", { ts: tsActual() - 540 })));
    expect(sim.fn).toHaveBeenCalled();
    expect(eventos).toEqual([]);
  });

  it("C12 · el id del texto firmado va en minúsculas", async () => {
    const t = await tabla();
    const sim = simular(rutasCobro(t, "org_prueba", "PAGO-ABC", "enProceso"));
    const a = await adaptador();
    await a.procesarNotificacion(notif("PAGO-ABC", TIPO_PAGO, firmar("PAGO-ABC", { textoId: "pago-abc" })));
    expect(sim.fn).toHaveBeenCalled();
    sim.fn.mockClear();
    const e = await errorDe(a.procesarNotificacion(notif("PAGO-ABC", TIPO_PAGO, firmar("PAGO-ABC", { textoId: "PAGO-ABC" }))));
    expect(e).toBeInstanceOf(HttpError);
    expect(e.status).toBe(401);
    expect(sim.fn).not.toHaveBeenCalled();
  });

  it("C13 · la firma se compara en tiempo constante", () => {
    const fuente = readFileSync(`${RUTA_MP}.ts`, "utf8");
    expect(fuente).toContain("timingSafeEqual");
    expect(fuente).toMatch(/from ["']node:crypto["']/);
    const comparaV1 = fuente.split("\n").filter((l) => /\bv1 (===|!==)|(===|!==) v1([^.\w]|$)/.test(l));
    expect(comparaV1).toEqual([]);
  });

  it("C14 · pago confirmado una sola vez aunque llegue repetido", async () => {
    const t = await tabla();
    const w = await mundo();
    await fijarSub(w, { intentos: [intento("pre-1", "profesional")] });
    simular(rutasCobro(t, w.A.oid, "PAGO-ABC", "pagado"));
    expect((await notificar(w, "PAGO-ABC")).status).toBe(200);
    expect((await notificar(w, "PAGO-ABC")).status).toBe(200);
    const cobros = await cobrosDe(w, w.A.oid);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "pagado", monto: "29900", proveedor: "mercadopago", idExterno: "PAGO-ABC", periodo: "2026-12" });
    expect((await eventosCobro(w)).map((e) => e.id)).toEqual(["mercadopago:PAGO-ABC"]);
    expect(await subDe(w)).toMatchObject({ estado: "activa", proveedor: "mercadopago", periodoInicio: "2026-12-05T15:00:00.000Z" });
  });

  it("C15 · manda la consulta, no el aviso: pago rechazado", async () => {
    const t = await tabla();
    const w = await mundo();
    simular(rutasCobro(t, w.A.oid, "PAGO-ABC", "rechazado"));
    const res = await notificar(w, "PAGO-ABC", { raw: '{"status":"approved"}' });
    expect(res.status).toBe(200);
    expect((await cobrosDe(w, w.A.oid)).filter((c) => c.estado === "pagado")).toEqual([]);
    expect((await subDe(w)).estado).toBe("pago_pendiente");
  });

  it("C16 · cobro en proceso: sin efectos", async () => {
    const t = await tabla();
    const w = await mundo();
    const sim = simular(rutasCobro(t, w.A.oid, "PAGO-ABC", "enProceso"));
    const res = await notificar(w, "PAGO-ABC");
    expect(res.status).toBe(200);
    expect(sim.fn).toHaveBeenCalled();
    expect((await subDe(w)).estado).toBe("prueba");
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
  });

  it("C17 · la empresa sale de la consulta", async () => {
    const t = await tabla();
    const w = await mundo();
    simular(rutasCobro(t, w.A.oid, "PAGO-ABC", "pagado"));
    const res = await notificar(w, "PAGO-ABC", { raw: JSON.stringify({ external_reference: w.B.oid }) });
    expect(res.status).toBe(200);
    expect(await cobrosDe(w, w.A.oid)).toHaveLength(1);
    expect(await cobrosDe(w, w.B.oid)).toEqual([]);
  });

  it("C18 · suscripción cancelada por el proveedor", async () => {
    const t = await tabla();
    simular({ [`GET ${U("/preapproval/pre-1")}`]: ok({ id: "pre-1", status: t.estadoSuscripcionCancelada, external_reference: "org_prueba" }) });
    const a = await adaptador();
    const eventos = await a.procesarNotificacion(notif("pre-1", "subscription_preapproval"));
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({ tipo: "suscripcion_cancelada", orgId: "org_prueba" });
    // gemelo de presencia: otro estado no produce evento
    simular({ [`GET ${U("/preapproval/pre-1")}`]: ok(PRE("org_prueba", "authorized")) });
    expect(await (await adaptador()).procesarNotificacion(notif("pre-1", "subscription_preapproval"))).toEqual([]);
  });

  it("C19 · tópico ajeno: sin consulta ni eventos", async () => {
    const sim = simular({});
    const a = await adaptador();
    expect(await a.procesarNotificacion(notif("pre-1", "subscription_preapproval_plan"))).toEqual([]);
    expect(sim.fn).not.toHaveBeenCalled();
  });

  it("C20 · sincronizar recupera un pago sin notificación", async () => {
    const t = await tabla();
    simular({
      [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: [PRE("org_prueba")] }),
      [`GET ${urlBusquedaCobros(t, "pre-1")}`]: ok({ results: [cobroMP(t, "PAGO-XYZ", "pagado")] }),
    });
    const a = await adaptador();
    const eventos = await a.sincronizar(SUS);
    const pagos = eventos.filter((e): e is Extract<EventoCobro, { tipo: "pago_confirmado" }> => e.tipo === "pago_confirmado");
    expect(pagos).toHaveLength(1);
    expect(pagos[0]).toMatchObject({ orgId: "org_prueba", idExterno: "PAGO-XYZ", monto: "29900", moneda: "CLP" });
  });

  describe("C20b · la cuota real de /authorized_payments", () => {
    /** La búsqueda de la suscripción con estas cuotas, y `sincronizar` */
    async function sincronizarCon(...cuotas: unknown[]): Promise<EventoCobro[]> {
      const t = await tabla();
      simular({
        [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: [PRE("org_prueba")] }),
        [`GET ${urlBusquedaCobros(t, "pre-1")}`]: ok({ paging: { offset: 0, limit: 20, total: cuotas.length }, results: cuotas }),
      });
      return (await adaptador()).sincronizar(SUS);
    }

    it("cuota scheduled con el pago approved (la forma del ejemplo de la referencia): pago confirmado", async () => {
      const cuota = { ...cuotaMP({ id: "6114264375", cuota: "scheduled", monto: "19900", fecha: "2026-12-08T11:12:25.892-03:00" }), retry_attempt: 4 };
      expect(cuota).toMatchObject({ status: "scheduled", payment: { status: "approved", status_detail: "accredited" } });
      const eventos = await sincronizarCon(cuota);
      expect(eventos).toEqual([{ tipo: "pago_confirmado", orgId: "org_prueba", idExterno: "6114264375", monto: "19900", moneda: "CLP", fecha: "2026-12-08", periodo: "2026-12", suscripcionExterna: "pre-1" }]);
    });

    it("el status de la cuota no es el del pago: processed sin pago aprobado ni rechazado no confirma nada", async () => {
      const eventos = await sincronizarCon(
        cuotaMP({ id: "C-1", cuota: "processed", estado: "enProceso" }),
        cuotaMP({ id: "C-2", cuota: "scheduled", pago: null }),
        { ...cuotaMP({ id: "C-3" }), payment: undefined },
        { ...cuotaMP({ id: "C-4", cuota: "approved", pago: null }) },
      );
      expect(eventos).toEqual([]);
    });

    it("rechazo con la cuota en recycling: espera; el reintento aprobado de la misma cuota confirma", async () => {
      expect(await sincronizarCon(cuotaMP({ id: "C-9", cuota: "recycling", estado: "rechazado" }))).toEqual([]);
      const eventos = await sincronizarCon(cuotaMP({ id: "C-9", cuota: "processed", estado: "pagado" }));
      expect(eventos.map((e) => [e.tipo, e.idExterno])).toEqual([["pago_confirmado", "C-9"]]);
    });

    it("rechazo sin más reintentos: pago_rechazado con su propia clave, que no tapa un pago aprobado después", async () => {
      const rechazo = await sincronizarCon(cuotaMP({ id: "C-7", cuota: "processed", estado: "rechazado" }));
      // #63 RF-23: el rechazo lleva el día del cobro en America/Santiago
      expect(rechazo).toEqual([{ tipo: "pago_rechazado", orgId: "org_prueba", idExterno: "C-7:rechazado", motivo: "Mercado Pago rechazó el cobro", fecha: "2026-12-05", suscripcionExterna: "pre-1" }]);
      const cancelada = await sincronizarCon(cuotaMP({ id: "C-8", cuota: "canceled", estado: "rechazado" }));
      expect(cancelada.map((e) => e.tipo)).toEqual(["pago_rechazado"]);
      const aprobado = await sincronizarCon(cuotaMP({ id: "C-7", cuota: "processed", estado: "pagado" }));
      expect(aprobado.map((e) => e.idExterno)).toEqual(["C-7"]);
    });

    it("la fecha es la del débito y, si no viene, la de creación; el importe puede venir como texto", async () => {
      const [conDebito] = await sincronizarCon(cuotaMP({ id: "F-1", fecha: "2026-11-30T23:00:00Z", debito: "2026-12-02T15:00:00Z", monto: "29900.00" }));
      expect(conDebito).toMatchObject({ fecha: "2026-12-02", periodo: "2026-12", monto: "29900" });
      const [sinDebito] = await sincronizarCon(cuotaMP({ id: "F-2", fecha: "2026-11-30T23:00:00Z", debito: null }));
      expect(sinDebito).toMatchObject({ fecha: "2026-11-30", periodo: "2026-11" });
      const e = await errorDe(sincronizarCon({ ...cuotaMP({ id: "F-3", debito: null }), date_created: "sin fecha" }));
      expect(e?.message).toBe("Mercado Pago informó un cobro sin fecha válida");
    });
  });

  it("C21 · cambiar, cancelar y reanudar en Mercado Pago", async () => {
    const sim = simular({
      [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: [PRE("org_prueba", "authorized")] }),
      [`PUT ${U("/preapproval/pre-1")}`]: ok({ id: "pre-1" }),
    });
    const a = await adaptador();
    await a.cambiarPlan(SUS, plan("pro", "Pro", "49900"));
    await a.cancelar(SUS);
    await a.reanudar(SUS);
    const puts = sim.llamadas.filter((l) => l.metodo === "PUT");
    expect(puts).toHaveLength(3);
    expect(puts.map((l) => l.url)).toEqual([U("/preapproval/pre-1"), U("/preapproval/pre-1"), U("/preapproval/pre-1")]);
    expect(puts.map((l) => l.cuerpo)).toEqual([{ auto_recurring: { transaction_amount: 59381, currency_id: "CLP" } }, { status: "paused" }, { status: "authorized" }]);
    // cada PUT va precedido de un GET a la búsqueda
    expect(sim.llamadas.map((l) => `${l.metodo} ${l.url}`)).toEqual([
      `GET ${urlBusquedaSus("org_prueba")}`, `PUT ${U("/preapproval/pre-1")}`,
      `GET ${urlBusquedaSus("org_prueba")}`, `PUT ${U("/preapproval/pre-1")}`,
      `GET ${urlBusquedaSus("org_prueba")}`, `PUT ${U("/preapproval/pre-1")}`,
    ]);
  });

  it("C22 · error con el status, sin secretos ni cuerpo", async () => {
    const espias = silenciar();
    simular({}, () => new Response("detalle-interno", { status: 500 }));
    const t = await tabla();
    void t;
    const a = await adaptador();
    const llamadas: Array<[string, () => Promise<unknown>]> = [
      ["iniciar", () => a.iniciar(ORG, PROFESIONAL)],
      ["sincronizar", () => a.sincronizar(SUS)],
      ["procesarNotificacion", () => a.procesarNotificacion(notif("PAGO-ABC"))],
    ];
    for (const [nombre, f] of llamadas) {
      const e = await errorDe(f());
      expect(e, nombre).toBeInstanceOf(Error);
      expect(e.message, nombre).toBe("Mercado Pago respondió 500");
    }
    const escrito = Object.values(espias).flatMap((e) => e.mock.calls.flat().map(String)).join("\n");
    for (const prohibido of [TOKEN, SECRETO, "detalle-interno"]) expect(escrito).not.toContain(prohibido);
  });

  it("C23 · consulta fallida: 500 para que Mercado Pago reintente", async () => {
    silenciar();
    const t = await tabla();
    const w = await mundo();
    let n = 0;
    const buenas = rutasCobro(t, w.A.oid, "PAGO-ABC", "pagado");
    simular({ ...buenas, [`GET ${urlCobro(t, "PAGO-ABC")}`]: () => (n++ === 0 ? new Response("{}", { status: 503 }) : buenas[`GET ${urlCobro(t, "PAGO-ABC")}`]()) });
    const antes = structuredClone(await subDe(w));
    const primera = await notificar(w, "PAGO-ABC");
    expect(primera.status).toBe(500);
    expect(await primera.json()).toEqual({ error: GENERICO });
    expect(await eventosCobro(w)).toEqual([]);
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
    expect(await subDe(w)).toEqual(antes);
    const segunda = await notificar(w, "PAGO-ABC");
    expect(segunda.status).toBe(200);
    expect((await cobrosDe(w, w.A.oid)).filter((c) => c.estado === "pagado")).toHaveLength(1);
  });

  it("C24 · cada llamada se corta a los 10 segundos", async () => {
    silenciar();
    const t = await tabla();
    const espia = vi.spyOn(AbortSignal, "timeout");
    const sim = simular({
      [`POST ${U("/preapproval")}`]: ok({ id: "pre-1", init_point: LINK }, 201),
      ...rutasCobro(t, "org_prueba", "PAGO-ABC", "pagado"),
      [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: [PRE("org_prueba")] }),
      [`GET ${urlBusquedaCobros(t, "pre-1")}`]: ok({ results: [] }),
      [`PUT ${U("/preapproval/pre-1")}`]: ok({ id: "pre-1" }),
    });
    const a = await adaptador();
    await a.iniciar(ORG, PROFESIONAL);
    await a.procesarNotificacion(notif("PAGO-ABC"));
    await a.sincronizar(SUS);
    await a.cancelar(SUS);
    expect(sim.llamadas.length).toBeGreaterThanOrEqual(4);
    const señales = espia.mock.results.map((r) => r.value);
    for (const l of sim.llamadas) expect(señales.includes(l.init.signal), `${l.metodo} ${l.url}`).toBe(true);
    expect(espia.mock.calls.length).toBeGreaterThan(0);
    for (const c of espia.mock.calls) expect(c).toEqual([10000]);

    // con el corte: el adaptador, la ruta de notificación y subscribe
    const w = await mundo();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("corte", "TimeoutError"); }));
    const cortado = await adaptador();
    const e = await errorDe(cortado.iniciar(ORG, PROFESIONAL));
    expect(e).toBeInstanceOf(Error);
    expect(e.message).toBe("Mercado Pago no respondió a tiempo");
    const n = await notificar(w, "PAGO-ABC");
    expect(n.status).toBe(500);
    expect(await n.json()).toEqual({ error: GENERICO });
    expect(await eventosCobro(w)).toEqual([]);
    const s = await subscribe(w, "profesional");
    expect(s.status).toBe(500);
    expect(await s.json()).toEqual({ error: GENERICO });
  });

  it("C25 · el adaptador no muestra sus secretos", async () => {
    const a = await adaptador();
    const salidas = [JSON.stringify(a), inspect(a, { depth: 10, showHidden: true })];
    for (const s of salidas) {
      expect(s).not.toContain(TOKEN);
      expect(s).not.toContain(SECRETO);
    }
  });

  it("C26 · una sola tabla por confirmar", async () => {
    const t = await tabla();
    expect(t.campoEnlacePago).toBe("init_point");
    for (const k of ["registroNotificacion", "parametroVuelta", "consultaCobro", "busquedaCobros", "estadoSuscripcionCancelada", "unidadTs"] as const) {
      expect(typeof t[k], k).toBe("string");
      expect(t[k].length, k).toBeGreaterThan(0);
    }
    expect(t.consultaCobro).toContain("{id}");
    expect(t.busquedaCobros).toContain("{id}");
    expect(Object.keys(t.campoCobro).sort()).toEqual(["estadoCuota", "estadoPago", "fechas", "importe", "pago", "suscripcion"]);
    expect(t.campoCobro).toEqual({ estadoCuota: "status", pago: "payment", estadoPago: "status", importe: "transaction_amount", fechas: ["debit_date", "date_created"], suscripcion: "preapproval_id" });
    expect(t.estadoCobro).toEqual({ pagado: "approved", rechazado: "rejected", enProceso: "pending" });
    expect(t.estadoCuotaEnReintento).toBe("recycling");
    const fuente = readFileSync(`${RUTA_MP}.ts`, "utf8");
    expect(fuente.split('"init_point"').length - 1).toBe(1);
  });
});

describe("#63 RF-21 · intento de cobro, suscripción pagada y anular", () => {
  const redirige = (y: string) => ({ tipo: "redirigir", url: `${BASE}/pagar/${y}` });
  const exigirRedirige = async (res: Response, y = "pre-B") => {
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(redirige(y));
  };

  it("#63 RF-21 · C1 · iniciar informa el id de la suscripción creada", async () => {
    simular({ [POST_PRE]: ok({ id: "pre-1", init_point: LINK }, 201) });
    expect(await (await adaptador()).iniciar(ORG, PROFESIONAL)).toEqual({ tipo: "redirigir", url: LINK, idExterno: "pre-1" });
    simular({ [POST_PRE]: ok({ init_point: LINK }, 201) });
    const e = await errorDe((await adaptador()).iniciar(ORG, PROFESIONAL));
    expect(e).toBeInstanceOf(Error);
    expect(e.message).not.toContain(TOKEN);
  });

  it("#63 RF-21 · C2 · el pago confirmado dice de qué suscripción es", async () => {
    const t = await tabla();
    simular({
      [`GET ${urlCobro(t, "PAGO-1")}`]: ok({ ...cuotaMP({ id: "PAGO-1" }), preapproval_id: "pre-7" }),
      ...preEn("pre-7", "authorized", "org_prueba"),
    });
    const porNotificacion = await (await adaptador()).procesarNotificacion(notif("PAGO-1"));
    expect(porNotificacion).toHaveLength(1);
    expect(porNotificacion[0]).toMatchObject({ tipo: "pago_confirmado", orgId: "org_prueba", idExterno: "PAGO-1", suscripcionExterna: "pre-7" });

    simular({
      [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: [PRE("org_prueba")] }),
      [`GET ${urlBusquedaCobros(t, "pre-1")}`]: ok({ results: [cuotaMP({ id: "6114264375", monto: "19900", fecha: "2026-12-08T11:12:25.892-03:00" })] }),
    });
    expect(await (await adaptador()).sincronizar(SUS)).toEqual([
      { tipo: "pago_confirmado", orgId: "org_prueba", idExterno: "6114264375", monto: "19900", moneda: "CLP", fecha: "2026-12-08", periodo: "2026-12", suscripcionExterna: "pre-1" },
    ]);
  });

  it("#63 RF-21 · C3 · contratar anota el intento y responde sin su id", async () => {
    const w = await mundo();
    const sim = simular(postNuevo("pre-B"));
    await exigirRedirige(await subscribe(w, "profesional"));
    expect(hechas(sim.llamadas)).toEqual([POST_PRE]);
    const sub = await subDe(w);
    expect(sub.intentos).toEqual([{ suscripcionExterna: "pre-B", planId: "profesional", monto: "35581", proveedor: "mercadopago", creado: "2026-12-05T15:00:00.000Z" }]);
    expect(sub.planProximo).toBe("profesional");
    expect(sub.suscripcionExterna).toBeUndefined();
  });

  it("#63 RF-21 · C4 · anular cancela la pendiente y no toca la ya cancelada", async () => {
    const pendiente = simular({ ...preEn("pre-A", "pending", "org_prueba"), ...putOk("pre-A") });
    await (await anulador()).anular("pre-A");
    expect(hechas(pendiente.llamadas)).toEqual([`GET ${urlPre("pre-A")}`, `PUT ${urlPre("pre-A")}`]);
    expect(pendiente.llamadas[1].cuerpo).toEqual({ status: "cancelled" });
    for (const l of pendiente.llamadas) expect(new Headers(l.init.headers as HeadersInit).get("authorization")).toBe(`Bearer ${TOKEN}`);

    const cancelada = simular(preEn("pre-A", "cancelled", "org_prueba"));
    await (await anulador()).anular("pre-A");
    expect(hechas(cancelada.llamadas)).toEqual([`GET ${urlPre("pre-A")}`]);
    expect(((await tabla()) as unknown as Reg).estadoAnulacion).toBe("cancelled");
    expect((cobroManual(ENV) as unknown as Reg).anular).toBeUndefined();
  });

  it("#63 RF-21 · C5 · anular falla sin mostrar secretos", async () => {
    silenciar();
    const casos: Array<[Record<string, Ruta>, string]> = [
      [{ ...preEn("pre-A", "pending", "org_prueba"), [`PUT ${urlPre("pre-A")}`]: ok({}, 500) }, "Mercado Pago respondió 500"],
      [
        {
          ...preEn("pre-A", "pending", "org_prueba"),
          [`PUT ${urlPre("pre-A")}`]: () => {
            throw new DOMException("corte", "TimeoutError");
          },
        },
        "Mercado Pago no respondió a tiempo",
      ],
      [{ [`GET ${urlPre("pre-A")}`]: ok({}, 404) }, "Mercado Pago respondió 404"],
    ];
    for (const [rutas, mensaje] of casos) {
      simular(rutas);
      const e = await errorDe((await anulador()).anular("pre-A"));
      expect(e, mensaje).toBeInstanceOf(Error);
      expect(e.message).toBe(mensaje);
      expect(e.message).not.toContain(TOKEN);
      expect(e.message).not.toContain(SECRETO);
    }
  });

  it("#63 RF-21 · C6 · volver a contratar en prueba anula el intento sin pagar", async () => {
    const w = await mundo();
    await fijarSub(w, { intentos: [intento("pre-A", "inicial")] });
    const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A"), ...postNuevo("pre-B") });
    await exigirRedirige(await subscribe(w, "profesional"));
    expect(hechas(sim.llamadas)).toEqual([`GET ${urlPre("pre-A")}`, `PUT ${urlPre("pre-A")}`, POST_PRE]);
    expect(sim.llamadas[1].cuerpo).toEqual({ status: "cancelled" });
    const { intentos } = await subDe(w);
    expect(intentos).toHaveLength(2);
    expect(intentos[0]).toMatchObject({ suscripcionExterna: "pre-A", anulado: true });
    expect(intentos[1].suscripcionExterna).toBe("pre-B");
    expect(intentos[1].anulado).toBeUndefined();
  });

  it("#63 RF-21 · C7 · volver a contratar en suspendida anula el intento sin pagar", async () => {
    const w = await mundo({ estado: "suspendida", suspendidaPor: "fin_prueba" });
    await fijarSub(w, { intentos: [intento("pre-A", "inicial")] });
    const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A"), ...postNuevo("pre-B") });
    await exigirRedirige(await subscribe(w, "profesional"));
    const l = hechas(sim.llamadas);
    expect(l).toContain(`PUT ${urlPre("pre-A")}`);
    expect(l.indexOf(`PUT ${urlPre("pre-A")}`)).toBeLessThan(l.indexOf(POST_PRE));
    expect(sim.llamadas.find((x) => x.metodo === "PUT")!.cuerpo).toEqual({ status: "cancelled" });
  });

  it("#63 RF-21 · C8 · desde impago se anula también la suscripción pagada", async () => {
    const w = await mundo({ estado: "suspendida", suspendidaPor: "impago" });
    await fijarSub(w, { ...IMPAGO, morosaDesde: "2026-11-20T12:00:00.000Z", intentos: [intento("pre-P", "inicial", { pagado: true }), intento("pre-A", "profesional")] });
    const sim = simular({ ...preEn("pre-P", "authorized", w.A.oid), ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-P"), ...putOk("pre-A"), ...postNuevo("pre-B") });
    await exigirRedirige(await subscribe(w, "profesional"));
    const puts = sim.llamadas.filter((x) => x.metodo === "PUT");
    expect(puts.map((x) => x.url).sort()).toEqual([urlPre("pre-A"), urlPre("pre-P")]);
    expect(puts.map((x) => x.cuerpo)).toEqual([{ status: "cancelled" }, { status: "cancelled" }]);
    expect(sim.llamadas.filter((x) => x.metodo === "POST")).toHaveLength(1);
    expect(hechas(sim.llamadas).at(-1)).toBe(POST_PRE);
    const sub = await subDe(w);
    expect(sub.intentos).toHaveLength(3);
    expect(sub.intentos[0]).toMatchObject({ suscripcionExterna: "pre-P", anulado: true, pagado: true });
    expect(sub.intentos[1]).toMatchObject({ suscripcionExterna: "pre-A", anulado: true });
    expect(sub.intentos[2].anulado).toBeUndefined();
    expect(sub).toMatchObject({ estado: "suspendida", suspendidaPor: "impago", morosaDesde: "2026-11-20T12:00:00.000Z", suscripcionExterna: "pre-P" });
  });

  it("#63 RF-21 · C9 · la pagada sin intento anotado también se anula", async () => {
    const w = await mundo({ estado: "suspendida", suspendidaPor: "impago" });
    await fijarSub(w, IMPAGO);
    const sim = simular({ ...preEn("pre-P", "authorized", w.A.oid), ...putOk("pre-P"), ...postNuevo("pre-B") });
    expect((await subscribe(w, "profesional")).status).toBe(200);
    expect(hechas(sim.llamadas)).toEqual([`GET ${urlPre("pre-P")}`, `PUT ${urlPre("pre-P")}`, POST_PRE]);
    expect(sim.llamadas[1].cuerpo).toEqual({ status: "cancelled" });
    const { intentos } = await subDe(w);
    expect(intentos.map((i: Reg) => i.suscripcionExterna)).toEqual(["pre-B"]);
  });

  it("#63 RF-21 · C10 · si no se puede anular la pagada, 502 y no se crea otra", async () => {
    const fallas: Array<[string, Ruta]> = [
      ["500", ok({}, 500)],
      [
        "corte",
        () => {
          throw new DOMException("corte", "TimeoutError");
        },
      ],
    ];
    for (const [nombre, falla] of fallas) {
      const espias = silenciar();
      espias.error.mockClear();
      const w = await mundo({ estado: "suspendida", suspendidaPor: "impago" });
      await fijarSub(w, IMPAGO);
      const antes = structuredClone(await subDe(w));
      const sim = simular({ ...preEn("pre-P", "authorized", w.A.oid), [`PUT ${urlPre("pre-P")}`]: falla, ...postNuevo("pre-B") });
      const res = await subscribe(w, "profesional");
      expect(res.status, nombre).toBe(502);
      expect(await res.json(), nombre).toEqual({ error: CAIDO });
      expect(hechas(sim.llamadas), nombre).not.toContain(POST_PRE);
      expect(await subDe(w), nombre).toEqual(antes);
      expect(espias.error, nombre).toHaveBeenCalled();
      expect(inspect(espias.error.mock.calls, { depth: 10 }), nombre).not.toContain(TOKEN);
    }
  });

  it("#63 RF-21 · C11 · si falla anular un intento sin pagar, 502 y lo ya anulado queda marcado", async () => {
    silenciar();
    const w = await mundo();
    await fijarSub(w, { intentos: [intento("pre-A", "inicial"), intento("pre-C", "profesional")] });
    const antes = structuredClone(await subDe(w));
    const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...preEn("pre-C", "pending", w.A.oid), ...putOk("pre-A"), [`PUT ${urlPre("pre-C")}`]: ok({}, 500), ...postNuevo("pre-B") });
    const res = await subscribe(w, "profesional");
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: CAIDO });
    expect(hechas(sim.llamadas)).not.toContain(POST_PRE);
    const sub = await subDe(w);
    expect(sub.intentos).toHaveLength(2);
    expect(sub.intentos[0]).toMatchObject({ suscripcionExterna: "pre-A", anulado: true });
    expect(sub.intentos[1].anulado).toBeUndefined();
    expect(sub.planProximo).toBe(antes.planProximo);
  });

  it("#63 RF-21 · C12 · una suscripción ya cancelada se marca sin PUT", async () => {
    const w = await mundo();
    await fijarSub(w, { intentos: [intento("pre-A", "inicial")] });
    const sim = simular({ ...preEn("pre-A", "cancelled", w.A.oid), ...postNuevo("pre-B") });
    expect((await subscribe(w, "profesional")).status).toBe(200);
    expect(hechas(sim.llamadas)).toEqual([`GET ${urlPre("pre-A")}`, POST_PRE]);
    expect((await subDe(w)).intentos[0]).toMatchObject({ suscripcionExterna: "pre-A", anulado: true });
  });

  it("#63 RF-21 · C13 · no se anula lo ya anulado, lo pagado fuera de impago ni lo de otro proveedor", async () => {
    const cancelacion = { estado: "suspendida", suspendidaPor: "cancelacion", proveedor: "mercadopago", suscripcionExterna: "pre-P" };
    const casos: Array<[string, Reg]> = [
      ["a: ya anulado", { intentos: [intento("pre-A", "inicial", { anulado: true })] }],
      ["b: pagada tras cancelación", { ...cancelacion, intentos: [intento("pre-P", "inicial", { pagado: true })] }],
      ["c: otro proveedor", { intentos: [intento("ens-1", "inicial", { proveedor: "ensayo" })] }],
      ["d: pagada y ya reemplazada", { ...cancelacion, intentos: [intento("pre-P", "inicial", { pagado: true }), intento("pre-O", "inicial", { pagado: true })] }],
    ];
    for (const [nombre, cambios] of casos) {
      const w = await mundo(cambios.estado ? { estado: "suspendida", suspendidaPor: cambios.suspendidaPor } : {});
      await fijarSub(w, cambios);
      const sim = simular(postNuevo("pre-B"));
      expect((await subscribe(w, "profesional")).status, nombre).toBe(200);
      expect(hechas(sim.llamadas), nombre).toEqual([POST_PRE]);
      const { intentos } = await subDe(w);
      expect(intentos, nombre).toHaveLength(cambios.intentos.length + 1);
      expect(intentos.slice(0, -1), nombre).toEqual(cambios.intentos);
      expect(intentos.at(-1).suscripcionExterna, nombre).toBe("pre-B");
    }
  });

  it("#63 RF-21 · C14 · sin anular ni anotar si una comprobación falla", async () => {
    const casos: Array<[string, string, number, Reg, Suscripcion["estado"]]> = [
      ["a", "no-existe", 400, { error: "El plan no existe" }, "prueba"],
      ["b", "profesional", 409, { error: YA_CONTRATADO }, "activa"],
    ];
    for (const [nombre, planId, status, cuerpo, estado] of casos) {
      const w = await mundo({ estado });
      await fijarSub(w, { intentos: [intento("pre-A", "inicial")] });
      const sim = simular({});
      const res = await subscribe(w, planId);
      expect(res.status, nombre).toBe(status);
      expect(await res.json(), nombre).toMatchObject(cuerpo);
      expect(sim.fn, nombre).not.toHaveBeenCalled();
      expect((await subDe(w)).intentos, nombre).toEqual([intento("pre-A", "inicial")]);
    }
  });
});

describe("#65 RF-21 · contratar un plan manual anula lo que quedó vivo en la pasarela", () => {
  const PUT_A = `PUT ${urlPre("pre-A")}`;
  const GET_A = `GET ${urlPre("pre-A")}`;
  /** «Motor MP» con A en prueba y el intento `pre-A` de `inicial` */
  async function conIntento() {
    const w = await mundo();
    await fijarSub(w, { intentos: [intento("pre-A", "inicial")] });
    return w;
  }
  async function instrucciones(res: Response) {
    expect(res.status).toBe(200);
    expect((await res.json()).tipo).toBe("instrucciones");
  }

  it("#65 RF-21 · C1 · contratar un plan manual anula el intento sin pagar", async () => {
    const w = await conIntento();
    const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A") });
    await instrucciones(await subscribe(w, "empresa"));
    expect(hechas(sim.llamadas)).toEqual([GET_A, PUT_A]);
    expect(sim.llamadas[1].cuerpo).toEqual({ status: "cancelled" });
    const sub = await subDe(w);
    expect(sub.intentos).toEqual([intento("pre-A", "inicial", { anulado: true })]);
    expect(sub.planProximo).toBe("empresa");
  });

  it("#65 RF-21 · C2 · plan manual con el intento ya cancelado se marca sin PUT", async () => {
    const w = await conIntento();
    const sim = simular(preEn("pre-A", "cancelled", w.A.oid));
    await instrucciones(await subscribe(w, "empresa"));
    expect(hechas(sim.llamadas)).toEqual([GET_A]);
    expect((await subDe(w)).intentos).toEqual([intento("pre-A", "inicial", { anulado: true })]);
  });

  it("#65 RF-21 · C3 · plan manual anula solo lo sin pagar de la pasarela elegida", async () => {
    const w = await mundo();
    const otros = [intento("pre-Z", "inicial", { anulado: true }), intento("pre-O", "inicial", { pagado: true }), intento("ens-1", "inicial", { proveedor: "ensayo" })];
    await fijarSub(w, { intentos: [intento("pre-A", "inicial"), ...otros] });
    const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A") });
    expect((await subscribe(w, "empresa")).status).toBe(200);
    expect(hechas(sim.llamadas)).toEqual([GET_A, PUT_A]);
    expect((await subDe(w)).intentos).toEqual([intento("pre-A", "inicial", { anulado: true }), ...otros]);
  });

  it("#65 RF-21 · C4 · desde impago, un plan manual anula también la pagada", async () => {
    const w = await mundo({ estado: "suspendida", suspendidaPor: "impago" });
    await fijarSub(w, IMPAGO);
    const sim = simular({ ...preEn("pre-P", "authorized", w.A.oid), ...putOk("pre-P") });
    await instrucciones(await subscribe(w, "empresa"));
    expect(hechas(sim.llamadas)).toEqual([`GET ${urlPre("pre-P")}`, `PUT ${urlPre("pre-P")}`]);
    expect(sim.llamadas[1].cuerpo).toEqual({ status: "cancelled" });
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "suspendida", suspendidaPor: "impago", suscripcionExterna: "pre-P", planProximo: "empresa" });
    expect(sub.intentos ?? []).toEqual([]);
  });

  it("#65 RF-21 · C5 · si falla anular con plan manual, 502 y no se contrata", async () => {
    const fallas: Array<[string, Ruta]> = [
      ["500", ok({}, 500)],
      [
        "corte",
        () => {
          throw new DOMException("corte", "TimeoutError");
        },
      ],
    ];
    for (const [nombre, falla] of fallas) {
      const w = await conIntento();
      const consola = silenciar();
      await entrarComoOperador(w.app, w.h, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP });
      await esperaReal(60);
      w.enviar.mockClear();
      consola.error.mockClear();
      simular({ ...preEn("pre-A", "pending", w.A.oid), [PUT_A]: falla });
      const antes = structuredClone(await subDe(w));
      const res = await subscribe(w, "empresa");
      expect(res.status, nombre).toBe(502);
      expect(await res.json(), nombre).toEqual({ error: CAIDO });
      expect(await subDe(w), nombre).toEqual(antes);
      expect(consola.error, nombre).toHaveBeenCalled();
      expect(inspect(consola.error.mock.calls, { depth: 10 }), nombre).not.toContain(TOKEN);
      await esperaReal(60);
      expect(w.enviar, nombre).not.toHaveBeenCalled();
    }
  });

  it("#65 RF-21 · C6 · sin pasarela elegida no se anula nada", async () => {
    for (const planId of ["empresa", "profesional"]) {
      const w = await mundo({ env: { CAPABASE_COBRO: "" } });
      await fijarSub(w, { intentos: [intento("pre-A", "inicial")] });
      const sim = simular({});
      await instrucciones(await subscribe(w, planId));
      expect(sim.fn, planId).not.toHaveBeenCalled();
      expect((await subDe(w)).intentos, planId).toEqual([intento("pre-A", "inicial")]);
    }
  });

  it("#65 RF-21 · C7 · en pago_pendiente con la pagada cancelada, un plan manual anula solo el intento sin pagar", async () => {
    const w = await mundo({ estado: "pago_pendiente" });
    const pagado = intento("pre-P", "inicial", { pagado: true });
    await fijarSub(w, {
      morosaDesde: "2026-12-03T12:00:00.000Z",
      proveedor: "mercadopago",
      suscripcionExterna: "pre-P",
      suscripcionExternaCancelada: "pre-P",
      intentos: [pagado, intento("pre-A", "inicial")],
    });
    const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A") });
    await instrucciones(await subscribe(w, "empresa"));
    expect(hechas(sim.llamadas)).toEqual([GET_A, PUT_A]);
    const sub = await subDe(w);
    expect(sub.intentos).toEqual([pagado, intento("pre-A", "inicial", { anulado: true })]);
    expect(sub).toMatchObject({ suscripcionExterna: "pre-P", suscripcionExternaCancelada: "pre-P", planProximo: "empresa" });
  });
});

describe("#63 RF-24 · cambiar, cancelar y reanudar sobre la suscripción pagada", () => {
  const TEXTO_409 = "No encontramos una suscripción activa para cambiar. Vuelve a contratar un plan.";
  const PAGADA: Suscripcion = { ...SUS, suscripcionExterna: "pre-pagada" };
  const PRE_PAGADA = U("/preapproval/pre-pagada");
  const enLista = (id: string, status: string) => ({ id, status, external_reference: "org_prueba" });
  /** La búsqueda devuelve estas preaprobaciones; consultarlas y cambiarlas responde 200 */
  const conBusqueda = (...lista: Array<{ id: string; status: string }>) => {
    const rutas: Record<string, Ruta> = { [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: lista.map((p) => enLista(p.id, p.status)) }) };
    for (const p of lista) {
      rutas[`GET ${U(`/preapproval/${p.id}`)}`] = ok(enLista(p.id, p.status));
      rutas[`PUT ${U(`/preapproval/${p.id}`)}`] = ok({ id: p.id });
    }
    return simular(rutas);
  };
  const conIntento = (status = "authorized") => conBusqueda({ id: "pre-abandonada", status: "pending" }, { id: "pre-pagada", status });
  const puts = (l: Llamada[]) => l.filter((x) => x.metodo === "PUT");
  const acciones = (a: ProveedorCobro, sus: Suscripcion): Array<[string, () => Promise<unknown>]> => [
    ["cambiarPlan", () => a.cambiarPlan(sus, plan("pro", "Pro", "49900"))],
    ["cancelar", () => a.cancelar(sus)],
    ["reanudar", () => a.reanudar(sus)],
    ["cerrarCancelacion", () => a.cerrarCancelacion!(sus)],
  ];
  const sinBusquedaNiIntento = (l: Llamada[]) => {
    for (const x of l) {
      expect(x.url).not.toContain("/preapproval/search");
      expect(x.url).not.toContain("pre-abandonada");
    }
  };

  it("RF-24 · C1 · con el id guardado se actúa sobre la suscripción pagada", async () => {
    const sim = conIntento();
    const a = await adaptador();
    await a.cambiarPlan(PAGADA, plan("pro", "Pro", "49900"));
    await a.cancelar(PAGADA);
    await a.reanudar(PAGADA);
    expect(puts(sim.llamadas).map((l) => l.url)).toEqual([PRE_PAGADA, PRE_PAGADA, PRE_PAGADA]);
    expect(puts(sim.llamadas).map((l) => l.cuerpo)).toEqual([{ auto_recurring: { transaction_amount: 59381, currency_id: "CLP" } }, { status: "paused" }, { status: "authorized" }]);
    sinBusquedaNiIntento(sim.llamadas);
  });

  it("RF-24 · C2 · el cierre de la cancelación va a la suscripción pagada", async () => {
    const sim = conIntento();
    await (await adaptador()).cerrarCancelacion!(PAGADA);
    expect(puts(sim.llamadas).map((l) => [l.url, l.cuerpo])).toEqual([[PRE_PAGADA, { status: "cancelled" }]]);
    sinBusquedaNiIntento(sim.llamadas);
  });

  it("RF-24 · C3 · sin id guardado nunca se elige un intento pendiente", async () => {
    for (const status of ["authorized", "paused"]) {
      const sim = conIntento(status);
      for (const [nombre, accion] of acciones(await adaptador(), SUS)) {
        sim.llamadas.length = 0;
        await accion();
        expect(puts(sim.llamadas).map((l) => l.url), `${status} ${nombre}`).toEqual([PRE_PAGADA]);
      }
    }
  });

  it("RF-24 · C4 · sin suscripción pagada no se toca ningún intento", async () => {
    const sim = conBusqueda({ id: "pre-abandonada", status: "pending" }, { id: "pre-vieja", status: "cancelled" });
    const [cambiarPlan, cancelar, reanudar, cerrar] = acciones(await adaptador(), SUS);
    for (const [nombre, accion] of [cambiarPlan, cancelar, reanudar]) {
      const e = await errorDe(accion());
      expect(e?.status, nombre).toBe(409);
      expect(e?.message, nombre).toBe(TEXTO_409);
    }
    await errorDe(cerrar[1]()); // puede rechazar o no: solo se mide que no toque nada
    expect(sim.llamadas.length).toBeGreaterThan(0);
    expect(puts(sim.llamadas)).toEqual([]);
  });

  it("RF-24 · C7 · los estados de la suscripción pagada están en la tabla por confirmar", async () => {
    const tablaJson = JSON.stringify(await tabla());
    expect(tablaJson).toContain('"authorized"');
    expect(tablaJson).toContain('"paused"');
    const sim = conBusqueda({ id: "pre-x", status: "pending" }, { id: "pre-y", status: "paused" });
    await (await adaptador()).cancelar(SUS);
    expect(puts(sim.llamadas).map((l) => l.url)).toEqual([U("/preapproval/pre-y")]);
  });
});

// ───────────── C27 · la batería de contrato sobre el adaptador, con `fetch` simulado ─────────────
const ORG_CONTRATO = { ...ORG } as Org;
const PLAN_CONTRATO = plan("inicial", "Inicial", "29900");
const SUS_CONTRATO: Suscripcion = { ...SUS, estado: "prueba" };

/** El adaptador real, resuelto en el primer uso (así un módulo ausente rompe cada caso, no la colección) */
function adaptadorDiferido(): ProveedorCobro {
  let real: Promise<ProveedorCobro> | undefined;
  const r = () => (real ??= adaptador());
  return {
    id: "mercadopago",
    iniciar: async (...a) => (await r()).iniciar(...a),
    cambiarPlan: async (...a) => (await r()).cambiarPlan(...a),
    cancelar: async (...a) => (await r()).cancelar(...a),
    reanudar: async (...a) => (await r()).reanudar(...a),
    procesarNotificacion: async (...a) => (await r()).procesarNotificacion(...a),
    sincronizar: async (...a) => (await r()).sincronizar(...a),
  };
}

function armarArnes(montos: Array<[string, unknown]> = []) {
  const peticiones: Array<{ metodo: string; url: string; monto?: string }> = [];
  const adapter = adaptadorDiferido();
  const simulador = async (entrada: unknown, init: RequestInit = {}): Promise<Response> => {
    const url = String(entrada);
    const metodo = (init.method ?? "GET").toUpperCase();
    // RF-57: el monto que se pide viaja en `auto_recurring.transaction_amount`
    const pedido = typeof init.body === "string" ? JSON.parse(init.body).auto_recurring?.transaction_amount : undefined;
    peticiones.push({ metodo, url, ...(pedido === undefined ? {} : { monto: String(pedido) }) });
    if (pedido !== undefined) montos.push([`${metodo} ${url}`, pedido]);
    const t = await tabla();
    const rutas: Record<string, Ruta> = {
      [`POST ${U("/preapproval")}`]: ok({ id: "pre-1", init_point: LINK }, 201),
      [`GET ${U("/preapproval/pre-1")}`]: ok(PRE("org_prueba")),
      // #63 RF-24: un intento abandonado aparece primero en la búsqueda
      [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: [{ id: "pre-abandonada", status: "pending", external_reference: "org_prueba" }, PRE("org_prueba")] }),
      [`GET ${urlBusquedaCobros(t, "pre-abandonada")}`]: ok({ results: [] }),
      [`PUT ${U("/preapproval/pre-abandonada")}`]: ok({ id: "pre-abandonada" }),
      [`GET ${urlBusquedaCobros(t, "pre-1")}`]: ok({ results: [cobroMP(t, "PAGO-PERDIDO-1", "pagado")] }),
      [`GET ${urlCobro(t, "PAGO-OK-1")}`]: ok(cobroMP(t, "PAGO-OK-1", "pagado")),
      [`GET ${urlCobro(t, "PAGO-NO-1")}`]: ok(cobroMP(t, "PAGO-NO-1", "rechazado")),
      // #63 RF-23: la notificación de una devolución
      [`GET ${urlCobro(t, "PAGO-DEV-1")}`]: ok(cuotaMP({ id: "PAGO-DEV-1", pago: { id: 1, status: "refunded" } })),
      [`PUT ${U("/preapproval/pre-1")}`]: ok({ id: "pre-1" }),
    };
    const r = rutas[`${metodo} ${url}`];
    return r ? r() : new Response("{}", { status: 404 });
  };

  let mundoC: Promise<Capabase> | undefined;
  const motor = () =>
    (mundoC ??= (async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-mp-kit-"));
      dirs.push(dir);
      const store = new MemoryStore();
      // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
      for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
        await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
      const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
      const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro: adapter } as never);
      await app.whenReady();
      await store.collection<Ent>("planes").update("inicial", (x) => void (x.precioMensual = "29900"));
      await store.collection<Ent>("orgs").insert(ORG_CONTRATO as never);
      await store.collection<Ent>("users").insert({ id: "usr_arnes", orgId: "org_prueba", email: "admin@prueba.test", name: "Ana Prueba", role: "admin", passwordHash: "x", createdAt: ORG_CONTRATO.createdAt });
      await store.paraEmpresa("org_prueba").collection<Ent>("suscripciones").insert(structuredClone(SUS_CONTRATO) as never);
      return app;
    })());

  const valida = notif("PAGO-OK-1");
  return {
    adaptador: adapter,
    org: ORG_CONTRATO,
    plan: PLAN_CONTRATO,
    suscripcion: { ...SUS_CONTRATO, suscripcionExterna: "pre-1" },
    intentoAbandonado: "/preapproval/pre-abandonada",
    fetch: simulador as unknown as typeof fetch,
    peticiones,
    notificaciones: {
      valida,
      firmaInvalida: notif("PAGO-OK-1", TIPO_PAGO, sinFirmaValida(firmar("PAGO-OK-1"))),
      rechazo: notif("PAGO-NO-1"),
      devolucion: notif("PAGO-DEV-1"),
    },
    pagoInformado: { idExterno: "PAGO-OK-1", monto: "29900", suscripcionExterna: "pre-1" },
    pagoPerdido: { idExterno: "PAGO-PERDIDO-1", monto: "29900", suscripcionExterna: "pre-1" },
    esperadas: {
      cambiarPlan: { metodo: "PUT", url: "/preapproval/pre-1" },
      cancelar: { metodo: "PUT", url: "/preapproval/pre-1" },
      reanudar: { metodo: "PUT", url: "/preapproval/pre-1" },
    },
    aplicar: async (eventos: EventoCobro[]) => void (await ((await motor()) as any).cobro.aplicar("mercadopago", eventos)),
    contarCobros: async () => (await (await motor()).store.paraEmpresa("org_prueba").collection("cobros").find()).length,
  };
}

probarContrato("mercadopago", armarArnes());

describe("RF-57 · precio e IVA en Mercado Pago", () => {
  it("RF-57 · C13 · Mercado Pago pasa la batería con el total", async () => {
    const montos: Array<[string, unknown]> = [];
    const casos = casosContrato(armarArnes(montos));
    expect(casos).toHaveLength(6);
    for (const c of casos) await expect(c.correr(), c.nombre).resolves.not.toThrow();
    // 29900 neto + 19 % = 35581, al contratar y al cambiar de plan
    expect(montos).toEqual([
      [`POST ${U("/preapproval")}`, 35581],
      [`PUT ${U("/preapproval/pre-1")}`, 35581],
    ]);
  });
});

describe("#65 INT-1 · cobro: reanudar y contratar con la suscripción cancelada en el proveedor", () => {
  const PREFIJO = "Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar.";
  const VOLVER = { error: `${PREFIJO} Vuelve a contratar un plan.` };
  const HASTA = (f: string) => ({ error: `${PREFIJO} Podrás contratar un plan desde el ${f}.` });
  const GET_A = `GET ${urlPre("pre-A")}`;
  const PUT_A = `PUT ${urlPre("pre-A")}`;
  const CANCELADA = { proveedor: "mercadopago", suscripcionExterna: "pre-P", suscripcionExternaCancelada: "pre-P" };
  const cuenta = (w: Mundo) => llamar(w.h, "GET", "account", { cookie: w.A.cookie });
  const reanudar = (w: Mundo) => llamar(w.h, "POST", "account/resume", { cookie: w.A.cookie });

  it("#65 INT-1 · C6 · con la suscripción cancelada en el proveedor, reanudar y contratar responden lo mismo en impago, en mora y activa", async () => {
    {
      const w = await mundo({ estado: "suspendida", suspendidaPor: "impago" });
      await fijarSub(w, { ...CANCELADA, intentos: [intento("pre-A", "inicial")] });
      const sim = simular({ ...preEn("pre-P", "cancelled", w.A.oid), ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A") });
      expect((await cuenta(w)).status, "a: cuenta").toBe(200);
      const res = await reanudar(w);
      expect(res.status, "a: reanudar").toBe(409);
      expect(await res.json(), "a: reanudar").toEqual(VOLVER);
      expect(sim.fn, "a: reanudar no llama").not.toHaveBeenCalled();
      const alta = await subscribe(w, "empresa");
      expect(alta.status, "a: contratar").toBe(200);
      expect((await alta.json()).tipo).toBe("instrucciones");
      expect(hechas(sim.llamadas)).toEqual(expect.arrayContaining([GET_A, PUT_A]));
      expect(sim.llamadas.find((l) => l.metodo === "PUT" && l.url === urlPre("pre-A"))?.cuerpo).toEqual({ status: "cancelled" });
      expect(hechas(sim.llamadas)).not.toContain(`PUT ${urlPre("pre-P")}`);
      expect(hechas(sim.llamadas)).not.toContain(POST_PRE);
      const sub = await subDe(w);
      expect(sub).toMatchObject({ estado: "suspendida", suspendidaPor: "impago", planProximo: "empresa" });
      expect(sub.intentos.find((i: Reg) => i.suscripcionExterna === "pre-A")?.anulado).toBe(true);
    }
    {
      const w = await mundo({ estado: "pago_pendiente" });
      await fijarSub(w, { ...CANCELADA, morosaDesde: "2026-12-03T12:00:00.000Z", intentos: [intento("pre-P", "inicial", { pagado: true }), intento("pre-A", "inicial")] });
      const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A") });
      const c = await cuenta(w);
      expect(c.status, "b: cuenta").toBe(200);
      expect((await c.json()).volverAContratar, "b: cuenta").toBe(true);
      const res = await reanudar(w);
      expect(res.status, "b: reanudar").toBe(409);
      expect(await res.json(), "b: reanudar").toEqual(VOLVER);
      expect(sim.fn, "b: reanudar no llama").not.toHaveBeenCalled();
      const alta = await subscribe(w, "empresa");
      expect(alta.status, "b: contratar").toBe(200);
      expect((await alta.json()).tipo).toBe("instrucciones");
      expect(hechas(sim.llamadas)).toEqual([GET_A, PUT_A]);
      expect(sim.llamadas.some((l) => l.url.includes("pre-P"))).toBe(false);
      const sub = await subDe(w);
      expect(sub).toMatchObject({ planProximo: "empresa", suscripcionExternaCancelada: "pre-P" });
      expect(sub.intentos.find((i: Reg) => i.suscripcionExterna === "pre-A")?.anulado).toBe(true);
    }
    {
      const w = await mundo();
      await fijarSub(w, {
        ...CANCELADA,
        estado: "activa",
        cancelarAlFinal: true,
        periodoInicio: "2026-12-01T12:00:00.000Z",
        periodoFin: "2027-01-10T12:00:00.000Z",
        intentos: [intento("pre-A", "inicial")],
      });
      const sim = simular({ ...preEn("pre-A", "pending", w.A.oid), ...putOk("pre-A") });
      const c = await cuenta(w);
      expect(c.status, "c: cuenta").toBe(200);
      expect(Object.keys(await c.json()), "c: cuenta").not.toContain("volverAContratar");
      for (const [nombre, pedir] of [["reanudar", () => reanudar(w)], ["contratar", () => subscribe(w, "empresa")]] as const) {
        const res = await pedir();
        expect(res.status, `c: ${nombre}`).toBe(409);
        expect(await res.json(), `c: ${nombre}`).toEqual(HASTA("10 de enero de 2027"));
      }
      expect(sim.fn, "c: sin llamadas").not.toHaveBeenCalled();
      const sub = await subDe(w);
      expect(sub.estado).toBe("activa");
      expect(sub.planProximo).toBeUndefined();
      expect(sub.intentos).toEqual([intento("pre-A", "inicial")]);
    }
  });
});

// El `status` que admite `PUT /preapproval/{id}` es `cancelled`, con dos eles, e irreversible: se escribe como literal
describe("#165 · el status de anulación que admite Mercado Pago", () => {
  const puts = (l: Llamada[]) => l.filter((x) => x.metodo === "PUT").map((x) => [x.url, x.cuerpo]);

  it("#165 · C2 · la tabla manda cancelled con dos eles", async () => {
    expect(((await tabla()) as unknown as Reg).estadoAnulacion).toBe("cancelled");
  });

  it("#165 · C3 · anular manda status cancelled", async () => {
    const sim = simular({ ...preEn("pre-A", "pending", "org_prueba"), ...putOk("pre-A") });
    await (await anulador()).anular("pre-A");
    expect(puts(sim.llamadas)).toEqual([[urlPre("pre-A"), { status: "cancelled" }]]);
  });

  it("#165 · C4 · cerrarCancelacion manda status cancelled", async () => {
    const guardada = simular(putOk("pre-P"));
    await (await adaptador()).cerrarCancelacion!({ ...SUS, suscripcionExterna: "pre-P" });
    expect(puts(guardada.llamadas)).toEqual([[urlPre("pre-P"), { status: "cancelled" }]]);

    const buscada = simular({ [`GET ${urlBusquedaSus("org_prueba")}`]: ok({ results: [{ id: "pre-P", status: "authorized" }] }), ...putOk("pre-P") });
    await (await adaptador()).cerrarCancelacion!({ ...SUS });
    expect(puts(buscada.llamadas)).toEqual([[urlPre("pre-P"), { status: "cancelled" }]]);
  });

  it("#165 · C7 · anular rechazado por la API dice solo el status", async () => {
    const sim = simular({ ...preEn("pre-A", "pending", "org_prueba"), [`PUT ${urlPre("pre-A")}`]: ok({ message: "status no admitido" }, 400) });
    const e = await errorDe((await anulador()).anular("pre-A"));
    expect(puts(sim.llamadas).map(([url]) => url)).toEqual([urlPre("pre-A")]);
    expect(e).toBeInstanceOf(Error);
    expect(e.message).toBe("Mercado Pago respondió 400");
    expect(e.message).not.toContain(TOKEN);
    expect(e.message).not.toContain(SECRETO);
  });
});
