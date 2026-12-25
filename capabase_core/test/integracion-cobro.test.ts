/**
 * INT-1 · integración de la tanda B, bloques 1 a 4 juntos (cobro, mora, cancelación, cobro manual con factura, permisos
 * de las rutas nuevas, tareas programadas). Todo inventado (RO-86): la base es un `MemoryStore`, Mercado Pago es un
 * `fetch` simulado, el correo es un doble de `Correo.enviar` y nunca hay red ni envío real.
 *
 * El comando de C8 (`pnpm --filter @capabase/core exec vitest run aislamiento integracion-consola`) y los de C15 se miden
 * por comandos (ver 02-pruebas.md): una prueba no se lanza a sí misma.
 *
 * Una sesión dura 14 días y el reloj de estos casos avanza semanas: `sesion()` entra otra vez (el mismo correo y la misma
 * clave de «cookie A1/B1/L1» de la spec) cuando la cookie guardada ya tiene más de 5 días de reloj simulado.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHmac } from "node:crypto";
import { promises as fs, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import { POR_CONFIRMAR_MP } from "../src/cobro/mercadopago";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const T0 = Date.parse("2026-12-01T12:00:00.000Z");
const T1 = "2026-12-05T15:00:00.000Z";
const HORA = 3_600_000;
const DIA = 86_400_000;
const IP = "198.51.100.9";
const MP = "https://mp.prueba.test";
const APP = "https://app.prueba.test";
const CRON = "cron-prueba-0000-0000";
const SECRETO_MP = "secreto-falso-de-prueba";
const TIPO_PAGO = "subscription_authorized_payment";
const PDF = "%PDF-1.4\n% factura de prueba\n";
const SIN_ROL = "Tu rol no permite esta acción";
const SIN_SESION = "Tu sesión terminó. Vuelve a entrar.";
const YA_CONTRATADO = "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.";
const INSTRUCCIONES = { tipo: "instrucciones", texto: "Te contactaremos para coordinar el pago." };
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;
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
interface Entrada {
  tarea: string;
  frecuencia: string;
  estado: string;
  detalle?: any;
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
/** Los cobros que Mercado Pago conoce, y los que ya se notificaron (los que devuelve su búsqueda) */
let cobrosMP = new Map<string, { estado: "pagado" | "rechazado"; monto: number; fecha: string }>();
let visibles: string[] = [];
const sesiones = new Map<string, { cookie: string; en: number }>();

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; bearer?: string; form?: FormData; cabeceras?: Record<string, string> } = {}) {
  const [camino, consulta] = ruta.split("?");
  const conCuerpo = init.body !== undefined && metodo !== "GET";
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(conCuerpo ? { "Content-Type": "application/json" } : {}),
      ...(init.cabeceras ?? {}),
    },
    body: init.form ?? (conCuerpo ? JSON.stringify(init.body) : undefined),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

// ───────────── Mercado Pago simulado ─────────────
/** La cuota con la forma real de `/authorized_payments`: `status` de la cuota y el resultado en `payment` */
function cobroMP(id: string) {
  const c = cobrosMP.get(id)!;
  const pagado = c.estado === "pagado";
  return {
    id,
    type: "scheduled",
    date_created: c.fecha,
    last_modified: c.fecha,
    preapproval_id: "pre-1",
    external_reference: orgActual,
    currency_id: "CLP",
    transaction_amount: c.monto,
    debit_date: c.fecha,
    retry_attempt: 0,
    status: "processed",
    summarized: "pending",
    payment: { id: 19951521071, status: pagado ? "approved" : "rejected", status_detail: pagado ? "accredited" : "cc_rejected_insufficient_amount" },
  };
}
function instalarFetch() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
      const url = String(entrada);
      const metodo = (init.method ?? "GET").toUpperCase();
      llamadas.push({ metodo, url, cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
      const ok = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { "content-type": "application/json" } });
      if (!url.startsWith(`${MP}/`)) return new Response("{}", { status: 404 });
      const ruta = url.slice(MP.length);
      const pre = { id: "pre-1", status: "authorized", external_reference: orgActual };
      if (metodo === "POST" && ruta === "/preapproval") return ok({ id: "pre-1", init_point: `${MP}/pagar/pre-1` }, 201);
      if (metodo === "PUT" && ruta === "/preapproval/pre-1") return ok({});
      if (metodo === "GET" && ruta === "/preapproval/pre-1") return ok(pre);
      if (metodo === "GET" && ruta === `/preapproval/search?external_reference=${orgActual}`) return ok({ results: [pre] });
      if (metodo === "GET" && ruta === POR_CONFIRMAR_MP.busquedaCobros.replace("{id}", "pre-1")) return ok({ results: visibles.map(cobroMP) });
      const prefijo = POR_CONFIRMAR_MP.consultaCobro.replace("{id}", "");
      if (metodo === "GET" && ruta.startsWith(prefijo)) {
        const id = decodeURIComponent(ruta.slice(prefijo.length));
        return cobrosMP.has(id) ? ok(cobroMP(id)) : new Response("{}", { status: 404 });
      }
      return new Response("{}", { status: 404 });
    }),
  );
}
const registrarCobroMP = (id: string, estado: "pagado" | "rechazado", monto: number, fecha: string) => void cobrosMP.set(id, { estado, monto, fecha });

function firma(dataId: string) {
  const req = "req-1";
  const ts = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", SECRETO_MP).update(`id:${dataId.toLowerCase()};request-id:${req};ts:${ts};`).digest("hex");
  return { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": req };
}
/** «Notificación de X»: sin cookie, con la firma válida calculada con el reloj del momento */
function notificar(w: Mundo, id: string) {
  if (cobrosMP.has(id) && !visibles.includes(id)) visibles.push(id);
  return llamar(w.h, "POST", `cobro/mercadopago/notificacion?data.id=${id}&type=${TIPO_PAGO}`, { cabeceras: firma(id) });
}

// ───────────── el mundo ─────────────
function entorno(mp: boolean) {
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_COBRO", mp ? "mercadopago" : "");
  vi.stubEnv("MP_ACCESS_TOKEN", mp ? "token-falso-de-prueba" : "");
  vi.stubEnv("MP_WEBHOOK_SECRET", mp ? SECRETO_MP : "");
  vi.stubEnv("MP_API_URL", mp ? MP : "");
  vi.stubEnv("CAPABASE_CRON_SECRET", CRON);
  for (const k of ["CAPABASE_DIAS_GRACIA", "CAPABASE_DIAS_PRUEBA", "CAPABASE_PLAN_PRUEBA", "CAPABASE_COBRO_INSTRUCCIONES", "CAPABASE_OPERADOR_IPS"]) vi.stubEnv(k, "");
}

async function crearMundo(mp: boolean, o: { sinPerfil?: boolean } = {}): Promise<Mundo> {
  entorno(mp);
  llamadas = [];
  correos = [];
  cobrosMP = new Map();
  visibles = [];
  orgActual = "";
  sesiones.clear();
  instalarFetch();
  vi.setSystemTime(T0);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "int-cobro-"));
  dirs.push(dir);
  const uno = path.join(dir, "muestra-uno.txt");
  const dos = path.join(dir, "muestra-dos.txt");
  await fs.writeFile(uno, "Nombre: Cliente Prueba");
  await fs.writeFile(dos, "Documento de muestra 2");
  const pack = {
    id: "demo",
    name: "Demo",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
    documentTypes: [],
    fields: [],
    catalogs: [{ id: "proyectos", name: "Proyectos", singular: "Proyecto", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }], seed: [{ nombre: "Proyecto semilla" }] }],
    templates: [{ id: "tpl-muestra", name: "Plantilla muestra", description: "", category: "", mode: "dynamic", review: "optional", requires: [{ catalog: "proyectos", label: "Proyecto" }] }],
    muestras: { templateId: "tpl-muestra", files: [uno, dos] },
  } as unknown as Pack;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const correo = { proveedor: "brevo", enviar: vi.fn(async (m: Msg) => void correos.push({ para: m.para, asunto: m.asunto, texto: m.texto, html: m.html })) } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("profesional", (x) => void (x.precioMensual = "29900"));
  await planes.update("inicial", (x) => void (x.precioMensual = "19900"));
  await planes.update("empresa", (x) => void (x.precioMensual = ""));
  // RF-57: los precios son netos; lo que se pide, se paga y se anota es el total con 19 % (19900 → 23681 · 29900 → 35581)
  const h = createHandlers(app);
  const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana", email: "ana@prueba.test", password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  const orgId = j.org.id as string;
  orgActual = orgId;
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  sesiones.set("ana", { cookie: cookieDe(res), en: Date.now() });
  if (!o.sinPerfil) {
    const perfil = await llamar(h, "PUT", "account/billing-profile", { cookie: cookieDe(res), body: PERFIL });
    expect(perfil.status).toBe(200);
  }
  for (const [id, email, name, role] of [
    ["u_beto", "beto@prueba.test", "Beto", "editor"],
    ["u_lia", "lia@prueba.test", "Lía", "lector"],
  ]) {
    await store.collection<Ent>("users").insert({ id, orgId, email, name, role, passwordHash: await hashPassword("secreta456"), createdAt: new Date(T0).toISOString(), correoVerificado: true } as never);
  }
  return { app, h, store, orgId };
}

const CLAVES: Record<string, [string, string]> = { ana: ["ana@prueba.test", "secreta123"], beto: ["beto@prueba.test", "secreta456"], lia: ["lia@prueba.test", "secreta456"] };
async function sesion(w: Mundo, quien: "ana" | "beto" | "lia"): Promise<string> {
  const c = sesiones.get(quien);
  if (c && Math.abs(Date.now() - c.en) < 5 * DIA) return c.cookie;
  const [email, password] = CLAVES[quien];
  const res = await llamar(w.h, "POST", "auth/login", { body: { email, password } });
  expect(res.status).toBe(200);
  const cookie = cookieDe(res);
  sesiones.set(quien, { cookie, en: Date.now() });
  return cookie;
}
/** Sin cierre por inactividad (RF-52): estos recorridos reutilizan la cookie con el reloj horas o días después */
const sinCierrePorInactividad = (w: Mundo) => w.store.collection<Ent>("orgs").update(w.orgId, (o) => void (o.settings = { ...(o.settings as object), inactividadMinutos: 0 }));
const entrarOp = (w: Mundo) => entrarComoOperador(w.app, w.h, { email: "operador@prueba.test", nombre: "Operador Prueba" });

const avisosDe = async (w: Mundo, evento?: string) => (await w.store.paraEmpresa(w.orgId).collection<Ent>("avisos").find()).filter((a) => !evento || a.evento === evento);
const subDe = async (w: Mundo) => (await w.store.paraEmpresa(w.orgId).collection<Ent>("suscripciones").find())[0];
const cobrosDe = (w: Mundo) => w.store.paraEmpresa(w.orgId).collection<Ent>("cobros").find();
const eventosCobro = (w: Mundo) => w.store.collection<Ent>("eventos_cobro").find();
const trabajosDe = (w: Mundo) => w.store.paraEmpresa(w.orgId).collection<Ent>("jobs").find();
const putsMP = () => llamadas.filter((c) => c.metodo === "PUT");

/** «Tareas en t»: reloj en t y `POST plataforma/tareas` con el Bearer del secreto; el reloj queda en t */
async function tareas(w: Mundo, iso: string): Promise<Entrada[]> {
  vi.setSystemTime(Date.parse(iso));
  const res = await llamar(w.h, "POST", "plataforma/tareas", { bearer: CRON });
  expect(res.status).toBe(200);
  return ((await res.json()) as { tareas: Entrada[] }).tareas;
}
const entradaDe = (r: Entrada[], nombre: string) => r.find((e) => e.tarea === nombre)!;
const json = async (res: Response) => (await res.json()) as any;

// ───────────── recorridos que comparten varios casos ─────────────
/** Estado final de C1: Ana contrató el plan Profesional con Mercado Pago y volvió a la app */
async function hastaC1(w: Mundo) {
  const res = await llamar(w.h, "POST", "account/subscribe", { cookie: await sesion(w, "ana"), body: { planId: "profesional" } });
  expect(res.status).toBe(200);
  return res;
}
/** Estado final de C2: el pago `PAGO-1` ya aplicado por la notificación */
async function hastaC2(w: Mundo) {
  await hastaC1(w);
  vi.setSystemTime(Date.parse(T1));
  registrarCobroMP("PAGO-1", "pagado", 35581, "2026-12-05T15:00:00Z");
  expect((await notificar(w, "PAGO-1")).status).toBe(200);
}
/** Estado final de C5: del fin de la prueba al pago manual con factura */
async function hastaC5(w: Mundo) {
  const primera = await tareas(w, "2026-12-12T12:00:00.000Z");
  const avisosPrevios = (await avisosDe(w, "prueba_por_terminar")).length;
  const segunda = await tareas(w, "2026-12-16T12:00:00.000Z");
  const susTrasPrueba = await subDe(w);
  const op = await entrarOp(w);
  const sub = await llamar(w.h, "POST", "account/subscribe", { cookie: await sesion(w, "ana"), body: { planId: "profesional" } });
  const pago = await llamar(w.h, "POST", `plataforma/orgs/${w.orgId}/payments`, { cookie: op.cookie, body: { monto: "45000", fecha: "2026-12-16", medio: "transferencia", periodo: "2026-12", motivo: "Transferencia recibida" } });
  const cobroId = (await json(pago.clone())).id as string;
  const form = new FormData();
  form.set("folio", "F-1001");
  form.set("file", new File([PDF], "factura.pdf", { type: "application/pdf" }));
  const factura = await llamar(w.h, "PUT", `plataforma/payments/${cobroId}/invoice`, { cookie: op.cookie, form });
  return { op, sub, pago, factura, cobroId, primera, segunda, avisosPrevios, susTrasPrueba };
}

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

describe("INT-1 · integración del cobro (bloques 1 a 4)", () => {
  it("C1 · contratar con Mercado Pago lleva al pago y la vuelta regresa a la app sin activar", async () => {
    const w = await crearMundo(true);
    const ana = await sesion(w, "ana");
    const res = await hastaC1(w);
    expect(await res.json()).toEqual({ tipo: "redirigir", url: `${MP}/pagar/pre-1` });
    const posts = llamadas.filter((c) => c.metodo === "POST" && c.url === `${MP}/preapproval`);
    expect(posts).toHaveLength(1);
    const cuerpo = posts[0].cuerpo;
    expect(cuerpo.payer_email).toBe("facturas@prueba.test");
    expect(cuerpo.external_reference).toBe(w.orgId);
    expect(cuerpo.reason).toBe("Producto Prueba · plan Profesional");
    expect(cuerpo.auto_recurring.transaction_amount).toBe(35581);
    expect(cuerpo.back_url).toBe(`${APP}/api/cobro/mercadopago/vuelta`);

    const camino = new URL(cuerpo.back_url).pathname.replace(/^\/api\//, "");
    const vuelta = await llamar(w.h, "GET", `${camino}?${POR_CONFIRMAR_MP.parametroVuelta}=pre-1`);
    expect(vuelta.status).toBe(303);
    expect(vuelta.headers.get("location")).toBe(`${APP}/configuracion/plan?pago=confirmando`);

    const sub = await subDe(w);
    expect(sub.estado).toBe("prueba");
    expect(sub.planId).toBe("profesional");
    expect(sub.planProximo).toBeUndefined();
    const cuenta = await json(await llamar(w.h, "GET", "account", { cookie: ana }));
    expect(cuenta.estado).toBe("prueba");
    expect(cuenta.cancelarAlFinal).toBe(false);
    expect("planProximo" in cuenta).toBe(false);
    const pagos = await llamar(w.h, "GET", "account/payments", { cookie: ana });
    expect(pagos.status).toBe(200);
    expect(await pagos.json()).toEqual({ items: [] });
    expect(await avisosDe(w, "operador_pago_manual")).toHaveLength(0);
  });

  it("C2 · el pago llega por notificación, por la tarea y por la consola y se aplica una vez", async () => {
    const w = await crearMundo(true);
    await sinCierrePorInactividad(w);
    await hastaC2(w);
    expect((await notificar(w, "PAGO-1")).status).toBe(200);
    const corrida = await tareas(w, T1);
    expect(entradaDe(corrida, "cobros").estado).toBe("corrida");
    const op = await entrarOp(w);
    const sync = await llamar(w.h, "POST", `plataforma/orgs/${w.orgId}/sync`, { cookie: op.cookie, body: { motivo: "Revisión de prueba" } });
    expect(sync.status).toBe(200);
    const bitacora = await w.store.collection<Ent>("bitacora_plataforma").find();
    expect(bitacora.at(-1)!.accion).toBe("sync");
    expect(bitacora.at(-1)!.detalle).toBe("mercadopago: 0 eventos nuevos");

    const eventos = await eventosCobro(w);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].id).toBe("mercadopago:PAGO-1");
    const cobros = await cobrosDe(w);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "pagado", proveedor: "mercadopago", monto: "35581", periodo: "2026-12" });
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", proveedor: "mercadopago", periodoInicio: "2026-12-05T15:00:00.000Z", periodoFin: "2027-01-05T15:00:00.000Z" });
    const ana = await sesion(w, "ana");
    const cuenta = await json(await llamar(w.h, "GET", "account", { cookie: ana }));
    expect(cuenta.estado).toBe("activa");
    expect(cuenta.plan.id).toBe("profesional");
    const pagos = await json(await llamar(w.h, "GET", "account/payments", { cookie: ana }));
    expect(pagos.items).toHaveLength(1);
    expect(pagos.items[0]).toMatchObject({ periodo: "2026-12", monto: "35581", estado: "pagado" });
    expect("folio" in pagos.items[0]).toBe(false);
    const recibidos = await avisosDe(w, "pago_recibido");
    expect(recibidos).toHaveLength(2);
    expect(recibidos.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    for (const a of recibidos) expect(a.cuerpo).toBe("Recibimos el pago de $35.581 por el plan Profesional de Empresa Prueba, período diciembre de 2026. Gracias.");
  });

  it("C3 · cambio de plan, mora por tareas, suspensión por impago y reactivación", async () => {
    const w = await crearMundo(true);
    await sinCierrePorInactividad(w);
    await hastaC2(w);
    const ana = await sesion(w, "ana");
    // (a) cambio de plan: el plan nuevo rige desde el próximo período
    vi.setSystemTime(Date.parse(T1) + HORA);
    const desde = llamadas.length;
    const cambio = await llamar(w.h, "POST", "account/change-plan", { cookie: ana, body: { planId: "inicial" } });
    expect(cambio.status).toBe(200);
    expect(await cambio.json()).toEqual({ ok: true });
    const puts = putsMP();
    expect(puts).toHaveLength(1);
    expect(puts[0].url).toBe(`${MP}/preapproval/pre-1`);
    expect(puts[0].cuerpo.auto_recurring.transaction_amount).toBe(23681);
    // #63 RF-24: con la suscripción pagada guardada no se busca antes de cambiarla
    expect(llamadas.slice(desde, llamadas.indexOf(puts[0])).filter((l) => l.url.includes("/preapproval/search"))).toEqual([]);
    expect(await subDe(w)).toMatchObject({ planId: "profesional", planProximo: "inicial" });

    // (b) el cobro del período nuevo se rechaza
    vi.setSystemTime(Date.parse("2027-01-05T16:00:00.000Z"));
    registrarCobroMP("PAGO-2", "rechazado", 23681, "2027-01-05T16:00:00Z");
    expect((await notificar(w, "PAGO-2")).status).toBe(200);
    expect(await subDe(w)).toMatchObject({ estado: "pago_pendiente", morosaDesde: "2027-01-05T16:00:00.000Z" });
    const dia0 = await avisosDe(w, "pago_fallido");
    expect(dia0).toHaveLength(2);
    for (const a of dia0) {
      expect(a.cuerpo).toContain("No pudimos cobrar el plan Inicial de Empresa Prueba:");
      expect(a.cuerpo).toContain(`${APP}/configuracion/plan antes del 15 de enero de 2027`);
    }

    // (c) mora de los días 3 y 7 y suspensión por impago, con las tareas
    await tareas(w, "2027-01-08T16:00:00.000Z");
    expect(await avisosDe(w, "pago_fallido")).toHaveLength(4);
    await tareas(w, "2027-01-12T16:00:00.000Z");
    expect(await avisosDe(w, "pago_fallido")).toHaveLength(6);
    await tareas(w, "2027-01-15T16:00:00.000Z");
    expect(await avisosDe(w, "pago_fallido")).toHaveLength(6);
    expect(await subDe(w)).toMatchObject({ estado: "suspendida", suspendidaPor: "impago" });
    const suspendidas = await avisosDe(w, "cuenta_suspendida");
    expect(suspendidas).toHaveLength(2);
    expect(suspendidas.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    for (const a of suspendidas) expect(a.cuerpo).toContain("quedó suspendida (falta de pago)");
    const cuenta = await json(await llamar(w.h, "GET", "account", { cookie: await sesion(w, "ana") }));
    expect(cuenta).toMatchObject({ estado: "suspendida", motivoSuspension: "impago" });
    expect(cuenta.planProximo.id).toBe("inicial");
    const muestra = await llamar(w.h, "POST", "onboarding/sample-job", { cookie: await sesion(w, "ana") });
    expect(muestra.status).toBe(402);
    expect((await json(muestra)).code).toBe("cuenta_suspendida");
    const pagosSusp = await llamar(w.h, "GET", "account/payments", { cookie: await sesion(w, "ana") });
    expect(pagosSusp.status).toBe(200);
    expect((await json(pagosSusp)).items).toHaveLength(1);

    // (d) el pago reactiva la cuenta y hace entrar el plan próximo
    vi.setSystemTime(Date.parse("2027-01-16T16:00:00.000Z"));
    registrarCobroMP("PAGO-3", "pagado", 23681, "2027-01-16T16:00:00Z");
    expect((await notificar(w, "PAGO-3")).status).toBe(200);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", planId: "inicial", periodoInicio: "2027-01-16T16:00:00.000Z", periodoFin: "2027-02-16T16:00:00.000Z" });
    expect(sub.planProximo).toBeUndefined();
    expect(sub.morosaDesde).toBeUndefined();
    expect(sub.suspendidaPor).toBeUndefined();
    const ana2 = await sesion(w, "ana");
    const cuenta2 = await json(await llamar(w.h, "GET", "account", { cookie: ana2 }));
    expect(cuenta2.estado).toBe("activa");
    expect(cuenta2.plan.id).toBe("inicial");
    expect("planProximo" in cuenta2).toBe(false);
    const pagos = await json(await llamar(w.h, "GET", "account/payments", { cookie: ana2 }));
    expect(pagos.items.map((p: Ent) => p.periodo)).toEqual(["2027-01", "2026-12"]);
    expect(pagos.items.map((p: Ent) => p.monto)).toEqual(["23681", "35581"]);
    expect(await avisosDe(w, "cuenta_reactivada")).toHaveLength(2);
    const recibidos = await avisosDe(w, "pago_recibido");
    expect(recibidos).toHaveLength(4);
    expect(recibidos.filter((a) => a.cuerpo === "Recibimos el pago de $23.681 por el plan Inicial de Empresa Prueba, período enero de 2027. Gracias.")).toHaveLength(2);
    expect(await avisosDe(w, "cuenta_suspendida")).toHaveLength(2);
    expect((await eventosCobro(w)).map((e) => e.id).sort()).toEqual(["mercadopago:PAGO-1", "mercadopago:PAGO-2:rechazado", "mercadopago:PAGO-3"]);
  });

  it("C4 · cancelar, reanudar y el cierre al fin del período", async () => {
    const w = await crearMundo(true);
    await sinCierrePorInactividad(w);
    await hastaC2(w);
    const ana = await sesion(w, "ana");
    vi.setSystemTime(Date.parse(T1) + HORA);
    for (const ruta of ["account/cancel", "account/resume", "account/cancel"]) expect((await llamar(w.h, "POST", ruta, { cookie: ana })).status).toBe(200);
    await tareas(w, "2027-01-06T15:00:00.000Z");
    expect(putsMP().map((p) => p.cuerpo.status)).toEqual(["paused", "authorized", "paused", "canceled"]);
    await tareas(w, "2027-01-07T15:00:00.000Z");
    expect(putsMP()).toHaveLength(4);

    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    expect(sub.cancelarAlFinal).toBeUndefined();
    expect(sub.planProximo).toBeUndefined();
    expect(sub.morosaDesde).toBeUndefined();
    expect(await avisosDe(w, "pago_fallido")).toHaveLength(0);
    const suspendidas = await avisosDe(w, "cuenta_suspendida");
    expect(suspendidas).toHaveLength(2);
    for (const a of suspendidas) {
      expect(a.cuerpo).toContain("quedó suspendida (plan cancelado)");
      expect(a.cuerpo).toContain(`${APP}/configuracion/plan`);
    }
    const ana2 = await sesion(w, "ana");
    const cuenta = await json(await llamar(w.h, "GET", "account", { cookie: ana2 }));
    expect(cuenta).toMatchObject({ estado: "suspendida", motivoSuspension: "cancelacion", cancelarAlFinal: false });
    expect((await json(await llamar(w.h, "GET", "account/payments", { cookie: ana2 }))).items).toHaveLength(1);
    const contratar = await llamar(w.h, "POST", "account/subscribe", { cookie: ana2, body: { planId: "profesional" } });
    expect(contratar.status).toBe(200);
    expect((await json(contratar)).tipo).toBe("redirigir");
  });

  it("C5 · del fin de la prueba al pago manual con factura", async () => {
    const w = await crearMundo(false);
    const { op, sub, pago, factura, cobroId, primera, segunda, avisosPrevios, susTrasPrueba } = await hastaC5(w);
    // primera corrida: solo el aviso previo; la segunda cierra la prueba
    expect(entradaDe(primera, "prueba").estado).toBe("corrida");
    expect(avisosPrevios).toBe(2);
    expect(entradaDe(segunda, "prueba")).toMatchObject({ estado: "corrida", detalle: { suspendidas: 1 } });
    expect(susTrasPrueba).toMatchObject({ estado: "suspendida", suspendidaPor: "fin_prueba" });
    expect(await avisosDe(w, "prueba_terminada")).toHaveLength(2);
    expect(sub.status).toBe(200);
    expect(await sub.json()).toEqual(INSTRUCCIONES);
    const pedidos = correos.filter((c) => c.asunto === "Pedido de plan con pago manual");
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].para).toBe("operador@prueba.test");
    expect(pedidos[0].texto).toContain("Empresa Prueba pidió el plan Profesional.");
    expect(pedidos[0].texto).toContain(`${APP}/plataforma`);
    const avisoOp = await avisosDe(w, "operador_pago_manual");
    expect(avisoOp).toHaveLength(1);
    expect(avisoOp[0].operadorId).toBe(op.id);
    expect(JSON.stringify(avisoOp[0])).not.toContain("operador@prueba.test");
    expect(pago.status).toBe(201);
    expect(factura.status).toBe(200);

    const susFinal = await subDe(w);
    expect(susFinal).toMatchObject({ estado: "activa", proveedor: "manual", periodoInicio: "2026-12-16T12:00:00.000Z", periodoFin: "2027-01-16T12:00:00.000Z" });
    const ana = await sesion(w, "ana");
    const cuenta = await json(await llamar(w.h, "GET", "account", { cookie: ana }));
    expect(cuenta.estado).toBe("activa");
    expect("motivoSuspension" in cuenta).toBe(false);
    expect((await llamar(w.h, "POST", "onboarding/sample-job", { cookie: ana })).status).toBe(201);
    expect((await eventosCobro(w)).map((e) => e.id)).toContain(`manual:${cobroId}`);
    expect(await cobrosDe(w)).toHaveLength(1);
    const pagos = await json(await llamar(w.h, "GET", "account/payments", { cookie: ana }));
    expect(pagos.items).toHaveLength(1);
    expect(pagos.items[0]).toMatchObject({ monto: "45000", periodo: "2026-12", estado: "pagado", folio: "F-1001" });
    const descarga = await llamar(w.h, "GET", `account/payments/${cobroId}/invoice`, { cookie: ana });
    expect(descarga.status).toBe(200);
    expect(descarga.headers.get("content-type")).toBe("application/pdf");
    expect(Buffer.from(await descarga.arrayBuffer()).equals(Buffer.from(PDF))).toBe(true);
    const recibidos = await avisosDe(w, "pago_recibido");
    expect(recibidos).toHaveLength(2);
    for (const a of recibidos) expect(a.cuerpo).toBe("Recibimos el pago de $45.000 por el plan Profesional de Empresa Prueba, período diciembre de 2026. Gracias.");
    expect(await avisosDe(w, "cuenta_reactivada")).toHaveLength(0);
    expect(await avisosDe(w, "cuenta_suspendida")).toHaveLength(0);
  });

  it("C6 · lo que ve y hace cada rol en las rutas de la tanda", async () => {
    const w = await crearMundo(false);
    const { op, cobroId } = await hastaC5(w);
    const beto = await sesion(w, "beto");
    const lia = await sesion(w, "lia");
    const ana = await sesion(w, "ana");
    const imp = await llamar(w.h, "POST", `plataforma/orgs/${w.orgId}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisar el plan" } });
    expect(imp.status).toBe(200);
    const soporte = cookieDe(imp);

    // [método, ruta, cuerpo, Ana, Beto, Lía, S, sin sesión]
    const FILAS: Array<[string, string, unknown, number, number, number, number, number]> = [
      ["GET", "account/billing-profile", undefined, 200, 403, 403, 403, 401],
      ["PUT", "account/billing-profile", PERFIL, 200, 403, 403, 403, 401],
      ["POST", "account/subscribe", { planId: "inicial" }, 409, 403, 403, 403, 401],
      ["GET", "account/payments", undefined, 200, 403, 403, 403, 401],
      ["GET", `account/payments/${cobroId}/invoice`, undefined, 200, 403, 403, 403, 401],
      ["POST", "account/change-plan", { planId: "inicial" }, 200, 403, 403, 403, 401],
      ["POST", "account/cancel", undefined, 200, 403, 403, 403, 401],
      ["POST", "account/resume", undefined, 200, 403, 403, 403, 401],
      ["GET", "onboarding", undefined, 200, 200, 200, 200, 401],
      ["POST", "onboarding/skip", { paso: "equipo" }, 200, 403, 403, 403, 401],
      ["POST", "onboarding/hide", undefined, 200, 403, 403, 403, 401],
      ["POST", "onboarding/sample-job", undefined, 201, 201, 403, 403, 401],
    ];
    const textoDe = async (res: Response, esperado: number): Promise<void> => {
      const cuerpo = res.headers.get("content-type")?.includes("json") ? await res.json() : null;
      if (esperado === 403) expect(cuerpo.error).toBe(SIN_ROL);
      if (esperado === 401) expect(cuerpo.error).toBe(SIN_SESION);
    };
    const antes = { sub: await subDe(w), org: await w.store.collection<Ent>("orgs").get(w.orgId), correos: correos.length, trabajos: (await trabajosDe(w)).length };
    const quienes: Array<[string, string | undefined, number]> = [
      ["Beto", beto, 4],
      ["Lía", lia, 5],
      ["S", soporte, 6],
      ["sin sesión", undefined, 7],
    ];
    for (const [nombre, cookie, col] of quienes) {
      for (const f of FILAS) {
        const res = await llamar(w.h, f[0], f[1], { cookie, body: f[2] });
        expect(res.status, `${nombre} · ${f[0]} ${f[1]}`).toBe(f[col] as number);
        await textoDe(res, f[col] as number);
      }
    }
    expect(await subDe(w)).toEqual(antes.sub);
    const org = await w.store.collection<Ent>("orgs").get(w.orgId);
    expect(org!.perfilFacturacion).toEqual(antes.org!.perfilFacturacion);
    expect(org!.bienvenida).toEqual(antes.org!.bienvenida);
    expect(correos).toHaveLength(antes.correos);
    expect(await trabajosDe(w)).toHaveLength(antes.trabajos + 1);

    for (const f of FILAS) {
      const res = await llamar(w.h, f[0], f[1], { cookie: ana, body: f[2] });
      expect(res.status, `Ana · ${f[0]} ${f[1]}`).toBe(f[3]);
      if (f[3] === 409) expect((await res.json()).error).toBe(YA_CONTRATADO);
    }
  });

  it("C7 · con la cuenta suspendida por impago", async () => {
    const w = await crearMundo(false);
    const { cobroId } = await hastaC5(w);
    await w.store.paraEmpresa(w.orgId).collection<Ent>("suscripciones").update(`sus_${w.orgId}`, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "impago";
      s.morosaDesde = "2026-12-20T12:00:00.000Z";
    });
    const ana = await sesion(w, "ana");
    const paso = async (metodo: string, ruta: string, body?: unknown) => llamar(w.h, metodo, ruta, { cookie: ana, body });
    const ocho: Array<[string, string, unknown]> = [
      ["GET", "account/billing-profile", undefined],
      ["PUT", "account/billing-profile", PERFIL],
      ["POST", "account/subscribe", { planId: "profesional" }],
      ["GET", "account/payments", undefined],
      ["GET", `account/payments/${cobroId}/invoice`, undefined],
      ["GET", "onboarding", undefined],
      ["POST", "onboarding/skip", { paso: "equipo" }],
      ["POST", "onboarding/hide", undefined],
    ];
    for (const [m, r, b] of ocho) expect((await paso(m, r, b)).status, `${m} ${r}`).toBe(200);
    const cambio = await paso("POST", "account/change-plan", { planId: "inicial" });
    expect(cambio.status).toBe(409);
    expect((await json(cambio)).error).toBe("Tu cuenta no tiene un plan en curso");
    const cancelar = await paso("POST", "account/cancel");
    expect(cancelar.status).toBe(409);
    expect((await json(cancelar)).error).toBe("Tu cuenta no tiene un plan en curso");
    const reanudar = await paso("POST", "account/resume");
    expect(reanudar.status).toBe(409);
    expect((await json(reanudar)).error).toBe("Tu plan no tiene una cancelación pendiente");
    const muestra = await paso("POST", "onboarding/sample-job");
    expect(muestra.status).toBe(402);
    expect((await json(muestra)).code).toBe("cuenta_suspendida");
  });

  it("C8 · RUTAS final y rutas de máquina", async () => {
    const w = await crearMundo(true);
    const ana = await sesion(w, "ana");
    const clave = (r: { metodo: string; patron: string }) => `${r.metodo} ${r.patron}`;
    const publicas = RUTAS.filter((r) => !r.sesion && !r.operador).map(clave).sort();
    expect(publicas).toEqual(
      [
        "GET health",
        "GET pack",
        "POST auth/login",
        "POST auth/register",
        "POST auth/logout",
        "POST auth/verify",
        "POST auth/forgot",
        "POST auth/reset",
        "GET auth/invitation/:token",
        "POST auth/invitation/:token/accept",
        "GET plans",
        "POST cobro/:proveedor/notificacion",
        "GET cobro/:proveedor/vuelta",
        "POST cobro/:proveedor/vuelta",
        "POST auth/login/totp",
        "GET auth/google",
        "GET auth/google/vuelta",
        "POST auth/google/cuenta",
        "POST contacto",
        "POST entrada/correo/:secreto",
        "GET seguimiento/:token",
      ].sort(),
    );
    const conSesion = RUTAS.filter((r) => r.sesion && !r.operador).map(clave);
    for (const k of [
      "GET account/billing-profile",
      "PUT account/billing-profile",
      "POST account/subscribe",
      "GET account/payments",
      "GET account/payments/:id/invoice",
      "POST account/change-plan",
      "POST account/cancel",
      "POST account/resume",
      "GET onboarding",
      "POST onboarding/skip",
      "POST onboarding/hide",
      "POST onboarding/sample-job",
    ])
      expect(conSesion).toContain(k);
    expect(RUTAS.find((r) => clave(r) === "POST plataforma/tareas")).toMatchObject({ operador: true, sesion: false });

    const corridas = (await w.store.collection<Ent>("tareas_corridas").find()).length;
    const sinLlave = await llamar(w.h, "POST", "plataforma/tareas", { cookie: ana });
    expect(sinLlave.status).toBe(401);
    expect(await sinLlave.text()).toBe('{"error":"No autorizado"}');
    const conSesionDeAna = await llamar(w.h, "POST", "plataforma/tareas", { bearer: ana.slice(ana.indexOf("=") + 1) });
    expect(conSesionDeAna.status).toBe(401);
    expect(await conSesionDeAna.text()).toBe('{"error":"No autorizado"}');
    expect(await w.store.collection<Ent>("tareas_corridas").find()).toHaveLength(corridas);

    const manual = await llamar(w.h, "POST", "cobro/manual/notificacion");
    expect(manual.status).toBe(404);
    expect(await manual.text()).toBe('{"error":"Ruta no encontrada"}');
    const llamadasAntes = llamadas.length;
    const eventosAntes = (await eventosCobro(w)).length;
    const sinFirma = await llamar(w.h, "POST", `cobro/mercadopago/notificacion?data.id=PAGO-9&type=${TIPO_PAGO}`, { cookie: ana });
    expect(sinFirma.status).toBe(401);
    expect(llamadas).toHaveLength(llamadasAntes);
    expect(await eventosCobro(w)).toHaveLength(eventosAntes);
  });

  it("C9 · perfil incompleto y plan sin precio con Mercado Pago configurado", async () => {
    const w = await crearMundo(true);
    await w.store.collection<Ent>("orgs").update(w.orgId, (o) => void delete o.perfilFacturacion);
    await entrarOp(w);
    const ana = await sesion(w, "ana");
    const primera = await llamar(w.h, "POST", "account/subscribe", { cookie: ana, body: { planId: "profesional" } });
    expect(primera.status).toBe(400);
    expect((await json(primera)).error).toBe("Completa los datos de facturación de tu empresa");
    expect(llamadas.filter((c) => c.url.startsWith(MP))).toHaveLength(0);
    expect((await subDe(w)).planProximo).toBeUndefined();

    expect((await llamar(w.h, "PUT", "account/billing-profile", { cookie: ana, body: PERFIL })).status).toBe(200);
    const segunda = await llamar(w.h, "POST", "account/subscribe", { cookie: ana, body: { planId: "empresa" } });
    expect(segunda.status).toBe(200);
    expect(await segunda.json()).toEqual(INSTRUCCIONES);
    expect(llamadas.filter((c) => c.url.startsWith(MP))).toHaveLength(0);
    expect(await subDe(w)).toMatchObject({ estado: "prueba", planId: "profesional", planProximo: "empresa" });
    const pedidos = correos.filter((c) => c.asunto === "Pedido de plan con pago manual");
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0].para).toBe("operador@prueba.test");
    expect(pedidos[0].texto).toContain("Empresa Prueba pidió el plan Empresa.");
  });

  it("C10 · un solo lugar para cada pieza compartida", () => {
    const SRC = fileURLToPath(new URL("../src", import.meta.url));
    const archivos: string[] = [];
    const recorrer = (dir: string) => {
      for (const n of readdirSync(dir)) {
        const p = path.join(dir, n);
        if (statSync(p).isDirectory()) recorrer(p);
        else if (n.endsWith(".ts")) archivos.push(p);
      }
    };
    recorrer(SRC);
    const textos = new Map(archivos.map((p) => [path.relative(SRC, p).split(path.sep).join("/"), readFileSync(p, "utf8")]));
    const veces = (aguja: string): Record<string, number> => {
      const r: Record<string, number> = {};
      for (const [rel, t] of textos) {
        const n = t.split(aguja).length - 1;
        if (n > 0) r[rel] = n;
      }
      return r;
    };
    expect(veces('"eventos_cobro"')).toEqual({ "cobro/aplicar.ts": 1 });
    expect(Object.keys(veces('"tareas_corridas"'))).toEqual(["tareas/tareas.ts"]);
    expect(veces('"No autorizado"')).toEqual({ "tareas/tareas.ts": 1 });
    expect(veces("Completa los datos de facturación de tu empresa")).toEqual({ "cuentas/facturacion.ts": 1 });
    expect(veces("Quita personas antes de cambiar a este plan")).toEqual({ "plataforma/limites.ts": 1 });
    const yaContratado = veces(YA_CONTRATADO);
    expect(Object.values(yaContratado).reduce((a, b) => a + b, 0)).toBe(1);
    expect(veces("Mi organización")).toEqual({ "bienvenida/estado.ts": 1 });
    expect(veces("Este paso no se puede omitir")).toEqual({ "bienvenida/estado.ts": 1 });
    const seguros = Object.keys(veces("timingSafeEqual"));
    expect(seguros).toContain("cobro/mercadopago.ts");
    expect(seguros).toContain("tareas/tareas.ts");

    const modulos = (t: string): string[] => {
      const r: string[] = [];
      for (const re of [/\b(?:import|export)\b[^"';]*?\bfrom\s*["']([^"']+)["']/g, /\bimport\s*\(\s*["']([^"']+)["']/g, /\bimport\s+["']([^"']+)["']/g]) for (const m of t.matchAll(re)) r.push(m[1]);
      return r;
    };
    const conTestKit: string[] = [];
    const conVitest: string[] = [];
    for (const [rel, t] of textos) {
      const ms = modulos(t);
      if (ms.some((m) => m.includes("test-kit"))) conTestKit.push(rel);
      if (ms.some((m) => m.includes("vitest"))) conVitest.push(rel);
    }
    expect(conTestKit).toEqual([]);
    expect(conVitest).toEqual(["cobro/contrato.test-kit.ts"]);
  });
});
