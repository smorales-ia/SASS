/**
 * #92 · una sola suscripción viva por empresa y corte cierto al cancelar (RF-21 · RF-23 · RF-24). Mercado Pago con `fetch`
 * simulado (sin red), el correo es un doble y la base un MemoryStore. Datos inventados (RO-86). El reloj se fija con
 * `vi.setSystemTime` (solo `Date`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { TEXTOS_AVISOS } from "../src/avisos/textos";
import { precioConIva } from "../src/cobro/iva";
import { cobros } from "../src/cobro/morosidad";
import type { EventoCobro } from "../src/cobro/proveedor";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const T = "2026-12-29T15:00:00.000Z";
/** La corrida de la tarea `cobros` de C12–C15 */
const CORRIDA = "2027-01-23T15:00:00.000Z";
/** `CORRIDA` − 13 días */
const HACE_13 = "2027-01-10T15:00:00.000Z";
const DIA_MS = 86_400_000;
const APP = "https://app.prueba.test";
const BASE = "https://mp.ejemplo.test";
const IP = "203.0.113.7";
const SUSPENDIDA = '{"error":"Tu cuenta está suspendida. Escríbenos para reactivarla."}';
const A_CONVENIR = '{"error":"Este plan es a convenir. Escríbenos para coordinar el cambio."}';
const ASUNTO_VENCIDO = "Cobro automático sin pago";
const CUERPO_VENCIDO = "{empresa} no registra un pago del cobro automático desde el {fecha}. La cuenta quedó con el pago pendiente. Revísala en la consola: {enlace}.";
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };
const TOTAL_INICIAL = precioConIva("19000").precioTotal;
const TOTAL_EMPRESA = precioConIva("90000").precioTotal;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

// ───────────── el doble de `fetch` ─────────────
interface Llamada {
  metodo: string;
  url: string;
  cuerpo?: any;
}
type Ruta = () => Response;
const json = (cuerpo: unknown, status = 200): Ruta => () => new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });

function simular() {
  const llamadas: Llamada[] = [];
  const rutas: Record<string, Ruta> = {
    [`POST ${BASE}/preapproval`]: json({ id: "pre-1", init_point: `${BASE}/pagar/pre-1` }),
    [`GET ${BASE}/preapproval/pre-1`]: json({ id: "pre-1", status: "authorized" }),
    [`PUT ${BASE}/preapproval/pre-1`]: json({ id: "pre-1" }),
  };
  vi.stubGlobal("fetch", async (entrada: unknown, init: RequestInit = {}) => {
    const url = String(entrada);
    const metodo = (init.method ?? "GET").toUpperCase();
    llamadas.push({ metodo, url, cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
    const r = rutas[`${metodo} ${url}`];
    return r ? r() : new Response("{}", { status: 404 });
  });
  return { llamadas, rutas };
}

// ───────────── el mundo ─────────────
const dirs: string[] = [];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));
let altas = 0;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": IP,
      ...(ruta === "auth/register" ? { "x-real-ip": `203.0.113.${++altas}` } : {}),
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function mundo(o: { cobro?: string } = {}) {
  vi.stubEnv("CAPABASE_COBRO", o.cobro ?? "mercadopago");
  vi.setSystemTime(Date.parse(T));
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-viva-"));
  dirs.push(dir);
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  for (const [i, [id, nombre, miembros]] of ([["inicial", "Inicial", 3], ["profesional", "Profesional", 10], ["empresa", "Empresa", 50], ["a-convenir", "A convenir", 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes: 100, miembros }, visible: true, orden: i + 1 });
  const red = simular();
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void (x.precioMensual = "19000"));
  await planes.update("profesional", (x) => void (x.precioMensual = "49000"));
  await planes.update("empresa", (x) => void (x.precioMensual = "90000"));
  await planes.update("a-convenir", (x) => void (x.precioMensual = ""));
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Ana Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    await store.collection<Ent>("orgs").update(j.org.id, (x) => void (x.perfilFacturacion = structuredClone(PERFIL)));
    return { oid: j.org.id as string, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const A = await registrar("Empresa Prueba", "admin@prueba.test");
  const op = await entrarComoOperador(app, h, { email: "op1@ejemplo.test", nombre: "Operador Uno", ip: IP });
  await esperaReal(60); // los correos del registro no son de esta prueba
  enviar.mockClear();

  const subCol = (oid = A.oid) => store.paraEmpresa(oid).collection<Ent>("suscripciones");
  const sub = async (oid = A.oid) => {
    const l = await subCol(oid).find();
    expect(l).toHaveLength(1);
    return structuredClone(l[0]) as Reg;
  };
  const fijarSub = (cambios: Reg, oid = A.oid) =>
    subCol(oid).update(`sus_${oid}`, (s) => {
      for (const [k, v] of Object.entries(cambios)) {
        if (v === undefined) delete s[k];
        else s[k] = v;
      }
    });
  const avisos = async (evento: string, oid = A.oid) => (await store.paraEmpresa(oid).collection<Ent>("avisos").find()).filter((a) => a.evento === evento);
  const admin = (metodo: string, ruta: string, body?: unknown) => llamar(h, metodo, ruta, { cookie: A.cookie, body });
  const operador = (metodo: string, ruta: string, body?: unknown) => llamar(h, metodo, ruta, { cookie: op.cookie, body });
  const aplicar = (proveedor: string, ev: EventoCobro) => (app as any).cobro.aplicar(proveedor, [ev]);
  const correrCobros = (iso: string) => {
    vi.setSystemTime(Date.parse(iso));
    return cobros({ store: app.store, suscripciones: (app as any).suscripciones, avisos: app.avisos, cobro: app.cobro }, new Date(iso));
  };

  return { app, h, store, enviar, red, A, op, registrar, sub, fijarSub, avisos, admin, operador, aplicar, correrCobros };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/** «Cuenta pagada por Mercado Pago»: contrata `inicial` (intento `pre-1`) y se le aplica su `pago_confirmado` */
async function pagarPorMP(w: Mundo) {
  expect((await w.admin("POST", "account/subscribe", { planId: "inicial" })).status).toBe(200);
  await w.aplicar("mercadopago", { tipo: "pago_confirmado", orgId: w.A.oid, idExterno: "cuota-1", monto: TOTAL_INICIAL, moneda: "CLP", fecha: "2026-12-29", periodo: "2026-12", suscripcionExterna: "pre-1" });
  expect(await w.sub()).toMatchObject({ estado: "activa", proveedor: "mercadopago", suscripcionExterna: "pre-1", planId: "inicial" });
  await esperaReal(60);
  w.enviar.mockClear();
  w.red.llamadas.length = 0;
}

const pagoManual = (w: Mundo) =>
  w.operador("POST", `plataforma/orgs/${w.A.oid}/payments`, { monto: TOTAL_INICIAL, fecha: "2026-12-29", medio: "transferencia", periodo: "2026-12", motivo: "Pago de prueba" });

/** El estado final de C4: pagada por Mercado Pago y después a mano */
async function mundoC4() {
  const w = await mundo();
  await pagarPorMP(w);
  expect((await pagoManual(w)).status).toBe(201);
  expect(await w.sub()).toMatchObject({ estado: "activa", proveedor: "manual", suscripcionExterna: "pre-1" });
  w.red.llamadas.length = 0;
  return w;
}

const puts = (w: Mundo) => w.red.llamadas.map((l) => ({ metodo: l.metodo, url: l.url, cuerpo: l.cuerpo }));
const PUT_PRE = (cuerpo: Reg) => ({ metodo: "PUT", url: `${BASE}/preapproval/pre-1`, cuerpo });
const urlBusqueda = (oid: string) => `${BASE}/preapproval/search?external_reference=${oid}`;

/** C12: pagada por Mercado Pago, con el período vencido y la búsqueda sin pagos nuevos */
async function mundoVencido(periodoFin = HACE_13) {
  const w = await mundo();
  await pagarPorMP(w);
  await w.fijarSub({ periodoFin });
  w.red.rutas[`GET ${urlBusqueda(w.A.oid)}`] = json({ results: [] });
  return w;
}

async function sinMora(w: Mundo, caso: string) {
  const s = await w.sub();
  expect(s.estado, caso).toBe("activa");
  expect(Object.keys(s), caso).not.toContain("morosaDesde");
  expect(await w.avisos("pago_fallido"), caso).toHaveLength(0);
  expect(await w.avisos("operador_cobro_vencido"), caso).toHaveLength(0);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("MP_ACCESS_TOKEN", "token-falso-de-prueba");
  vi.stubEnv("MP_WEBHOOK_SECRET", "secreto-falso-de-prueba");
  vi.stubEnv("MP_API_URL", BASE);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_COBRO_INSTRUCCIONES", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#92 · la suspensión del operador no contrata", () => {
  const intentoViejo = { suscripcionExterna: "pre-0", planId: "inicial", monto: TOTAL_INICIAL, proveedor: "mercadopago", creado: T };

  it("C1 · suspendida por el operador no contrata con Mercado Pago", async () => {
    const w = await mundo();
    w.red.rutas[`GET ${BASE}/preapproval/pre-0`] = json({ id: "pre-0", status: "pending" });
    w.red.rutas[`PUT ${BASE}/preapproval/pre-0`] = json({ id: "pre-0" });
    await w.fijarSub({ estado: "suspendida", suspendidaPor: "operador", intentos: [intentoViejo] });
    const antes = await w.sub();

    const res = await w.admin("POST", "account/subscribe", { planId: "inicial" });

    expect(res.status).toBe(409);
    expect(await res.text()).toBe(SUSPENDIDA);
    expect(w.red.llamadas).toEqual([]);
    expect(await w.sub()).toEqual(antes);
    expect(await w.avisos("operador_pago_manual")).toHaveLength(0);

    // gemelo de presencia: suspendida por impago sigue contratando y sí llama a la pasarela
    await w.fijarSub({ suspendidaPor: "impago" });
    expect((await w.admin("POST", "account/subscribe", { planId: "inicial" })).status).toBe(200);
    expect(w.red.llamadas.filter((l) => l.metodo === "POST" && l.url === `${BASE}/preapproval`)).toHaveLength(1);
  });

  it("C2 · suspendida por el operador no contrata con cobro manual", async () => {
    const w = await mundo({ cobro: "" });
    await w.fijarSub({ estado: "suspendida", suspendidaPor: "operador" });
    const antes = await w.sub();

    const res = await w.admin("POST", "account/subscribe", { planId: "inicial" });

    expect(res.status).toBe(409);
    expect(await res.text()).toBe(SUSPENDIDA);
    expect(await w.sub()).toEqual(antes);
    expect(await w.avisos("operador_pago_manual")).toHaveLength(0);

    // gemelo de presencia: suspendida por impago contrata y avisa a los operadores
    await w.fijarSub({ suspendidaPor: "impago" });
    expect((await w.admin("POST", "account/subscribe", { planId: "inicial" })).status).toBe(200);
    expect(await w.avisos("operador_pago_manual")).toHaveLength(1);
  });
});

describe("#92 · la suscripción viva tras un pago manual", () => {
  it("C3 · suspender no toca la pasarela", async () => {
    const w = await mundo();
    await pagarPorMP(w);

    const res = await w.operador("POST", `plataforma/orgs/${w.A.oid}/suspend`, { motivo: "Motivo de prueba" });

    expect(res.status).toBe(200);
    expect(await w.sub()).toMatchObject({ estado: "suspendida", suspendidaPor: "operador", suscripcionExterna: "pre-1" });
    expect(w.red.llamadas).toEqual([]);
  });

  it("C4 · el pago manual conserva la suscripción viva", async () => {
    const w = await mundo();
    await pagarPorMP(w);

    const res = await pagoManual(w);

    // la ruta `payments` responde 201 (crea el cobro); la spec dice 200 y el handler no se toca (§3 NO)
    expect(res.status).toBe(201);
    expect(await w.sub()).toMatchObject({ estado: "activa", proveedor: "manual", suscripcionExterna: "pre-1" });
    expect(w.red.llamadas).toEqual([]);
  });

  it("C5 · cancelar tras un pago manual llega a la pasarela", async () => {
    const w = await mundoC4();

    const res = await w.admin("POST", "account/cancel");

    expect(res.status).toBe(200);
    expect(puts(w)).toEqual([PUT_PRE({ status: "paused" })]);
    expect(await w.sub()).toMatchObject({ cancelarAlFinal: true, suscripcionExterna: "pre-1" });
  });

  it("C6 · cambiar de plan tras un pago manual llega a la pasarela", async () => {
    const w = await mundoC4();

    const res = await w.admin("POST", "account/change-plan", { planId: "empresa" });

    expect(res.status).toBe(200);
    expect(puts(w)).toEqual([PUT_PRE({ auto_recurring: { transaction_amount: Number(TOTAL_EMPRESA), currency_id: "CLP" } })]);
    expect(await w.sub()).toMatchObject({ planProximo: "empresa", planId: "inicial" });
  });

  it("C7 · reanudar tras un pago manual llega a la pasarela", async () => {
    const w = await mundoC4();
    expect((await w.admin("POST", "account/cancel")).status).toBe(200);
    w.red.llamadas.length = 0;

    const res = await w.admin("POST", "account/resume");

    expect(res.status).toBe(200);
    expect(puts(w)).toEqual([PUT_PRE({ status: "authorized" })]);
    expect(Object.keys(await w.sub())).not.toContain("cancelarAlFinal");
  });

  it("C8 · el cierre de la cancelación tras un pago manual llega a la pasarela", async () => {
    const w = await mundoC4();
    expect((await w.admin("POST", "account/cancel")).status).toBe(200);
    w.red.llamadas.length = 0;
    const { periodoFin } = await w.sub();

    const r = await w.correrCobros(periodoFin);

    expect(puts(w)).toEqual([PUT_PRE({ status: "cancelled" })]);
    expect(r.cerradas).toBe(1);
    expect(await w.sub()).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
  });

  it("C9 · plan a convenir con suscripción viva", async () => {
    const w = await mundoC4();
    const antes = await w.sub();

    const res = await w.admin("POST", "account/change-plan", { planId: "a-convenir" });

    expect(res.status).toBe(409);
    expect(await res.text()).toBe(A_CONVENIR);
    expect(w.red.llamadas).toEqual([]);
    expect(await w.sub()).toEqual(antes);
  });

  it("C10 · sin suscripción externa cancelar no llama a nadie", async () => {
    const w = await mundo();
    await w.fijarSub({ estado: "activa", proveedor: "manual" });

    const res = await w.admin("POST", "account/cancel");

    expect(res.status).toBe(200);
    expect(w.red.llamadas).toEqual([]);
    expect(await w.sub()).toMatchObject({ cancelarAlFinal: true });
  });

  it("C11 · la pasarela caída no cancela a medias", async () => {
    const w = await mundoC4();
    w.red.rutas[`PUT ${BASE}/preapproval/pre-1`] = json({ message: "detalle interno de la pasarela" }, 500);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const res = await w.admin("POST", "account/cancel");

    expect(res.status).toBe(500);
    const cuerpo = await res.text();
    expect(cuerpo).not.toContain("detalle interno");
    expect(cuerpo).not.toContain("Mercado Pago");
    expect(puts(w)).toEqual([PUT_PRE({ status: "paused" })]);
    expect(Object.keys(await w.sub())).not.toContain("cancelarAlFinal");
  });
});

describe("#92 · la cuenta por pasarela con el período vencido", () => {
  it("C12 · pasarela vencida hace 13 días entra en mora", async () => {
    const w = await mundoVencido();

    await w.correrCobros(CORRIDA);

    expect(puts(w)).toEqual([{ metodo: "GET", url: urlBusqueda(w.A.oid), cuerpo: undefined }]);
    expect(await w.sub()).toMatchObject({ estado: "pago_pendiente", morosaDesde: CORRIDA, motivoMora: "no recibimos el pago del período" });
    await esperaReal(60);
    const enviados = w.enviar.mock.calls.map((c) => c[0] as { para: string; asunto: string });
    expect(enviados.filter((m) => m.para === "admin@prueba.test" && m.asunto === "No pudimos cobrar tu plan")).toHaveLength(1);
    expect(enviados.filter((m) => m.para === "op1@ejemplo.test" && m.asunto === ASUNTO_VENCIDO)).toHaveLength(1);
    const aviso = await w.avisos("operador_cobro_vencido");
    expect(aviso).toHaveLength(1);
    expect(aviso[0]).toMatchObject({ canal: "correo", operadorId: w.op.id, asunto: ASUNTO_VENCIDO });
    expect(aviso[0].cuerpo).toBe(
      `Empresa Prueba no registra un pago del cobro automático desde el 10 de enero de 2027. La cuenta quedó con el pago pendiente. Revísala en la consola: ${APP}/plataforma.`,
    );

    // un aviso por entrada en mora: la corrida siguiente no repite
    await w.correrCobros("2027-01-24T15:00:00.000Z");
    expect(await w.avisos("operador_cobro_vencido")).toHaveLength(1);
  });

  it("C13 · a los 11 y a los 12 días no cambia", async () => {
    for (const dias of [11, 12]) {
      const w = await mundoVencido(new Date(Date.parse(CORRIDA) - dias * DIA_MS).toISOString());
      await w.correrCobros(CORRIDA);
      await sinMora(w, `${dias} días`);
    }
    // gemelo de presencia: un milisegundo más que 12 días exactos ya entra en mora
    const w = await mundoVencido(new Date(Date.parse(CORRIDA) - 12 * DIA_MS - 1).toISOString());
    await w.correrCobros(CORRIDA);
    expect((await w.sub()).estado).toBe("pago_pendiente");
    expect(await w.avisos("operador_cobro_vencido")).toHaveLength(1);
  });

  it("C14 · la sincronización trae el pago y no hay mora", async () => {
    const w = await mundoVencido();
    w.red.rutas[`GET ${urlBusqueda(w.A.oid)}`] = json({ results: [{ id: "pre-1", status: "authorized", external_reference: w.A.oid }] });
    w.red.rutas[`GET ${BASE}/authorized_payments/search?preapproval_id=pre-1`] = json({
      results: [{ id: "cuota-2", preapproval_id: "pre-1", status: "processed", transaction_amount: Number(TOTAL_INICIAL), debit_date: CORRIDA, payment: { id: 2, status: "approved" } }],
    });

    await w.correrCobros(CORRIDA);

    expect(w.red.llamadas.filter((l) => l.url === urlBusqueda(w.A.oid))).toHaveLength(1);
    expect(Date.parse((await w.sub()).periodoFin)).toBeGreaterThan(Date.parse(CORRIDA));
    await sinMora(w, "con pago");
  });

  it("C15 · sin sincronización no hay mora", async () => {
    const w = await mundoVencido();
    w.red.rutas[`GET ${urlBusqueda(w.A.oid)}`] = json({}, 500);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const r = await w.correrCobros(CORRIDA);

    expect(r.errores).toBeGreaterThanOrEqual(1);
    expect(w.red.llamadas.filter((l) => l.url === urlBusqueda(w.A.oid))).toHaveLength(1);
    await sinMora(w, "pasarela caída");
  });

  it("C17 · aviso a los operadores en el catálogo", () => {
    const catalogo = catalogoAvisos as unknown as Record<string, unknown>;
    const textos = TEXTOS_AVISOS as unknown as Record<string, unknown>;
    expect(catalogo.operador_cobro_vencido).toEqual({ destinatarios: "operadores", canales: ["correo"], apagable: false, asunto: ASUNTO_VENCIDO, cuerpo: CUERPO_VENCIDO });
    expect(textos.operador_cobro_vencido).toEqual({ asunto: ASUNTO_VENCIDO, cuerpo: CUERPO_VENCIDO });
  });
});

describe("#92 · la consola sabe si hay cobro automático", () => {
  it("C18 · el detalle dice si hay cobro automático", async () => {
    const w = await mundo();
    await pagarPorMP(w);
    const detalle = async (oid: string) => {
      const res = await w.operador("GET", `plataforma/orgs/${oid}`);
      expect(res.status).toBe(200);
      return (await res.json()) as Reg;
    };

    expect((await detalle(w.A.oid)).cobroAutomatico, "(a) pagada por Mercado Pago").toBe(true);

    await w.aplicar("mercadopago", { tipo: "suscripcion_cancelada", orgId: w.A.oid, idExterno: "pre-1:cancelada", suscripcionExterna: "pre-1" });
    expect((await detalle(w.A.oid)).cobroAutomatico, "(b) cancelada en la pasarela").toBe(false);

    const C = await w.registrar("Tercera Prueba", "admin@tercera.test");
    await w.fijarSub({ estado: "activa", proveedor: "manual" }, C.oid);
    expect((await detalle(C.oid)).cobroAutomatico, "(c) cobro manual sin suscripción externa").toBe(false);

    // S8: con la cancelación pedida tampoco hay cobro automático
    await w.fijarSub({ proveedor: "mercadopago", suscripcionExterna: "pre-7", cancelarAlFinal: true }, C.oid);
    expect((await detalle(C.oid)).cobroAutomatico, "(S8) con cancelarAlFinal").toBe(false);
  });
});
