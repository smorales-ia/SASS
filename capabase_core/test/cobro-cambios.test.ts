/**
 * RF-24 · cambiar de plan, cancelar y reanudar (`POST account/change-plan`, `account/cancel` y `account/resume`, solo admin)
 * y cierre de la cancelación al llegar a `periodoFin` por la tarea `cobros`. Datos inventados (RO-86). Nada de red: `fetch`
 * es un doble (`vi.stubGlobal`) que hace de Mercado Pago, el correo es un doble y la base es un MemoryStore. El reloj se
 * fija con `vi.setSystemTime` (solo `Date`). C18 (matriz de aislamiento) se mide con comando y C24 lee el código fuente
 * (ver 02-pruebas.md).
 *
 * Forma que fija esta prueba para la tarea `cobros` (la Spec solo dice «función del núcleo con `ahora` como parámetro»):
 *   `capabase_core/src/cobro/morosidad.ts` exporta `cobros(deps, ahora: Date)` con
 *   `deps = { store, suscripciones, avisos, cobro }` (los del motor: `app.store`, `app.suscripciones`, `app.avisos`,
 *   `app.cobro`). Se importa al usarla.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import type { Pack, Plan } from "../src/types";
import type { EventoCobro } from "../src/cobro/proveedor";
import { entrarComoOperador } from "./ayudantes/operador";

const T = "2026-12-10T12:00:00.000Z";
const IP = "203.0.113.7";
const BASE = "https://mp.prueba.test";
const TOKEN = "token-de-prueba";
const PRE = `${BASE}/preapproval/pre-123`;
const ENLACE = "https://app.prueba.test/configuracion/plan";
const FIN = "2027-01-01T03:00:00.000Z";
const SIN_SESION = '{"error":"Tu sesión terminó. Vuelve a entrar."}';
const M403 = '{"error":"Tu rol no permite esta acción"}';
const GENERICO = '{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}';
const E_PLAN = '{"error":"El plan no existe"}';
const E_CURSO = '{"error":"Tu cuenta no tiene un plan en curso"}';
const E_MIEMBROS = '{"error":"Quita personas antes de cambiar a este plan"}';
const E_CANC_CAMBIO = '{"error":"Tu plan tiene una cancelación pendiente. Reanúdalo para cambiar de plan."}';
const E_CANC_YA = '{"error":"Tu plan ya tiene una cancelación pendiente"}';
const E_CANC_NO = '{"error":"Tu plan no tiene una cancelación pendiente"}';
const E_CONVENIO = '{"error":"Este plan es a convenir. Escríbenos para coordinar el cambio."}';
const OK = '{"ok":true}';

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

// El módulo `cobro/morosidad` lo crea el bloque 3: se importa al usar la tarea, así cada caso mide su comportamiento.
const RUTA_MOROSIDAD = fileURLToPath(new URL("../src/cobro/morosidad", import.meta.url));
interface Deps {
  store: unknown;
  suscripciones: unknown;
  avisos: unknown;
  cobro: unknown;
}

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (iso: string) => vi.setSystemTime(Date.parse(iso));
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ───────────── el doble de Mercado Pago ─────────────
interface Llamada {
  metodo: string;
  url: string;
  headers: Headers;
  cuerpo?: any;
}
/** Responde la búsqueda de preaprobaciones con `pre-123` (no cancelada), 200 a los demás GET y `putStatus` a todo PUT */
function simularMP(w: { A: { oid: string } }, estado: { putStatus: number }) {
  const llamadas: Llamada[] = [];
  const fn = vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
    const url = String(entrada);
    const metodo = (init.method ?? "GET").toUpperCase();
    llamadas.push({ metodo, url, headers: new Headers(init.headers as HeadersInit), cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
    const json = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { "content-type": "application/json" } });
    if (metodo === "PUT") return json({}, estado.putStatus);
    if (url.includes("/preapproval/search")) return json({ results: [{ id: "pre-123", status: "authorized", external_reference: w.A.oid }] });
    if (url.endsWith("/preapproval/pre-123")) return json({ id: "pre-123", status: "authorized", external_reference: w.A.oid });
    return json({ results: [] });
  });
  vi.stubGlobal("fetch", fn);
  return { fn, llamadas };
}

const dirs: string[] = [];
let hashClave: string | undefined;
const clave = async () => (hashClave ??= await hashPassword("secreta123"));

interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  A: { oid: string; cookie: string };
  B: { oid: string };
  mp: ReturnType<typeof simularMP>;
  estado: { putStatus: number };
}

async function registrar(w: { h: Handlers; store: MemoryStore }, orgName: string, name: string, email: string) {
  const res = await llamar(w.h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  await w.store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  return { oid: j.org.id as string, uid: j.user.id as string, cookie: cookieDe(res) };
}

const plan = (id: string, nombre: string, precio: string, trabajosMes: number, miembros: number, visible = true, orden = 1): Plan => ({ id, nombre, descripcion: "", precioMensual: precio, limites: { trabajosMes, miembros }, visible, orden });

/** Empresa A «Empresa Prueba» (admin, editor y lector; `activa`, `profesional`) y B «Otra Empresa»; `mp` la pasa a Mercado Pago */
async function mundo(o: { mp?: boolean } = {}): Promise<Mundo> {
  enT(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_COBRO", o.mp ? "mercadopago" : "");
  vi.stubEnv("MP_ACCESS_TOKEN", o.mp ? TOKEN : "");
  vi.stubEnv("MP_WEBHOOK_SECRET", o.mp ? "secreto-falso-de-prueba" : "");
  vi.stubEnv("MP_API_URL", o.mp ? BASE : "");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-cambios-"));
  dirs.push(dir);
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  for (const p of await planes.find()) if (!["inicial", "profesional"].includes(p.id)) await planes.remove(p.id);
  await planes.update("inicial", (x) => void Object.assign(x, plan("inicial", "Inicial", "29000", 30, 3, true, 1)));
  await planes.update("profesional", (x) => void Object.assign(x, plan("profesional", "Profesional", "49000", 150, 10, true, 2)));
  await planes.insert(plan("oculto", "Plan Oculto", "19000", 150, 10, false, 3) as Ent);
  await planes.insert(plan("convenio", "Convenio", "", 1000, 3, true, 4) as Ent);
  const h = createHandlers(app);
  const A = await registrar({ h, store }, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
  const B = await registrar({ h, store }, "Otra Empresa", "Beto Prueba", "admin@otra.test");
  const hash = await clave();
  for (const [id, email, name, role] of [["u_editor", "editor@prueba.test", "Edu Editor", "editor"], ["u_lector", "lector@prueba.test", "Lía Lectora", "lector"]]) {
    await store.collection<Ent>("users").insert({ id, orgId: A.oid, email, name, role, passwordHash: hash, correoVerificado: true, createdAt: T });
  }
  const estado = { putStatus: 200 };
  const w = { app, h, store, A: { oid: A.oid, cookie: A.cookie }, B: { oid: B.oid }, estado } as Omit<Mundo, "mp">;
  await fijarSub(w, { planId: "profesional", estado: "activa", periodoInicio: "2026-12-01T03:00:00.000Z", periodoFin: FIN, proveedor: o.mp ? "mercadopago" : "manual" }, A.oid);
  await esperaReal(60); // los correos del registro no son de esta prueba
  const mp = simularMP(w, estado);
  return { ...w, mp };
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
const puts = (w: Mundo) => w.mp.llamadas.filter((l) => l.metodo === "PUT");

/** La cookie de una sesión de A con el reloj de ahora: el admin y el editor y el lector entran por el login, el soporte por un operador */
async function sesion(w: Mundo, quien: "admin" | "editor" | "lector" | "soporte"): Promise<string> {
  if (quien === "soporte") {
    const op = await entrarComoOperador(w.app, w.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    const res = await llamar(w.h, "POST", `plataforma/orgs/${w.A.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisar el plan" } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  }
  const res = await llamar(w.h, "POST", "auth/login", { body: { email: `${quien}@prueba.test`, password: "secreta123" } });
  expect(res.status, quien).toBe(200);
  return cookieDe(res);
}
const cambiar = (w: Mundo, planId: unknown, cookie = w.A.cookie) => llamar(w.h, "POST", "account/change-plan", { cookie, body: planId === undefined ? {} : { planId } });
const cancelar = (w: Mundo, cookie = w.A.cookie) => llamar(w.h, "POST", "account/cancel", { cookie });
const reanudar = (w: Mundo, cookie = w.A.cookie) => llamar(w.h, "POST", "account/resume", { cookie });
const cuenta = async (w: Mundo, cookie: string) => {
  const res = await llamar(w.h, "GET", "account", { cookie });
  expect(res.status).toBe(200);
  return (await res.json()) as Reg;
};
/** Invita por la ruta real: A pasa a 4 miembros (3 personas + 1 invitación pendiente) */
async function invitar(w: Mundo) {
  const res = await llamar(w.h, "POST", "team", { cookie: w.A.cookie, body: { email: "invitada@prueba.test", role: "lector" } });
  expect(res.status).toBe(201);
}
async function expectar(res: Response, status: number, texto: string, etiqueta: string) {
  const t = await res.text();
  expect(res.status, `${etiqueta}: ${t}`).toBe(status);
  expect(t, etiqueta).toBe(texto);
}
const PAGO = (oid: string, id: string): EventoCobro => ({ tipo: "pago_confirmado", orgId: oid, idExterno: id, monto: "29000", moneda: "CLP", fecha: "2027-01-01", periodo: "2027-01" });

const depsDe = (w: { app: Capabase }): Deps => ({ store: w.app.store, suscripciones: (w.app as any).suscripciones, avisos: w.app.avisos, cobro: w.app.cobro });
async function correrCobros(w: { app: Capabase }, iso: string) {
  enT(iso);
  const mod = (await import(/* @vite-ignore */ RUTA_MOROSIDAD)) as { cobros: (d: Deps, a: Date) => Promise<unknown> };
  expect(typeof mod.cobros, "cobro/morosidad exporta cobros").toBe("function");
  await mod.cobros(depsDe(w), new Date(iso));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-24 · cambiar, cancelar y reanudar", () => {
  it("C1 · el cambio de plan queda para el próximo período", async () => {
    const w = await mundo();
    const lector = await sesion(w, "lector");
    const antes = await cuenta(w, w.A.cookie);
    expect(antes.cancelarAlFinal).toBe(false);
    expect(Object.keys(antes)).not.toContain("planProximo");
    await expectar(await cambiar(w, "inicial"), 200, OK, "change-plan");
    expect(await subDe(w, w.A.oid)).toMatchObject({ planId: "profesional", planProximo: "inicial", estado: "activa", periodoFin: FIN });
    for (const c of [w.A.cookie, lector]) {
      const cu = await cuenta(w, c);
      expect(cu.plan.id).toBe("profesional");
      expect(cu.limites).toEqual({ trabajosMes: 150, miembros: 10 });
      expect(cu.planProximo.id).toBe("inicial");
      expect(cu.planProximo.nombre).toBe("Inicial");
      expect(cu.cancelarAlFinal).toBe(false);
    }
    expect(w.mp.fn).not.toHaveBeenCalled();
  });

  it("C2 · el plan próximo entra con el período nuevo", async () => {
    const w = await mundo();
    await expectar(await cambiar(w, "inicial"), 200, OK, "change-plan");
    enT("2027-01-01T12:00:00.000Z");
    await (w.app as any).cobro.aplicar("manual", [PAGO(w.A.oid, "pago-30")]);
    const sub = await subDe(w, w.A.oid);
    expect(sub.planId).toBe("inicial");
    expect(Object.keys(sub)).not.toContain("planProximo");
    const admin = await sesion(w, "admin");
    const cu = await cuenta(w, admin);
    expect(cu.plan.id).toBe("inicial");
    expect(cu.limites).toEqual({ trabajosMes: 30, miembros: 3 });
    expect(Object.keys(cu)).not.toContain("planProximo");
    const recibos = deEvento(await avisosDe(w, w.A.oid), "pago_recibido");
    expect(recibos.length).toBeGreaterThan(0);
    for (const a of recibos) {
      expect(a.cuerpo).toContain("por el plan Inicial de Empresa Prueba, período enero de 2027");
      expect(a.cuerpo).not.toContain("Profesional");
    }
  });

  it("C3 · no se baja a un plan con menos miembros que los actuales", async () => {
    const w = await mundo();
    await invitar(w);
    const antes = structuredClone(await subDe(w, w.A.oid));
    await expectar(await cambiar(w, "inicial"), 409, E_MIEMBROS, "con invitación");
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    expect(Object.keys(await subDe(w, w.A.oid))).not.toContain("planProximo");
    // gemelo de presencia: con 3 miembros el mismo pedido pasa
    const w2 = await mundo();
    await expectar(await cambiar(w2, "inicial"), 200, OK, "sin invitación");
    expect((await subDe(w2, w2.A.oid)).planProximo).toBe("inicial");
  });

  it("C4 · Mercado Pago: cambiar plan actualiza el monto", async () => {
    const w = await mundo({ mp: true });
    await expectar(await cambiar(w, "inicial"), 200, OK, "change-plan");
    const p = puts(w);
    expect(p).toHaveLength(1);
    expect(p[0].url).toBe(PRE);
    expect(p[0].headers.get("authorization")).toBe(`Bearer ${TOKEN}`);
    expect(Number(p[0].cuerpo.auto_recurring.transaction_amount)).toBe(34510); // RF-57: 29000 + IVA
    expect(await subDe(w, w.A.oid)).toMatchObject({ planProximo: "inicial", planId: "profesional" });
  });

  it("C5 · cancelar mantiene el acceso hasta el fin del período", async () => {
    const w = await mundo();
    await expectar(await cancelar(w), 200, OK, "cancel");
    expect(await subDe(w, w.A.oid)).toMatchObject({ cancelarAlFinal: true, estado: "activa", periodoFin: FIN });
    const cu = await cuenta(w, w.A.cookie);
    expect(cu).toMatchObject({ estado: "activa", cancelarAlFinal: true });
    expect(cu.franjas.filter((f: Reg) => f.tipo === "suspendida")).toEqual([]);
    expect(w.mp.fn).not.toHaveBeenCalled();
  });

  it("C6 · Mercado Pago: cancelar pausa y reanudar autoriza", async () => {
    const w = await mundo({ mp: true });
    await expectar(await cancelar(w), 200, OK, "cancel");
    await expectar(await reanudar(w), 200, OK, "resume");
    const p = puts(w);
    expect(p).toHaveLength(2);
    expect(p.map((x) => x.url)).toEqual([PRE, PRE]);
    expect(p[0].cuerpo.status).toBe("paused");
    expect(p[1].cuerpo.status).toBe("authorized");
    expect(Object.keys(await subDe(w, w.A.oid))).not.toContain("cancelarAlFinal");
  });

  it("C7 · reanudar deshace la cancelación antes de que venza", async () => {
    const w = await mundo();
    await fijarSub(w, { cancelarAlFinal: true }, w.A.oid);
    await expectar(await reanudar(w), 200, OK, "resume");
    const sub = await subDe(w, w.A.oid);
    expect(sub.estado).toBe("activa");
    expect(Object.keys(sub)).not.toContain("cancelarAlFinal");
    expect((await cuenta(w, w.A.cookie)).cancelarAlFinal).toBe(false);
    expect(w.mp.fn).not.toHaveBeenCalled();
  });

  it("C8 · si el proveedor falla, la suscripción queda igual", async () => {
    const w = await mundo({ mp: true });
    w.estado.putStatus = 500;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expectar(await cambiar(w, "inicial"), 500, GENERICO, "change-plan");
    expect(Object.keys(await subDe(w, w.A.oid))).not.toContain("planProximo");
    await expectar(await cancelar(w), 500, GENERICO, "cancel");
    expect(Object.keys(await subDe(w, w.A.oid))).not.toContain("cancelarAlFinal");
    await fijarSub(w, { cancelarAlFinal: true }, w.A.oid);
    await expectar(await reanudar(w), 500, GENERICO, "resume");
    expect((await subDe(w, w.A.oid)).cancelarAlFinal).toBe(true);
    expect(puts(w).length).toBeGreaterThanOrEqual(3); // gemelo de presencia: sí se intentó con el proveedor
  });

  it("C9 · no se reanuda una cancelación vencida ni inexistente", async () => {
    const w = await mundo();
    await fijarSub(w, { cancelarAlFinal: true }, w.A.oid);
    enT("2027-01-02T12:00:00.000Z");
    const admin = await sesion(w, "admin");
    const antes = structuredClone(await subDe(w, w.A.oid));
    await expectar(await reanudar(w, admin), 409, E_CANC_NO, "vencida");
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    await fijarSub(w, { cancelarAlFinal: undefined }, w.A.oid);
    enT(T);
    const sin = structuredClone(await subDe(w, w.A.oid));
    await expectar(await reanudar(w), 409, E_CANC_NO, "inexistente");
    expect(await subDe(w, w.A.oid)).toEqual(sin);
    expect(w.mp.fn).not.toHaveBeenCalled();
  });

  it("C10 · cancelar dos veces", async () => {
    const w = await mundo();
    await fijarSub(w, { cancelarAlFinal: true }, w.A.oid);
    const antes = structuredClone(await subDe(w, w.A.oid));
    await expectar(await cancelar(w), 409, E_CANC_YA, "cancel");
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    expect(w.mp.fn).not.toHaveBeenCalled();
  });

  it("C11 · sin plan en curso no se cambia ni se cancela", async () => {
    const w = await mundo();
    const casos: Reg[] = [{ estado: "prueba" }, { estado: "suspendida", suspendidaPor: "impago" }];
    for (const c of casos) {
      await fijarSub(w, { estado: "activa", suspendidaPor: undefined, ...c }, w.A.oid);
      const antes = structuredClone(await subDe(w, w.A.oid));
      await expectar(await cambiar(w, "inicial"), 409, E_CURSO, `${c.estado} change-plan`);
      await expectar(await cancelar(w), 409, E_CURSO, `${c.estado} cancel`);
      expect(await subDe(w, w.A.oid)).toEqual(antes);
    }
  });

  it("C12 · con pago pendiente se puede cambiar y cancelar", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "pago_pendiente", morosaDesde: "2026-12-05T12:00:00.000Z" }, w.A.oid);
    await expectar(await cambiar(w, "inicial"), 200, OK, "change-plan");
    await expectar(await cancelar(w), 200, OK, "cancel");
    expect(await subDe(w, w.A.oid)).toMatchObject({ planProximo: "inicial", cancelarAlFinal: true, estado: "pago_pendiente", morosaDesde: "2026-12-05T12:00:00.000Z" });
  });

  it("C13 · solo un admin cambia, cancela o reanuda", async () => {
    const w = await mundo({ mp: true });
    const sesiones: Record<string, string> = { editor: await sesion(w, "editor"), lector: await sesion(w, "lector"), soporte: await sesion(w, "soporte") };
    const antes = structuredClone(await subDe(w, w.A.oid));
    for (const [quien, cookie] of Object.entries(sesiones)) {
      await expectar(await cambiar(w, "inicial", cookie), 403, M403, `${quien} change-plan`);
      await expectar(await cancelar(w, cookie), 403, M403, `${quien} cancel`);
      await expectar(await reanudar(w, cookie), 403, M403, `${quien} resume`);
    }
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    expect(w.mp.fn).not.toHaveBeenCalled();
    // gemelo de presencia: el admin sí puede
    await expectar(await cambiar(w, "inicial"), 200, OK, "admin change-plan");
  });

  it("C14 · plan inexistente", async () => {
    const w = await mundo();
    const antes = structuredClone(await subDe(w, w.A.oid));
    await expectar(await cambiar(w, "no_existe"), 400, E_PLAN, "no_existe");
    await expectar(await cambiar(w, undefined), 400, E_PLAN, "sin planId");
    expect(await subDe(w, w.A.oid)).toEqual(antes);
  });

  it("C15 · al fin del período la cancelación suspende la cuenta y avisa", async () => {
    const w = await mundo();
    const D = await registrar(w, "Empresa Segunda", "Dora Prueba", "admin@segunda.test");
    await esperaReal(60);
    await fijarSub(w, { cancelarAlFinal: true, planProximo: "inicial" }, w.A.oid);
    await fijarSub(w, { planId: "inicial", estado: "activa", proveedor: "manual", cancelarAlFinal: true, periodoFin: "2027-02-01T03:00:00.000Z" }, w.B.oid);
    const antesB = structuredClone({ sub: await subDe(w, w.B.oid), avisos: await avisosDe(w, w.B.oid) });
    await correrCobros(w, "2027-01-02T12:00:00.000Z");
    await correrCobros(w, "2027-01-02T12:00:00.000Z");
    const sub = await subDe(w, w.A.oid);
    expect(sub).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    for (const k of ["cancelarAlFinal", "planProximo", "morosaDesde"]) expect(Object.keys(sub), k).not.toContain(k);
    const avisos = await avisosDe(w, w.A.oid);
    expect(deEvento(avisos, "pago_fallido")).toHaveLength(0);
    const dados = deEvento(avisos, "cuenta_suspendida");
    expect(dados).toHaveLength(2);
    expect(dados.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    for (const a of dados) {
      expect(a.uid).not.toBe("u_editor");
      expect(a.asunto).toBe("Tu cuenta quedó suspendida");
      expect(a.cuerpo).toContain("quedó suspendida (plan cancelado)");
      expect(a.cuerpo).toContain(ENLACE);
    }
    const admin = await sesion(w, "admin");
    expect(await cuenta(w, admin)).toMatchObject({ estado: "suspendida", motivoSuspension: "cancelacion", cancelarAlFinal: false });
    expect({ sub: await subDe(w, w.B.oid), avisos: await avisosDe(w, w.B.oid) }).toEqual(antesB);
    expect(deEvento(await avisosDe(w, w.B.oid), "cuenta_suspendida")).toHaveLength(0);
    expect(D.oid).not.toBe(w.A.oid);
  });

  it("C16 · Mercado Pago: la tarea cancela la preaprobación", async () => {
    const w = await mundo({ mp: true });
    await fijarSub(w, { cancelarAlFinal: true, periodoFin: FIN }, w.A.oid);
    await correrCobros(w, "2027-01-02T12:00:00.000Z");
    const p = puts(w);
    expect(p).toHaveLength(1);
    expect(p[0].url).toBe(PRE);
    expect(p[0].cuerpo.status).toBe("cancelled");
    await correrCobros(w, "2027-01-02T12:00:00.000Z");
    expect(puts(w)).toHaveLength(1);
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    expect(deEvento(await avisosDe(w, w.A.oid), "cuenta_suspendida")).toHaveLength(2);
  });

  it("C17 · un error del proveedor no suspende, no avisa ni detiene a las demás", async () => {
    const w = await mundo({ mp: true });
    const D = await registrar(w, "Empresa Segunda", "Dora Prueba", "admin@segunda.test");
    await esperaReal(60);
    await fijarSub(w, { cancelarAlFinal: true, periodoFin: FIN }, w.A.oid);
    await fijarSub(w, { planId: "inicial", estado: "activa", proveedor: "manual", cancelarAlFinal: true, periodoFin: FIN }, D.oid);
    w.estado.putStatus = 500;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await correrCobros(w, "2027-01-02T12:00:00.000Z");
    expect(puts(w).length).toBeGreaterThanOrEqual(1); // gemelo de presencia: A sí se intentó cerrar con el proveedor
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "activa", cancelarAlFinal: true });
    expect(deEvento(await avisosDe(w, w.A.oid), "cuenta_suspendida")).toHaveLength(0);
    expect(await subDe(w, D.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    expect(deEvento(await avisosDe(w, D.oid), "cuenta_suspendida")).toHaveLength(2);
  });

  it("C18 · las tres rutas están en RUTAS con sesión de empresa", async () => {
    for (const patron of ["account/change-plan", "account/cancel", "account/resume"]) {
      const r = RUTAS.find((x) => x.metodo === "POST" && x.patron === patron);
      expect(r, patron).toBeDefined();
      expect(r!.sesion, patron).toBe(true);
      expect(r!.operador, patron).toBeFalsy();
    }
    const w = await mundo();
    for (const patron of ["account/change-plan", "account/cancel", "account/resume"]) {
      const res = await llamar(w.h, "POST", patron);
      expect(res.status, patron).toBe(401);
      expect(await res.text(), patron).toBe(SIN_SESION);
    }
  });

  // ───────────── #63 RF-24 · las acciones van a la suscripción pagada ─────────────
  const TEXTO_409 = '{"error":"No encontramos una suscripción activa para cambiar. Vuelve a contratar un plan."}';
  const urlPre = (id: string) => `${BASE}/preapproval/${id}`;
  const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Falsa 123", comuna: "Providencia", correoFacturacion: "facturas@prueba.test" };

  /** Mercado Pago simulado: preaprobaciones por id, búsqueda, `POST /preapproval` con ids en orden y cuotas por id */
  function simularPagada(w: Mundo, o: { busqueda: Array<[string, string]>; nuevas?: string[]; cuotas?: Record<string, string> }) {
    const llamadas: Array<{ metodo: string; url: string; cuerpo?: any }> = [];
    const pre = (id: string, status: string) => ({ id, status, external_reference: w.A.oid });
    const estados = new Map(o.busqueda);
    const nuevas = [...(o.nuevas ?? [])];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
        const url = String(entrada);
        const metodo = (init.method ?? "GET").toUpperCase();
        llamadas.push({ metodo, url, cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
        const json = (c: unknown) => new Response(JSON.stringify(c), { status: 200, headers: { "content-type": "application/json" } });
        const ruta = url.slice(BASE.length);
        if (metodo === "PUT") return json({});
        if (metodo === "POST") return json({ id: nuevas.shift(), init_point: "https://mp.prueba.test/pagar" });
        if (ruta.startsWith("/preapproval/search")) return json({ results: o.busqueda.map(([id, s]) => pre(id, s)) });
        const cuota = /^\/authorized_payments\/(cuota-[0-9]+)$/.exec(ruta)?.[1];
        if (cuota) {
          return json({ id: cuota, preapproval_id: o.cuotas?.[cuota], status: "processed", transaction_amount: 34510, debit_date: T, payment: { id: 1, status: "approved" } });
        }
        const id = /^\/preapproval\/([^/?]+)$/.exec(ruta)?.[1];
        if (id) return json(pre(id, estados.get(id) ?? "authorized"));
        return json({ results: [] });
      }),
    );
    return llamadas;
  }
  const CON_INTENTO: Array<[string, string]> = [["pre-abandonada", "pending"], ["pre-pagada", "authorized"]];
  const soloPuts = (l: Array<{ metodo: string; url: string; cuerpo?: any }>) => l.filter((x) => x.metodo === "PUT");

  /** La notificación firmada de una cuota, como la manda Mercado Pago */
  async function notificar(w: Mundo, dataId: string) {
    const ts = Math.floor(Date.now() / 1000);
    const v1 = createHmac("sha256", "secreto-falso-de-prueba").update(`id:${dataId};request-id:req-1;ts:${ts};`).digest("hex");
    const ruta = "cobro/mercadopago/notificacion";
    const req = new Request(`http://localhost/api/${ruta}?type=subscription_authorized_payment&data.id=${dataId}`, {
      method: "POST",
      headers: { "x-forwarded-for": IP, "Content-Type": "application/json", "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" },
      body: "{}",
    });
    const res = await w.h.POST(req, { params: Promise.resolve({ path: ruta.split("/") }) });
    expect(res.status, dataId).toBe(200);
  }
  const contratar = async (w: Mundo, planId: string) => {
    const res = await llamar(w.h, "POST", "account/subscribe", { cookie: w.A.cookie, body: { planId } });
    expect(res.status, await res.clone().text()).toBe(200);
  };

  it("RF-24 · C5 · el intento abandonado no recibe el cambio, la cancelación ni la reanudación", async () => {
    const w = await mundo({ mp: true });
    await w.store.collection<Ent>("orgs").update(w.A.oid, (x) => void (x.perfilFacturacion = { ...PERFIL }));
    await fijarSub(w, { planId: "inicial", estado: "prueba", pruebaHasta: "2026-12-30T00:00:00.000Z", periodoFin: "2026-12-30T00:00:00.000Z", proveedor: undefined }, w.A.oid);
    const llamadas = simularPagada(w, { busqueda: CON_INTENTO, nuevas: ["pre-abandonada", "pre-pagada"], cuotas: { "cuota-1": "pre-pagada" } });
    await contratar(w, "inicial");
    await contratar(w, "inicial");
    await notificar(w, "cuota-1");
    expect((await subDe(w, w.A.oid)).suscripcionExterna).toBe("pre-pagada");
    const desde = llamadas.length;
    await expectar(await cambiar(w, "profesional"), 200, OK, "change-plan");
    await expectar(await cancelar(w), 200, OK, "cancel");
    await expectar(await reanudar(w), 200, OK, "resume");
    const despues = llamadas.slice(desde);
    expect(soloPuts(despues).map((l) => l.url)).toEqual([urlPre("pre-pagada"), urlPre("pre-pagada"), urlPre("pre-pagada")]);
    for (const l of despues) {
      expect(l.url).not.toContain("/preapproval/search");
      expect(l.url).not.toContain("pre-abandonada");
    }
  });

  it("RF-24 · C6 · al volver a contratar y pagar manda la suscripción nueva", async () => {
    const w = await mundo({ mp: true });
    await w.store.collection<Ent>("orgs").update(w.A.oid, (x) => void (x.perfilFacturacion = { ...PERFIL }));
    await fijarSub(w, { planId: "inicial", estado: "suspendida", suspendidaPor: "cancelacion", suscripcionExterna: "pre-pagada" }, w.A.oid);
    const llamadas = simularPagada(w, { busqueda: [["pre-pagada", "paused"], ["pre-nueva", "authorized"]], nuevas: ["pre-nueva"], cuotas: { "cuota-2": "pre-nueva" } });
    await contratar(w, "inicial");
    await notificar(w, "cuota-2");
    const desde = llamadas.length;
    await expectar(await cancelar(w), 200, OK, "cancel");
    expect((await subDe(w, w.A.oid)).suscripcionExterna).toBe("pre-nueva");
    expect(soloPuts(llamadas.slice(desde)).map((l) => [l.url, l.cuerpo])).toEqual([[urlPre("pre-nueva"), { status: "paused" }]]);
  });

  it("RF-24 · C9 · la tarea cierra la suscripción pagada", async () => {
    const w = await mundo({ mp: true });
    await fijarSub(w, { cancelarAlFinal: true, periodoFin: FIN, suscripcionExterna: "pre-pagada" }, w.A.oid);
    const llamadas = simularPagada(w, { busqueda: [["pre-abandonada", "pending"], ["pre-pagada", "paused"]] });
    await correrCobros(w, "2027-01-02T12:00:00.000Z");
    expect(soloPuts(llamadas).map((l) => [l.url, l.cuerpo])).toEqual([[urlPre("pre-pagada"), { status: "cancelled" }]]);
    expect(await subDe(w, w.A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
  });

  it("RF-24 · C10 · sin suscripción pagada la ruta responde 409 sin efectos", async () => {
    const w = await mundo({ mp: true });
    const llamadas = simularPagada(w, { busqueda: [["pre-abandonada", "pending"]] });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const antes = structuredClone(await subDe(w, w.A.oid));
    await expectar(await cambiar(w, "inicial"), 409, TEXTO_409, "change-plan");
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    await expectar(await cancelar(w), 409, TEXTO_409, "cancel");
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    await fijarSub(w, { cancelarAlFinal: true, periodoFin: FIN }, w.A.oid);
    const cancelada = structuredClone(await subDe(w, w.A.oid));
    await expectar(await reanudar(w), 409, TEXTO_409, "resume");
    expect(await subDe(w, w.A.oid)).toEqual(cancelada);
    expect(llamadas.length).toBeGreaterThan(0);
    expect(soloPuts(llamadas)).toEqual([]);
  });

  it("C19 · no se cambia a un plan oculto", async () => {
    const w = await mundo({ mp: true });
    const antes = structuredClone(await subDe(w, w.A.oid));
    await expectar(await cambiar(w, "oculto"), 400, E_PLAN, "oculto");
    expect(await subDe(w, w.A.oid)).toEqual(antes);
    expect(w.mp.fn).not.toHaveBeenCalled();
  });

  it("C20 · con una cancelación pendiente no se cambia de plan", async () => {
    for (const mp of [false, true]) {
      const w = await mundo({ mp });
      await fijarSub(w, { cancelarAlFinal: true }, w.A.oid);
      const antes = structuredClone(await subDe(w, w.A.oid));
      await expectar(await cambiar(w, "inicial"), 409, E_CANC_CAMBIO, mp ? "mercadopago" : "manual");
      expect(await subDe(w, w.A.oid)).toEqual(antes);
      expect(Object.keys(antes)).not.toContain("planProximo");
      expect(w.mp.fn).not.toHaveBeenCalled();
    }
  });

  it("C21 · un plan a convenir no se cambia con Mercado Pago", async () => {
    const wmp = await mundo({ mp: true });
    const antes = structuredClone(await subDe(wmp, wmp.A.oid));
    await expectar(await cambiar(wmp, "convenio"), 409, E_CONVENIO, "mercadopago");
    expect(await subDe(wmp, wmp.A.oid)).toEqual(antes);
    expect(wmp.mp.fn).not.toHaveBeenCalled();

    const wm = await mundo();
    await expectar(await cambiar(wm, "convenio"), 200, OK, "manual");
    expect(await subDe(wm, wm.A.oid)).toMatchObject({ planProximo: "convenio", planId: "profesional" });
    expect(wm.mp.fn).not.toHaveBeenCalled();
  });

  it("C22 · orden de las comprobaciones al cambiar de plan", async () => {
    const w = await mundo({ mp: true });
    await invitar(w);
    const editor = await sesion(w, "editor");
    const caso = async (etiqueta: string, estado: Reg, cookie: string, planId: string, status: number, texto: string) => {
      await fijarSub(w, { estado: "activa", suspendidaPor: undefined, cancelarAlFinal: undefined, ...estado }, w.A.oid);
      const antes = structuredClone(await subDe(w, w.A.oid));
      await expectar(await cambiar(w, planId, cookie), status, texto, etiqueta);
      expect(await subDe(w, w.A.oid), etiqueta).toEqual(antes);
    };
    await caso("a · editor", {}, editor, "no_existe", 403, M403);
    await caso("b · prueba, plan oculto", { estado: "prueba" }, w.A.cookie, "oculto", 400, E_PLAN);
    await caso("c · prueba con invitación", { estado: "prueba" }, w.A.cookie, "inicial", 409, E_CURSO);
    await caso("d · cancelación pendiente con invitación", { cancelarAlFinal: true }, w.A.cookie, "inicial", 409, E_CANC_CAMBIO);
    await caso("e · convenio con invitación", {}, w.A.cookie, "convenio", 409, E_MIEMBROS);
    expect(w.mp.fn).not.toHaveBeenCalled();
  });

  it("C23 · cambiar, cancelar y reanudar no exigen correo confirmado", async () => {
    const w = await mundo();
    const admin = (await w.store.collection<Ent>("users").find({ orgId: w.A.oid })).find((u) => u.role === "admin")!;
    await w.store.collection<Ent>("users").update(admin.id, (u) => void (u.correoVerificado = false));
    await expectar(await cambiar(w, "inicial"), 200, OK, "change-plan");
    await expectar(await cancelar(w), 200, OK, "cancel");
    await expectar(await reanudar(w), 200, OK, "resume");
    const sub = await subDe(w, w.A.oid);
    expect(sub.planProximo).toBe("inicial");
    expect(Object.keys(sub)).not.toContain("cancelarAlFinal");
  });

  it("C24 · el texto de la regla de miembros está en un solo lugar del código", async () => {
    const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
    let lineas = 0;
    for (const rel of await fs.readdir(src, { recursive: true })) {
      if (!/\.(ts|tsx)$/.test(rel)) continue;
      const texto = await fs.readFile(path.join(src, rel), "utf8");
      lineas += texto.split("\n").filter((l) => l.includes("Quita personas antes de cambiar a este plan")).length;
    }
    expect(lineas).toBe(1);
  });
});
