/**
 * #63 INT-1 · integración de la tanda «cierre 1 · cobro seguro y robustez del núcleo» (bloques 1 a 5 juntos): el pago
 * activa el plan pagado, volver a contratar anula lo que corresponde, cambiar y cancelar van a la suscripción pagada, la
 * mora sigue al pago real y la revisión horaria del propio proceso trae los cobros. Todo inventado (RO-86): la base es un
 * `MemoryStore`, Mercado Pago es un `fetch` simulado, el correo es un doble de `Correo.enviar`; nunca hay red ni envío real.
 *
 * C14–C17 se miden con comandos (ver 02-pruebas.md): una prueba no se lanza a sí misma.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHmac } from "node:crypto";
import { promises as fs } from "node:fs";
import { setTimeout as esperaReal } from "node:timers/promises";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { POR_CONFIRMAR_MP } from "../src/cobro/mercadopago";
import { equalDecimals } from "../src/util/chile";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const T0 = Date.parse("2026-12-01T12:00:00.000Z");
const T1 = "2026-12-05T15:00:00.000Z";
const HORA = 3_600_000;
const DIA = 86_400_000;
const MP = "https://mp.prueba.test";
const APP = "https://app.prueba.test";
const CRON = "cron-prueba-0000-0000";
const SECRETO_MP = "secreto-falso-de-prueba";
const TOKEN_MP = "token-falso-de-prueba";
const TIPO_PAGO = "subscription_authorized_payment";
const TIPO_SUSCRIPCION = "subscription_preapproval";
const SIN_ROL = "Tu rol no permite esta acción";
const SIN_SESION = "Tu sesión terminó. Vuelve a entrar.";
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;
type Quien = "ana" | "beto" | "lia";
interface Llamada {
  metodo: string;
  url: string;
  cuerpo?: any;
}
interface Msg {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}
interface Cuota {
  pre: string;
  monto: number;
  estado: string;
  fecha: string;
}
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  orgId: string;
}

const dirs: string[] = [];
let llamadas: Llamada[] = [];
let correos: Msg[] = [];
let orgActual = "";
/** Las suscripciones que Mercado Pago conoce (id → `status`) y sus cuotas */
let preapprovals = new Map<string, string>();
let cuotas = new Map<string, Cuota>();
/** Suscripciones cuyo `PUT` responde 500 */
const putCaido = new Set<string>();
const sesiones = new Map<Quien, { cookie: string; en: number }>();

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; bearer?: string; cabeceras?: Record<string, string> } = {}) {
  const [camino, consulta] = ruta.split("?");
  const conCuerpo = init.body !== undefined && metodo !== "GET";
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": "198.51.100.9",
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(conCuerpo ? { "Content-Type": "application/json" } : {}),
      ...(init.cabeceras ?? {}),
    },
    body: conCuerpo ? JSON.stringify(init.body) : undefined,
  });
  return enviar(h, req, camino);
}
function enviar(h: Handlers, req: Request, camino: string): Promise<Response> {
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[req.method](req, { params: Promise.resolve({ path: camino.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

// ───────────── Mercado Pago simulado ─────────────
const suscripcionMP = (id: string) => ({ id, status: preapprovals.get(id), external_reference: orgActual });
/** La cuota con la forma de `/authorized_payments` */
function cuotaMP(id: string) {
  const c = cuotas.get(id)!;
  return {
    id,
    type: "scheduled",
    date_created: c.fecha,
    preapproval_id: c.pre,
    external_reference: orgActual,
    currency_id: "CLP",
    transaction_amount: c.monto,
    debit_date: c.fecha,
    status: "processed",
    payment: { id: 19951521071, status: c.estado },
  };
}
function instalarFetch() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
      const url = String(entrada);
      const metodo = (init.method ?? "GET").toUpperCase();
      const cuerpo = typeof init.body === "string" ? JSON.parse(init.body) : undefined;
      llamadas.push({ metodo, url, cuerpo });
      const ok = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { "content-type": "application/json" } });
      const no = () => new Response("{}", { status: 404 });
      if (!url.startsWith(`${MP}/`)) return no();
      const ruta = url.slice(MP.length);
      if (metodo === "POST" && ruta === "/preapproval") {
        const id = `pre-${preapprovals.size + 1}`;
        preapprovals.set(id, "pending");
        return ok({ id, init_point: `${MP}/pagar/${id}` }, 201);
      }
      if (metodo === "GET" && ruta === `/preapproval/search?external_reference=${orgActual}`) return ok({ results: [...preapprovals.keys()].map(suscripcionMP) });
      const pre = /^\/preapproval\/(pre-[0-9]+)$/.exec(ruta)?.[1];
      if (pre && preapprovals.has(pre)) {
        if (metodo === "GET") return ok(suscripcionMP(pre));
        if (metodo === "PUT") {
          if (putCaido.has(pre)) return ok({ message: "fallo de prueba" }, 500);
          // como la API: solo admite estos valores de `status` y lo guarda tal como llega (#165)
          if (cuerpo?.status) {
            if (!["authorized", "paused", "cancelled"].includes(cuerpo.status)) return ok({ message: "status no admitido" }, 400);
            preapprovals.set(pre, cuerpo.status);
          }
          return ok({});
        }
      }
      for (const id of preapprovals.keys()) {
        if (metodo === "GET" && ruta === POR_CONFIRMAR_MP.busquedaCobros.replace("{id}", id)) return ok({ results: [...cuotas].filter(([, c]) => c.pre === id).map(([k]) => cuotaMP(k)) });
      }
      const prefijo = POR_CONFIRMAR_MP.consultaCobro.replace("{id}", "");
      if (metodo === "GET" && ruta.startsWith(prefijo)) {
        const id = decodeURIComponent(ruta.slice(prefijo.length));
        return cuotas.has(id) ? ok(cuotaMP(id)) : no();
      }
      return no();
    }),
  );
}
/** «Cuota X de pre-N por M, E, D» */
const registrarCuota = (id: string, pre: string, monto: number, estado: "approved" | "rejected" | "refunded", fecha: string) => void cuotas.set(id, { pre, monto, estado, fecha });

function firma(dataId: string) {
  const req = "req-1";
  const ts = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", SECRETO_MP).update(`id:${dataId.toLowerCase()};request-id:${req};ts:${ts};`).digest("hex");
  return { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": req };
}
/** «Notificación de X»: sin cookie, con la firma válida calculada con el reloj del momento */
async function notificar(w: Mundo, id: string) {
  const res = await llamar(w.h, "POST", `cobro/mercadopago/notificacion?data.id=${id}&type=${TIPO_PAGO}`, { cabeceras: firma(id) });
  const c = cuotas.get(id);
  if (res.status === 200 && c?.estado === "approved" && preapprovals.get(c.pre) === "pending") preapprovals.set(c.pre, "authorized");
  return res;
}
const notificarSuscripcion = (w: Mundo, pre: string) => llamar(w.h, "POST", `cobro/mercadopago/notificacion?data.id=${pre}&type=${TIPO_SUSCRIPCION}`, { cabeceras: firma(pre) });

// ───────────── el mundo ─────────────
function entorno() {
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_COBRO", "mercadopago");
  vi.stubEnv("MP_API_URL", MP);
  vi.stubEnv("MP_ACCESS_TOKEN", TOKEN_MP);
  vi.stubEnv("MP_WEBHOOK_SECRET", SECRETO_MP);
  vi.stubEnv("CAPABASE_CRON_SECRET", CRON);
  for (const k of ["CAPABASE_DIAS_GRACIA", "CAPABASE_DIAS_PRUEBA", "CAPABASE_PLAN_PRUEBA", "CAPABASE_COBRO_INSTRUCCIONES", "CAPABASE_OPERADOR_IPS", "CAPABASE_OPERADOR_EMAIL"]) vi.stubEnv(k, "");
}

/** Un motor nuevo con la empresa A («Empresa Prueba», en `prueba`), sus tres personas y un operador activo */
async function crearMundo(): Promise<Mundo> {
  entorno();
  llamadas = [];
  correos = [];
  preapprovals = new Map();
  cuotas = new Map();
  putCaido.clear();
  orgActual = "";
  sesiones.clear();
  instalarFetch();
  vi.setSystemTime(T0);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "int-cobro-seguro-"));
  dirs.push(dir);
  const pack = {
    id: "demo",
    name: "Demo",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
    documentTypes: [],
    fields: [],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
  } as unknown as Pack;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const correo = { proveedor: "brevo", enviar: vi.fn(async (m: Msg) => void correos.push({ para: m.para, asunto: m.asunto, texto: m.texto, html: m.html })) } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void (x.precioMensual = "19900"));
  await planes.update("profesional", (x) => void (x.precioMensual = "29900"));
  // RF-57: los precios son netos; lo que se pide, se paga y se anota es el total con 19 % (19900 → 23681 · 29900 → 35581)
  const h = createHandlers(app);
  const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana", email: "ana@prueba.test", password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  const orgId = j.org.id as string;
  orgActual = orgId;
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  sesiones.set("ana", { cookie: cookieDe(res), en: Date.now() });
  const perfil = await llamar(h, "PUT", "account/billing-profile", { cookie: cookieDe(res), body: PERFIL });
  expect(perfil.status).toBe(200);
  for (const [id, email, name, role] of [
    ["u_beto", "beto@prueba.test", "Beto", "editor"],
    ["u_lia", "lia@prueba.test", "Lía", "lector"],
  ]) {
    await store.collection<Ent>("users").insert({ id, orgId, email, name, role, passwordHash: await hashPassword("secreta456"), createdAt: new Date(T0).toISOString(), correoVerificado: true } as never);
  }
  await entrarComoOperador(app, h, { email: "operador@prueba.test", nombre: "Operador Prueba" });
  return { app, h, store, orgId };
}

const CLAVES: Record<Quien, [string, string]> = { ana: ["ana@prueba.test", "secreta123"], beto: ["beto@prueba.test", "secreta456"], lia: ["lia@prueba.test", "secreta456"] };
/** Una sesión dura 14 días y el reloj de estos casos avanza semanas: con más de 5 días se entra otra vez */
async function sesion(w: Mundo, quien: Quien): Promise<string> {
  const c = sesiones.get(quien);
  if (c && Math.abs(Date.now() - c.en) < 5 * DIA) return c.cookie;
  const [email, password] = CLAVES[quien];
  const res = await llamar(w.h, "POST", "auth/login", { body: { email, password } });
  expect(res.status).toBe(200);
  const cookie = cookieDe(res);
  sesiones.set(quien, { cookie, en: Date.now() });
  return cookie;
}

/** Sin cierre por inactividad (RF-52): estos recorridos reutilizan la cookie con el reloj días después */
const sinCierrePorInactividad = (w: Mundo) => w.store.collection<Ent>("orgs").update(w.orgId, (o) => void (o.settings = { ...(o.settings as object), inactividadMinutos: 0 }));
const avisosDe = async (w: Mundo, evento?: string) => (await w.store.paraEmpresa(w.orgId).collection<Ent>("avisos").find()).filter((a) => !evento || a.evento === evento);
const subDe = async (w: Mundo): Promise<Ent> => structuredClone((await w.store.paraEmpresa(w.orgId).collection<Ent>("suscripciones").find())[0]);
const cobrosDe = (w: Mundo) => w.store.paraEmpresa(w.orgId).collection<Ent>("cobros").find();
const idsEventos = async (w: Mundo) => (await w.store.collection<Ent>("eventos_cobro").find()).map((e) => e.id).sort();
const intentoDe = (sub: Ent, pre: string): Ent | undefined => (sub.intentos ?? []).find((i: Ent) => i.suscripcionExterna === pre);
const puts = () => llamadas.filter((c) => c.metodo === "PUT");
const paso = (c: Llamada) => `${c.metodo} ${c.url}`;
const correosA = (para: string, asunto: string) => correos.filter((m) => m.para === para && m.asunto === asunto);

const contratar = async (w: Mundo, planId: string) => llamar(w.h, "POST", "account/subscribe", { cookie: await sesion(w, "ana"), body: { planId } });
const cancelar = async (w: Mundo) => llamar(w.h, "POST", "account/cancel", { cookie: await sesion(w, "ana") });

// ───────────── recorridos que comparten varios casos ─────────────
/** Ana contrata Inicial y después Profesional, sin pagar ninguno */
async function hastaSegundoEnlace(w: Mundo) {
  const primero = await contratar(w, "inicial");
  expect(primero.status).toBe(200);
  const segundo = await contratar(w, "profesional");
  expect(segundo.status).toBe(200);
  return { primero, segundo };
}
/** La «Base» de la spec: además, el pago `PAGO-2` de `pre-2` aplicado por su notificación */
async function base(w: Mundo) {
  await hastaSegundoEnlace(w);
  vi.setSystemTime(Date.parse(T1));
  registrarCuota("PAGO-2", "pre-2", 35581, "approved", T1);
  expect((await notificar(w, "PAGO-2")).status).toBe(200);
}
/** C2: cancelar, reanudar y la devolución de `PAGO-2` */
async function cancelarReanudarDevolver(w: Mundo) {
  llamadas = [];
  vi.setSystemTime(Date.parse("2026-12-05T16:00:00.000Z"));
  const baja = await cancelar(w);
  const alta = await llamar(w.h, "POST", "account/resume", { cookie: await sesion(w, "ana") });
  const antes = [...llamadas];
  vi.setSystemTime(Date.parse("2026-12-10T12:00:00.000Z"));
  registrarCuota("PAGO-2", "pre-2", 35581, "refunded", T1);
  const aviso = await notificar(w, "PAGO-2");
  return { baja, alta, antes, aviso };
}
/** La cuenta `suspendida (impago)` del 8-ene-2027, con el registro de `fetch` vacío */
async function hastaImpago(w: Mundo) {
  await base(w);
  vi.setSystemTime(Date.parse("2027-01-08T12:00:00.000Z"));
  const col = w.store.paraEmpresa(w.orgId).collection<Ent>("suscripciones");
  await col.update((await subDe(w)).id, (x) => {
    x.estado = "suspendida";
    x.suspendidaPor = "impago";
    x.morosaDesde = "2027-01-05T16:00:00.000Z";
  });
  await sesion(w, "ana");
  llamadas = [];
}
/** C5: Ana vuelve a contratar Inicial desde impago */
async function recontratarDesdeImpago(w: Mundo) {
  await hastaImpago(w);
  const res = await contratar(w, "inicial");
  return { res, pasos: [...llamadas] };
}

/** «Revisión en t»: el reloj pasa a t y corre la hora del temporizador del propio proceso; espera a que termine */
async function revision(w: Mundo, iso: string) {
  vi.setSystemTime(Date.parse(iso));
  await vi.advanceTimersByTimeAsync(HORA);
  const dia = iso.slice(0, 10);
  for (let i = 0; i < 200; i++) {
    const ultimo = await w.store.collection<Ent>("tareas_corridas").get(`limpieza:${dia}`);
    if (ultimo?.fin) return;
    await esperaReal(10);
  }
}
const simularTemporizadores = () => vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#63 INT-1 · integración del cobro seguro", () => {
  it("C1 · contratar dos veces, pagar la suscripción nueva y la anulada no corta la cuenta", async () => {
    const w = await crearMundo();
    const { primero, segundo } = await hastaSegundoEnlace(w);
    expect(await primero.json()).toEqual({ tipo: "redirigir", url: `${MP}/pagar/pre-1` });
    expect(await segundo.json()).toEqual({ tipo: "redirigir", url: `${MP}/pagar/pre-2` });
    expect(llamadas.map(paso)).toEqual([`POST ${MP}/preapproval`, `GET ${MP}/preapproval/pre-1`, `PUT ${MP}/preapproval/pre-1`, `POST ${MP}/preapproval`]);
    expect(llamadas[2].cuerpo).toEqual({ status: "cancelled" });

    vi.setSystemTime(Date.parse(T1));
    registrarCuota("PAGO-2", "pre-2", 35581, "approved", T1);
    expect((await notificar(w, "PAGO-2")).status).toBe(200);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "profesional", suscripcionExterna: "pre-2", periodoInicio: "2026-12-05T15:00:00.000Z", periodoFin: "2027-01-05T15:00:00.000Z" });
    expect(sub.planProximo).toBeUndefined();
    expect(sub.intentos).toHaveLength(2);
    expect(intentoDe(sub, "pre-1")).toMatchObject({ planId: "inicial", anulado: true });
    expect(intentoDe(sub, "pre-1")!.pagado).toBeUndefined();
    expect(intentoDe(sub, "pre-2")).toMatchObject({ planId: "profesional", pagado: true });
    expect(intentoDe(sub, "pre-2")!.anulado).toBeUndefined();
    const cobros = await cobrosDe(w);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "pagado", monto: "35581", idExterno: "PAGO-2" });

    const avisos = await avisosDe(w);
    expect(preapprovals.get("pre-1")).toBe("cancelled");
    expect((await notificarSuscripcion(w, "pre-1")).status).toBe(200);
    const despues = await subDe(w);
    expect(despues).toEqual(sub);
    expect(despues.cancelarAlFinal).toBeUndefined();
    expect(despues.suscripcionExternaCancelada).toBeUndefined();
    expect(await avisosDe(w)).toEqual(avisos);
    expect(await idsEventos(w)).toEqual(["mercadopago:PAGO-2", "mercadopago:pre-1:cancelada"]);
  });

  it("C2 · cancelar y reanudar van a la suscripción pagada y su devolución abre la mora", async () => {
    const w = await crearMundo();
    await sinCierrePorInactividad(w);
    await base(w);
    const { baja, alta, antes, aviso } = await cancelarReanudarDevolver(w);
    expect(baja.status).toBe(200);
    expect(await baja.json()).toEqual({ ok: true });
    expect(alta.status).toBe(200);
    expect(await alta.json()).toEqual({ ok: true });
    expect(antes.filter((c) => c.metodo === "PUT").map((c) => [c.url, c.cuerpo])).toEqual([
      [`${MP}/preapproval/pre-2`, { status: "paused" }],
      [`${MP}/preapproval/pre-2`, { status: "authorized" }],
    ]);
    expect(antes.filter((c) => c.url.includes("/preapproval/search") || c.url.includes("pre-1"))).toEqual([]);

    expect(aviso.status).toBe(200);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "pago_pendiente", morosaDesde: "2026-12-10T12:00:00.000Z", motivoMora: "el pago fue devuelto o desconocido" });
    expect(sub.cancelarAlFinal).toBeUndefined();
    expect(await idsEventos(w)).toContain("mercadopago:PAGO-2:devuelto");
    expect(await avisosDe(w, "pago_fallido")).toHaveLength(2);
    const operador = await avisosDe(w, "operador_pago_devuelto");
    expect(operador).toHaveLength(1);
    expect(operador[0].canal).toBe("correo");
  });

  it("C3 · la revisión horaria trae un rechazo antiguo y no abre la mora", async () => {
    simularTemporizadores();
    const w = await crearMundo();
    await base(w);
    registrarCuota("PAGO-0", "pre-2", 35581, "rejected", "2026-12-02T15:00:00Z");
    await revision(w, "2026-12-06T16:00:00.000Z");
    expect(await w.store.collection<Ent>("tareas_corridas").get("cobros:2026-12-06")).toBeDefined();
    expect(await idsEventos(w)).toContain("mercadopago:PAGO-0:rechazado");
    const sub = await subDe(w);
    expect(sub.estado).toBe("activa");
    expect(sub.morosaDesde).toBeUndefined();
    expect(sub.motivoMora).toBeUndefined();
    expect(await avisosDe(w, "pago_recibido")).toHaveLength(2);
    expect(await avisosDe(w, "pago_fallido")).toHaveLength(0);
  });

  it("C4 · suspendida por impago se reactiva con el pago que trae la revisión horaria", async () => {
    simularTemporizadores();
    const w = await crearMundo();
    await base(w);
    vi.setSystemTime(Date.parse("2027-01-05T16:00:00.000Z"));
    registrarCuota("PAGO-3", "pre-2", 35581, "rejected", "2027-01-05T16:00:00Z");
    expect((await notificar(w, "PAGO-3")).status).toBe(200);
    expect((await subDe(w)).estado).toBe("pago_pendiente");

    await revision(w, "2027-01-15T16:00:00.000Z");
    expect(await subDe(w)).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });
    const suspendida = await avisosDe(w, "cuenta_suspendida");
    expect(suspendida).toHaveLength(2);
    for (const a of suspendida) expect(a.cuerpo).toContain("quedó suspendida (falta de pago)");

    registrarCuota("PAGO-4", "pre-2", 35581, "approved", "2027-01-16T10:00:00Z");
    await revision(w, "2027-01-16T16:00:00.000Z");
    expect(await w.store.collection<Ent>("tareas_corridas").get("cobros:2027-01-16")).toBeDefined();
    expect(await idsEventos(w)).toContain("mercadopago:PAGO-4");
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "profesional", suscripcionExterna: "pre-2" });
    expect(sub.suspendidaPor).toBeUndefined();
    expect(sub.morosaDesde).toBeUndefined();
    const reactivada = await avisosDe(w, "cuenta_reactivada");
    expect(reactivada).toHaveLength(2);
    for (const a of reactivada) expect(a.asunto).toBe("Tu cuenta está activa");
  });

  it("C5 · volver a contratar desde impago anula también la suscripción pagada", async () => {
    const w = await crearMundo();
    const { res, pasos } = await recontratarDesdeImpago(w);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ tipo: "redirigir", url: `${MP}/pagar/pre-3` });
    expect(pasos.map(paso)).toEqual([`GET ${MP}/preapproval/pre-2`, `PUT ${MP}/preapproval/pre-2`, `POST ${MP}/preapproval`]);
    expect(pasos[1].cuerpo).toEqual({ status: "cancelled" });
    expect(pasos.filter((c) => c.url.includes("pre-1"))).toEqual([]);

    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "suspendida", suspendidaPor: "impago", morosaDesde: "2027-01-05T16:00:00.000Z", suscripcionExterna: "pre-2" });
    expect(intentoDe(sub, "pre-2")).toMatchObject({ anulado: true, pagado: true });
    const nuevo = intentoDe(sub, "pre-3")!;
    expect(nuevo).toMatchObject({ planId: "inicial", proveedor: "mercadopago" });
    expect(equalDecimals(nuevo.monto, "23681")).toBe(true);
    expect(nuevo.anulado).toBeUndefined();

    const avisos = await avisosDe(w);
    expect((await notificarSuscripcion(w, "pre-2")).status).toBe(200);
    const despues = await subDe(w);
    expect(despues).toEqual({ ...sub, suscripcionExternaCancelada: "pre-2" });
    expect(despues.cancelarAlFinal).toBeUndefined();
    expect(await avisosDe(w)).toEqual(avisos);
  });

  it("C6 · el pago de la nueva reactiva la cuenta y cancelar va a la nueva", async () => {
    const w = await crearMundo();
    await sinCierrePorInactividad(w);
    const { res } = await recontratarDesdeImpago(w);
    expect(res.status).toBe(200);
    expect((await notificarSuscripcion(w, "pre-2")).status).toBe(200);
    const antes = new Set((await avisosDe(w)).map((a) => a.id));

    vi.setSystemTime(Date.parse("2027-01-10T12:00:00.000Z"));
    registrarCuota("PAGO-5", "pre-3", 23681, "approved", "2027-01-10T12:00:00Z");
    expect((await notificar(w, "PAGO-5")).status).toBe(200);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "inicial", suscripcionExterna: "pre-3", periodoInicio: "2027-01-10T12:00:00.000Z" });
    expect(sub.suspendidaPor).toBeUndefined();
    expect(sub.morosaDesde).toBeUndefined();
    expect(intentoDe(sub, "pre-3")!.pagado).toBe(true);
    const nuevos = (await avisosDe(w)).filter((a) => !antes.has(a.id));
    expect(nuevos.filter((a) => a.evento === "cuenta_reactivada")).toHaveLength(2);
    const recibidos = nuevos.filter((a) => a.evento === "pago_recibido");
    expect(recibidos).toHaveLength(2);
    for (const a of recibidos) expect(a.cuerpo).toBe("Recibimos el pago de $23.681 por el plan Inicial de Empresa Prueba, período enero de 2027. Gracias.");

    llamadas = [];
    const baja = await cancelar(w);
    expect(baja.status).toBe(200);
    expect(await baja.json()).toEqual({ ok: true });
    expect(puts().map((c) => [c.url, c.cuerpo])).toEqual([[`${MP}/preapproval/pre-3`, { status: "paused" }]]);
    expect(llamadas.filter((c) => c.url.includes("pre-2") || c.url.includes("/preapproval/search"))).toEqual([]);
  });

  it("C7 · si no se puede anular la pagada, 502 y no se crea otra", async () => {
    const w = await crearMundo();
    await hastaImpago(w);
    putCaido.add("pre-2");
    const consola = vi.spyOn(console, "error").mockImplementation(() => {});
    const copia = await subDe(w);
    const res = await contratar(w, "inicial");
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos." });
    expect(puts().map((c) => c.url)).toEqual([`${MP}/preapproval/pre-2`]);
    expect(llamadas.filter((c) => c.metodo === "POST")).toEqual([]);
    expect(await subDe(w)).toEqual(copia);
    expect(consola).toHaveBeenCalled();
    for (const args of consola.mock.calls) for (const a of args) expect(`${String(a)} ${(a as Error)?.stack ?? ""} ${JSON.stringify(a) ?? ""}`).not.toContain(TOKEN_MP);
  });

  it("#165 · C8 · el doble rechaza un status que la API no admite", async () => {
    preapprovals = new Map([["pre-1", "pending"]]);
    llamadas = [];
    putCaido.clear();
    instalarFetch();
    const put = (status: string) => fetch(`${MP}/preapproval/pre-1`, { method: "PUT", body: JSON.stringify({ status }) });
    expect((await put("canceled")).status).toBe(400);
    expect(preapprovals.get("pre-1")).toBe("pending");
    expect((await put("cancelled")).status).toBe(200);
    expect(preapprovals.get("pre-1")).toBe("cancelled");
  });

  it("C8 · pagar el primer enlace tras anularlo activa el plan barato", async () => {
    const w = await crearMundo();
    await hastaSegundoEnlace(w);
    vi.setSystemTime(Date.parse(T1));
    registrarCuota("PAGO-1", "pre-1", 23681, "approved", T1);
    expect((await notificar(w, "PAGO-1")).status).toBe(200);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "inicial", suscripcionExterna: "pre-1" });
    expect(sub.planProximo).toBeUndefined();
    expect(intentoDe(sub, "pre-1")).toMatchObject({ pagado: true, anulado: true });
    expect(intentoDe(sub, "pre-2")).toBeDefined();
    expect(intentoDe(sub, "pre-2")!.pagado).toBeUndefined();
    const recibidos = await avisosDe(w, "pago_recibido");
    expect(recibidos).toHaveLength(2);
    for (const a of recibidos) expect(a.cuerpo).toBe("Recibimos el pago de $23.681 por el plan Inicial de Empresa Prueba, período diciembre de 2026. Gracias.");
  });

  it("C9 · la cancelación del cliente en Mercado Pago cierra la cuenta al fin del período", async () => {
    const w = await crearMundo();
    await base(w);
    vi.setSystemTime(Date.parse("2026-12-20T12:00:00.000Z"));
    preapprovals.set("pre-2", "cancelled");
    llamadas = [];
    expect((await notificarSuscripcion(w, "pre-2")).status).toBe(200);
    expect(await subDe(w)).toMatchObject({ estado: "activa", cancelarAlFinal: true, suscripcionExternaCancelada: "pre-2", periodoFin: "2027-01-05T15:00:00.000Z" });

    vi.setSystemTime(Date.parse("2027-01-05T15:00:00.000Z"));
    const res = await llamar(w.h, "POST", "plataforma/tareas", { bearer: CRON });
    expect(res.status).toBe(200);
    const { tareas } = (await res.json()) as { tareas: Array<{ tarea: string; estado: string }> };
    expect(tareas.find((t) => t.tarea === "cobros")!.estado).toBe("corrida");
    expect(await subDe(w)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    expect((await idsEventos(w)).filter((i) => i === "mercadopago:pre-2:cancelada")).toHaveLength(1);
    expect(llamadas.length).toBeGreaterThan(0);
    expect(puts()).toEqual([]);
    const suspendida = await avisosDe(w, "cuenta_suspendida");
    expect(suspendida).toHaveLength(2);
    for (const a of suspendida) expect(a.cuerpo).toContain("quedó suspendida (plan cancelado)");
  });

  it("C10 · los correos de cobro nombran el plan pagado y la devolución avisa a los operadores", async () => {
    const w = await crearMundo();
    await base(w);
    expect((await cancelarReanudarDevolver(w)).aviso.status).toBe(200);
    const recibido = correosA("ana@prueba.test", "Recibimos tu pago");
    expect(recibido).toHaveLength(1);
    expect(recibido[0].texto).toContain("Recibimos el pago de $35.581 por el plan Profesional de Empresa Prueba, período diciembre de 2026. Gracias.");
    const fallido = correosA("ana@prueba.test", "No pudimos cobrar tu plan");
    expect(fallido).toHaveLength(1);
    expect(fallido[0].texto).toContain("No pudimos cobrar el plan Profesional de Empresa Prueba: el pago fue devuelto o desconocido.");
    const operador = correosA("operador@prueba.test", "Pago devuelto");
    expect(operador).toHaveLength(1);
    expect(operador[0].texto).toContain(`El pago de $35.581 de Empresa Prueba fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala en la consola: ${APP}/plataforma.`);
    for (const m of correos) expect(`${m.asunto}\n${m.texto}\n${m.html}`).not.toContain("plan Inicial");
    expect(correos.filter((m) => m.para === "beto@prueba.test" || m.para === "lia@prueba.test")).toEqual([]);
    expect(llamadas.length).toBeGreaterThan(0);
    for (const c of llamadas) expect(c.url.startsWith(`${MP}/`), c.url).toBe(true);
  });

  it("C11 · un pago que no calza se registra y avisa a los operadores", async () => {
    const w = await crearMundo();
    await hastaSegundoEnlace(w);
    vi.setSystemTime(Date.parse(T1));
    const copia = await subDe(w);
    registrarCuota("PAGO-9", "pre-1", 35581, "approved", T1);
    expect((await notificar(w, "PAGO-9")).status).toBe(200);
    expect(await subDe(w)).toEqual(copia);
    expect(copia.estado).toBe("prueba");
    const cobros = await cobrosDe(w);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "pagado", monto: "35581", idExterno: "PAGO-9" });
    expect(await idsEventos(w)).toContain("mercadopago:PAGO-9");
    expect(await avisosDe(w, "pago_recibido")).toHaveLength(0);
    const operador = correosA("operador@prueba.test", "Pago sin plan asociado");
    expect(operador).toHaveLength(1);
    expect(operador[0].texto).toContain(`Empresa Prueba pagó $35.581 y el pago no corresponde a ningún plan pedido. Revísalo en la consola: ${APP}/plataforma.`);
    expect(correos.filter((m) => m.asunto === "Recibimos tu pago")).toEqual([]);
  });

  it("C12 · solo un admin contrata, cambia o cancela, y la anulación no corre para otro rol", async () => {
    const w = await crearMundo();
    expect((await contratar(w, "inicial")).status).toBe(200);
    const copia = await subDe(w);
    expect(intentoDe(copia, "pre-1")).toBeDefined();
    const cookies = { beto: await sesion(w, "beto"), lia: await sesion(w, "lia") };
    llamadas = [];
    const acciones: Array<[string, unknown]> = [
      ["account/subscribe", { planId: "profesional" }],
      ["account/change-plan", { planId: "profesional" }],
      ["account/cancel", undefined],
    ];
    for (const [ruta, body] of acciones) {
      for (const [quien, cookie, status, error] of [
        ["beto", cookies.beto, 403, SIN_ROL],
        ["lia", cookies.lia, 403, SIN_ROL],
        ["sin cookie", undefined, 401, SIN_SESION],
      ] as const) {
        const res = await llamar(w.h, "POST", ruta, { cookie, body });
        expect(res.status, `${quien} ${ruta}`).toBe(status);
        expect((await res.json()).error, `${quien} ${ruta}`).toBe(error);
      }
    }
    expect(llamadas).toEqual([]);
    expect(await subDe(w)).toEqual(copia);
    // gemelo: la misma acción de un admin sí anula el intento anterior
    expect((await contratar(w, "profesional")).status).toBe(200);
    expect(puts().map((c) => c.url)).toEqual([`${MP}/preapproval/pre-1`]);
  });

  it("C13 · rutas sin sesión: salud, tareas, notificación y archivos", async () => {
    const w = await crearMundo();
    await base(w);
    const salud = await llamar(w.h, "GET", "health");
    expect(salud.status).toBe(200);
    expect((await salud.json()).ok).toBe(true);
    const sinLlave = await llamar(w.h, "POST", "plataforma/tareas");
    expect(sinLlave.status).toBe(401);
    expect(await sinLlave.json()).toEqual({ error: "No autorizado" });

    llamadas = [];
    const notificacion = `cobro/mercadopago/notificacion?data.id=PAGO-2&type=${TIPO_PAGO}`;
    const malFirmada = { "x-signature": "ts=1,v1=00", "x-request-id": "req-1" };
    const sinFirma = await llamar(w.h, "POST", notificacion, { cabeceras: malFirmada, body: {} });
    expect(sinFirma.status).toBe(401);
    expect((await sinFirma.json()).error).toBe("La notificación no trae una firma válida");

    /** Un `POST` sin `content-length` cuyo cuerpo llega en `trozos` de `bytes` */
    const enTrozos = (ruta: string, trozos: number, bytes: number, cabeceras: Record<string, string> = {}) => {
      let enviados = 0;
      const flujo = new ReadableStream<Uint8Array>({
        pull(c) {
          if (enviados++ < trozos) c.enqueue(new Uint8Array(bytes).fill(97));
          else c.close();
        },
      });
      return new Request(`http://localhost/api/${ruta}`, { method: "POST", headers: cabeceras, body: flujo, duplex: "half" } as RequestInit);
    };
    const grande = enTrozos(notificacion, 5, 14_000, malFirmada);
    expect(grande.headers.get("content-length")).toBeNull();
    const d = await enviar(w.h, grande, "cobro/mercadopago/notificacion");
    expect(d.status).toBe(413);
    expect((await d.json()).error).toBe("La notificación es demasiado grande");

    const archivo = enTrozos("jobs/job-x/files", 64, 65_536, { "content-type": "multipart/form-data; boundary=x" });
    expect(archivo.headers.get("content-length")).toBeNull();
    const e = await enviar(w.h, archivo, "jobs/job-x/files");
    expect(e.status).toBe(401);
    expect((await e.json()).error).toBe(SIN_SESION);
    expect(archivo.bodyUsed).toBe(false);

    expect(llamadas).toEqual([]);
    expect(await idsEventos(w)).toEqual(["mercadopago:PAGO-2"]);
  });
});
