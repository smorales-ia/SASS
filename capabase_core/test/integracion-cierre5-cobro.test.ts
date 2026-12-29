/**
 * Tarea 67 · bloque 8 · INT-1 (C8, C9, C11, C19 y C25): contratar, cobrar, cancelar, reanudar y volver del navegador con
 * Flow y con Lemon Squeezy, cada uno en su motor. `MemoryStore`, `LocalGateway`, correo doble y `fetch` simulado que
 * anota cada petición: nada de red. Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import { canceladaHasta } from "../src/cobro/cambios";
import { cobroFromEnv } from "../src/cobro/proveedor";
import type { Pack } from "../src/types";
import { equalDecimals } from "../src/util/chile";
import { entrarComoOperador } from "./ayudantes/operador";

type Reg = Record<string, any>;
type Ent = { id: string } & Reg;
type Cual = "flow" | "lemonsqueezy";

const APP = "https://app.prueba.test";
const FLOW = "https://flow.prueba.test/api";
const LS = "https://api.lemonsqueezy.com";
const IP = "203.0.113.7";
const CLAVE = "secreta123";
const AHORA = "2027-01-10T16:00:00.000Z";
const URL_CHECKOUT = "https://tienda.prueba.test/checkout/chk_1";
const ROL = { error: "Tu rol no permite esta acción" };
const SIN_SESION = { error: "Tu sesión terminó. Vuelve a entrar." };
const NO_EXISTE = { error: "Ruta no encontrada" };

const ENV_FLOW = { CAPABASE_COBRO: "flow", FLOW_API_URL: FLOW, FLOW_API_KEY: "clave-api-prueba", FLOW_SECRET_KEY: "secreto-prueba", CAPABASE_APP_URL: APP };
const ENV_LS = { CAPABASE_COBRO: "lemonsqueezy", LEMONSQUEEZY_API_KEY: "ls_clave_prueba", LEMONSQUEEZY_STORE_ID: "1234", LEMONSQUEEZY_WEBHOOK_SECRET: "secreto_prueba", CAPABASE_APP_URL: APP };
const ENV_MP = { CAPABASE_COBRO: "mercadopago", MP_ACCESS_TOKEN: "token-mp-prueba", MP_WEBHOOK_SECRET: "secreto-mp-prueba", CAPABASE_APP_URL: APP };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const plan = (id: string, precioMensual: string, orden: number, extra: Reg = {}) => ({ id, nombre: id, descripcion: "", precioMensual, limites: { trabajosMes: 100, miembros: 10 }, visible: true, orden, ...extra });

// ───────────── los simuladores ─────────────
interface Peticion {
  metodo: string;
  url: string;
  ruta: string;
  params: Record<string, string>;
  cuerpo: any;
}
let peticiones: Peticion[] = [];
let orgDeE = "";
let estadoLs = "active";
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/json" } });

function responder(metodo: string, u: URL, params: Record<string, string>): Response {
  if (u.href.startsWith(`${FLOW}/`)) {
    const servicio = u.pathname.slice("/api/".length);
    const sus = { subscriptionId: "sus_flow_1", external_subscription_id: orgDeE, status: 1, invoices: [] };
    const rutas: Record<string, () => Response> = {
      "plans/get": () => json({ code: 400, message: "no existe" }, 400),
      "plans/create": () => json({ planId: params.planId, amount: Number(params.amount) }),
      "customer/create": () => json({ customerId: "cus_1" }),
      "customer/register": () => json({ url: "https://flow.prueba.test/app/register", token: "tok_reg_1" }),
      "customer/getRegisterStatus": () => json({ status: "1", customerId: "cus_1" }),
      "subscription/create": () => json({ subscriptionId: "sus_flow_1" }),
      "subscription/get": () => json(sus),
      "subscription/cancel": () => json(sus),
      "payment/getStatus": () => json({ flowOrder: 9001, commerceOrder: "inv_1", status: 2, amount: 58310, currency: "CLP", paymentData: { date: "2027-01-10 12:00:00" } }),
      "invoice/get": () => json({ id: "inv_1", subscriptionId: "sus_flow_1", amount: 58310, due_date: "2027-01-12", payment: null }),
      "invoice/getOverDue": () => json({ total: 0, hasMore: 0, data: [] }),
    };
    return rutas[servicio]?.() ?? json({}, 404);
  }
  if (u.origin === LS) {
    if (metodo === "POST" && u.pathname === "/v1/checkouts") return json({ data: { type: "checkouts", id: "chk_1", attributes: { url: URL_CHECKOUT } } }, 201);
    if (u.pathname === "/v1/subscription-invoices/inv_1")
      return json({ data: { type: "subscription-invoices", id: "inv_1", attributes: { store_id: 1234, subscription_id: "sub_1", status: "paid", total: 4900, currency: "USD", created_at: "2027-01-10T15:00:00Z" } } });
    if (u.pathname === "/v1/subscriptions/sub_1") return json({ data: { type: "subscriptions", id: "sub_1", attributes: { store_id: 1234, variant_id: 111, status: estadoLs, cancelled: estadoLs === "cancelled" } } });
  }
  return json({}, 404);
}

const dirs: string[] = [];
beforeEach(() => {
  peticiones = [];
  orgDeE = "";
  estadoLs = "active";
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(AHORA));
  for (const k of ["CAPABASE_IVA", "CAPABASE_COBRO", "CAPABASE_OPERADOR_IPS", "CAPABASE_OPERADOR_EMAIL", "CAPABASE_DIAS_PRUEBA", "CAPABASE_PLAN_PRUEBA", "CAPABASE_DIAS_GRACIA"]) vi.stubEnv(k, "");
  vi.stubEnv("CAPABASE_APP_URL", APP);
  for (const k of ["error", "info", "warn"] as const) vi.spyOn(console, k).mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (entrada: unknown, init: RequestInit = {}) => {
    const u = new URL(String(entrada));
    const metodo = (init.method ?? "GET").toUpperCase();
    const texto = init.body == null ? "" : String(init.body);
    const cuerpo = texto.startsWith("{") ? JSON.parse(texto) : undefined;
    const params = Object.fromEntries(metodo === "GET" ? u.searchParams : new URLSearchParams(cuerpo ? "" : texto));
    peticiones.push({ metodo, url: u.href, ruta: u.pathname, params, cuerpo });
    return responder(metodo, u, params);
  });
});
afterEach(async () => {
  await new Promise((r) => setTimeout(r, 40));
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true, maxRetries: 3 });
});

// ───────────── el motor ─────────────
async function mundo(cual: Cual) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cierre5-cobro-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const planes = cual === "flow" ? [plan("profesional", "49000", 1)] : [plan("estudio", "49000", 1), plan("basico", "19000", 2)];
  for (const p of planes) await store.collection<any>("planes").insert(p);
  const correo = { proveedor: "brevo", enviar: vi.fn(async () => undefined) } as unknown as Correo;
  const cobro = cobroFromEnv(cual === "flow" ? ENV_FLOW : ENV_LS, { producto: "Producto Prueba" });
  expect(cobro.id).toBe(cual);
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro } as never);
  await app.whenReady();
  const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;

  const llamar = async (metodo: string, ruta: string, init: { cookie?: string; body?: unknown; crudo?: string; cabeceras?: Record<string, string> } = {}) => {
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: {
        "x-forwarded-for": IP,
        ...(init.cookie ? { cookie: init.cookie } : {}),
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(init.cabeceras ?? {}),
      },
      body: init.crudo ?? (init.body === undefined ? undefined : JSON.stringify(init.body)),
    });
    return h[metodo](req, { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) });
  };
  const ok = async (metodo: string, ruta: string, init: Parameters<typeof llamar>[2] = {}, status = 200): Promise<any> => {
    const res = await llamar(metodo, ruta, init);
    const texto = await res.text();
    expect(res.status, `${metodo} ${ruta}: ${texto}`).toBe(status);
    return JSON.parse(texto);
  };

  const res = await llamar("POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: CLAVE } });
  expect(res.status).toBe(201);
  const admin = (res.headers.get("set-cookie") ?? "").split(";")[0];
  const alta = (await res.json()) as { org: { id: string }; user: { id: string } };
  const oid = alta.org.id;
  orgDeE = oid;
  await store.collection<Ent>("users").update(alta.user.id, (u) => void (u.correoVerificado = true));
  const persona = async (id: string, email: string, role: "editor" | "lector") => {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name: id, role, correoVerificado: true, passwordHash: await hashPassword(CLAVE), createdAt: AHORA });
    const r = await llamar("POST", "auth/login", { body: { email, password: CLAVE } });
    expect(r.status).toBe(200);
    return (r.headers.get("set-cookie") ?? "").split(";")[0];
  };
  const editora = await persona("u_editora", "editora@prueba.test", "editor");
  const lector = await persona("u_lector", "lector@prueba.test", "lector");

  const subs = store.paraEmpresa(oid).collection<Ent>("suscripciones");
  const sus = async () => structuredClone((await subs.find())[0]);
  const eventos = async () => store.collection<Ent>("eventos_cobro").find();
  const cobros = async () => store.paraEmpresa(oid).collection<Ent>("cobros").find();
  const avisos = async () => (await store.paraEmpresa(oid).collection<Ent>("avisos").find()).filter((a) => a.evento === "pago_recibido");
  const operador = () => entrarComoOperador(app, h as never, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP });
  await new Promise((r) => setTimeout(r, 40)); // los correos del alta no son de esta prueba

  return { app, store, llamar, ok, oid, admin, editora, lector, subs, sus, eventos, cobros, avisos, operador };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

const PERFIL_CL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Falsa 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };
const flowNotifica = (w: Mundo, cuerpo: string) => w.llamar("POST", "cobro/flow/notificacion", { crudo: cuerpo, cabeceras: { "content-type": "application/x-www-form-urlencoded" } });
const lsNotifica = (w: Mundo, evento: string, data: Reg, custom: Reg, secreto = "secreto_prueba") => {
  const crudo = JSON.stringify({ meta: { event_name: evento, custom_data: custom }, data });
  return w.llamar("POST", "cobro/lemonsqueezy/notificacion", {
    crudo,
    cabeceras: { "content-type": "application/json", "x-event-name": evento, "x-signature": createHmac("sha256", secreto).update(crudo).digest("hex") },
  });
};
const facturaLs = { type: "subscription-invoices", id: "inv_1", attributes: { store_id: 1234, subscription_id: "sub_1" } };
const suscripcionLs = { type: "subscriptions", id: "sub_1", attributes: { store_id: 1234 } };

describe("#67 INT-1 · cobro", { timeout: 60_000 }, () => {
  it("C8 · con Flow se contrata, se cobra en CLP, se cancela y no se reanuda", async () => {
    const w = await mundo("flow");
    await w.ok("PUT", "account/billing-profile", { cookie: w.admin, body: PERFIL_CL });
    expect((await w.sus()).estado).toBe("prueba");

    // (1)
    const contratado = await w.ok("POST", "account/subscribe", { cookie: w.admin, body: { planId: "profesional" } });
    expect(contratado.tipo).toBe("redirigir");
    expect(contratado.url.endsWith("?token=tok_reg_1")).toBe(true);

    // (2)
    const primera = await flowNotifica(w, "token=tok_pago_1");
    expect(primera.status).toBe(200);
    expect(await primera.json()).toEqual({ ok: true });
    expect(await w.sus()).toMatchObject({ estado: "activa", planId: "profesional", proveedor: "flow", suscripcionExterna: "sus_flow_1" });
    expect((await w.eventos()).map((e) => e.id)).toEqual(["flow:9001"]);
    const cobros = await w.cobros();
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ monto: "58310", moneda: "CLP" });
    expect(cobros[0].neto).toBeTruthy();
    expect(cobros[0].iva).toBeTruthy();
    await new Promise((r) => setTimeout(r, 60));
    const avisos = await w.avisos();
    expect(avisos.length).toBeGreaterThan(0);
    expect(JSON.stringify(avisos)).not.toContain("US$");

    const segunda = await flowNotifica(w, "token=tok_pago_1");
    expect(segunda.status).toBe(200);
    expect(await segunda.json()).toEqual({ ok: true });
    await new Promise((r) => setTimeout(r, 60));
    expect(await w.eventos()).toHaveLength(1);
    expect(await w.cobros()).toHaveLength(1);
    expect(await w.avisos()).toHaveLength(avisos.length);

    // (3)
    peticiones = [];
    await w.ok("POST", "account/cancel", { cookie: w.admin });
    const bajas = peticiones.filter((p) => p.ruta.endsWith("/subscription/cancel"));
    expect(bajas).toHaveLength(1);
    expect(bajas[0].metodo).toBe("POST");
    expect(bajas[0].params).toMatchObject({ subscriptionId: "sus_flow_1", at_period_end: "1" });
    expect((await w.sus()).cancelarAlFinal).toBe(true);

    // (4)
    const cuenta = await w.ok("GET", "account", { cookie: w.admin });
    expect(cuenta.sinReanudar).toBe(true);
    expect(cuenta.plan).not.toHaveProperty("precioUsd");

    // (5)
    peticiones = [];
    const { periodoFin } = await w.sus();
    const reanudar = await w.ok("POST", "account/resume", { cookie: w.admin }, 409);
    expect(reanudar.error).toBe(canceladaHasta(periodoFin));
    expect(reanudar.error.startsWith("Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar.")).toBe(true);
    expect(peticiones).toEqual([]);
    expect((await w.sus()).cancelarAlFinal).toBe(true);

    // (6)
    const op = await w.operador();
    const resumen = await w.ok("GET", "plataforma/summary", { cookie: op.cookie });
    expect(equalDecimals(resumen.cobrosMes, "58310"), `cobrosMes ${resumen.cobrosMes}`).toBe(true);
    expect(resumen).not.toHaveProperty("cobrosMesUsd");
  });

  it("C9 · con Lemon Squeezy se contrata, se cobra en USD, se cancela y se reanuda", async () => {
    const w = await mundo("lemonsqueezy");
    const op = await w.operador();
    expect((await w.sus()).estado).toBe("prueba");

    // (1) y (2)
    await w.ok("PATCH", "plataforma/plans/estudio", { cookie: op.cookie, body: { idsProveedor: { lemonsqueezy: "111" }, precioUsd: "49.00" } });
    await w.ok("PUT", "account/billing-profile", { cookie: w.admin, body: { pais: "Uruguay", nombreLegal: "Empresa Prueba LLC", direccion: "Calle Falsa 123", correoFacturacion: "facturas@prueba.test" } });

    // (3)
    const contratado = await w.ok("POST", "account/subscribe", { cookie: w.admin, body: { planId: "estudio" } });
    expect(contratado).toMatchObject({ tipo: "redirigir", url: URL_CHECKOUT });
    const checkout = peticiones.filter((p) => p.ruta === "/v1/checkouts");
    expect(checkout).toHaveLength(1);
    expect(checkout[0].cuerpo.data.relationships.variant.data.id).toBe("111");
    expect(JSON.stringify(checkout[0].cuerpo)).not.toContain("custom_price");
    const intento = checkout[0].cuerpo.data.attributes.checkout_data.custom.intento as string;
    const custom = { org_id: w.oid, intento };

    // (4)
    const pago = await lsNotifica(w, "subscription_payment_success", facturaLs, custom);
    expect(pago.status).toBe(200);
    expect(await pago.json()).toEqual({ ok: true });
    expect(await w.sus()).toMatchObject({ estado: "activa", planId: "estudio", proveedor: "lemonsqueezy", suscripcionExterna: "sub_1" });
    expect((await w.eventos()).map((e) => e.id)).toEqual(["lemonsqueezy:inv_1"]);
    const cobros = await w.cobros();
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ monto: "49.00", moneda: "USD" });
    expect(Object.keys(cobros[0])).not.toContain("neto");
    expect(Object.keys(cobros[0])).not.toContain("iva");
    await new Promise((r) => setTimeout(r, 60));
    expect(JSON.stringify(await w.avisos())).toContain("US$ 49.00");

    // (5)
    const cuenta = await w.ok("GET", "account", { cookie: w.admin });
    expect(cuenta.plan.precioUsd).toBe("49.00");
    expect(cuenta).not.toHaveProperty("sinReanudar");

    // (6)
    peticiones = [];
    await w.ok("POST", "account/cancel", { cookie: w.admin });
    expect(peticiones.map((p) => `${p.metodo} ${p.ruta}`)).toEqual(["DELETE /v1/subscriptions/sub_1"]);
    expect((await w.sus()).cancelarAlFinal).toBe(true);

    // (7)
    estadoLs = "cancelled";
    const antes = await w.sus();
    expect((await lsNotifica(w, "subscription_cancelled", suscripcionLs, custom)).status).toBe(200);
    expect(await w.sus()).toEqual(antes);

    // (8)
    peticiones = [];
    await w.ok("POST", "account/resume", { cookie: w.admin });
    const reanudadas = peticiones.filter((p) => p.metodo === "PATCH");
    expect(reanudadas).toHaveLength(1);
    expect(reanudadas[0].ruta).toBe("/v1/subscriptions/sub_1");
    expect(reanudadas[0].cuerpo.data.attributes.cancelled).toBe(false);
    expect((await w.sus()).cancelarAlFinal).toBeFalsy();

    // (9)
    await w.ok("POST", `plataforma/orgs/${w.oid}/night-work`, { cookie: op.cookie, body: { habilitado: true, motivo: "Prueba" } });
    const detalle = await w.ok("GET", `plataforma/orgs/${w.oid}`, { cookie: op.cookie });
    expect(detalle.trabajoNocturno).toBe(true);
    expect(detalle.perfilFacturacion).toMatchObject({ pais: "Uruguay", nombreLegal: "Empresa Prueba LLC" });

    // (10)
    const resumen = await w.ok("GET", "plataforma/summary", { cookie: op.cookie });
    expect(equalDecimals(resumen.cobrosMesUsd, "49.00"), `cobrosMesUsd ${resumen.cobrosMesUsd}`).toBe(true);
    expect(equalDecimals(resumen.ingresoMensualUsd, "49.00"), `ingresoMensualUsd ${resumen.ingresoMensualUsd}`).toBe(true);
  });

  it("C11 · roles y notificaciones ajenas con Flow y Lemon Squeezy", async () => {
    const motores = [
      { cual: "flow" as const, planId: "profesional", externa: "sus_flow_1" },
      { cual: "lemonsqueezy" as const, planId: "estudio", externa: "sub_1" },
    ];
    for (const { cual, planId, externa } of motores) {
      const w = await mundo(cual);
      if (cual === "lemonsqueezy") {
        await w.store.collection<Ent>("planes").update("estudio", (p) => void Object.assign(p, { idsProveedor: { lemonsqueezy: "111" }, precioUsd: "49.00" }));
      }
      const [previa] = await w.subs.find();
      await w.subs.update(previa.id, (s) =>
        void Object.assign(s, { planId, estado: "activa", proveedor: cual, suscripcionExterna: externa, cancelarAlFinal: true, periodoInicio: "2026-12-20T15:00:00.000Z", periodoFin: "2027-01-20T15:00:00.000Z" }),
      );
      const foto = async () => JSON.stringify([await w.sus(), await w.eventos(), await w.cobros()]);
      const antes = await foto();
      peticiones = [];

      for (const [ruta, body] of [["account/subscribe", { planId }], ["account/cancel", undefined], ["account/resume", undefined]] as const) {
        for (const [quien, cookie] of [["editora", w.editora], ["lector", w.lector]] as const) {
          expect(await w.ok("POST", ruta, { cookie, body }, 403), `${cual} ${quien} ${ruta}`).toEqual(ROL);
        }
        expect(await w.ok("POST", ruta, { body }, 401), `${cual} sin cookie ${ruta}`).toEqual(SIN_SESION);
      }

      if (cual === "flow") {
        const ajena = await lsNotifica(w, "subscription_payment_success", facturaLs, { org_id: w.oid });
        expect(ajena.status).toBe(404);
        expect(await ajena.json()).toEqual(NO_EXISTE);
        expect((await flowNotifica(w, "token=")).status).toBe(401);
      } else {
        const ajena = await flowNotifica(w, "token=tok_pago_1");
        expect(ajena.status).toBe(404);
        expect(await ajena.json()).toEqual(NO_EXISTE);
        expect((await lsNotifica(w, "subscription_payment_success", facturaLs, { org_id: w.oid }, "otro_secreto")).status).toBe(401);
      }

      expect(peticiones, cual).toEqual([]);
      expect(await foto(), cual).toBe(antes);

      const { items } = await w.ok("GET", "plans");
      expect(items.length).toBeGreaterThan(0);
      for (const p of items) expect(p).not.toHaveProperty("idsProveedor");
      if (cual === "lemonsqueezy") expect(items.find((p: Reg) => p.id === "estudio").precioUsd).toBe("49.00");
      else for (const p of items) expect(p).not.toHaveProperty("precioUsd");
    }
  });

  it("C19 · la vuelta de Flow y de Lemon Squeezy lleva a Plan y facturación", async () => {
    const destino = `${APP}/configuracion/plan?pago=confirmando`;
    const redirige = async (res: Response, que: string) => {
      expect(res.status, que).toBe(303);
      expect(res.headers.get("Location"), que).toBe(destino);
    };
    const flow = await mundo("flow");
    peticiones = [];
    await redirige(await flow.llamar("GET", "cobro/flow/vuelta?token=tok_reg_1"), "GET flow");
    expect(peticiones.map((p) => `${p.metodo} ${p.ruta}`)).toEqual(["GET /api/customer/getRegisterStatus"]);
    expect(peticiones[0].params.token).toBe("tok_reg_1");
    peticiones = [];
    await redirige(await flow.llamar("POST", "cobro/flow/vuelta", { crudo: "token=tok_reg_2", cabeceras: { "content-type": "application/x-www-form-urlencoded" } }), "POST flow");
    expect(peticiones).toEqual([]);
    const ajenaUno = await flow.llamar("GET", "cobro/lemonsqueezy/vuelta");
    expect(ajenaUno.status).toBe(404);
    expect(await ajenaUno.json()).toEqual(NO_EXISTE);
    expect([await flow.eventos(), await flow.cobros()]).toEqual([[], []]);

    const ls = await mundo("lemonsqueezy");
    peticiones = [];
    await redirige(await ls.llamar("GET", "cobro/lemonsqueezy/vuelta"), "GET lemonsqueezy");
    expect(peticiones).toEqual([]);
    const ajenaDos = await ls.llamar("GET", "cobro/flow/vuelta");
    expect(ajenaDos.status).toBe(404);
    expect(await ajenaDos.json()).toEqual(NO_EXISTE);
    expect([await ls.eventos(), await ls.cobros()]).toEqual([[], []]);
  });

  it("C25 · cada proveedor se elige por sus variables y solo Flow declara que no reanuda", () => {
    const aviso = vi.mocked(console.warn);
    aviso.mockClear();
    const casos = [
      { env: ENV_FLOW, id: "flow", sinReanudar: true },
      { env: ENV_LS, id: "lemonsqueezy", sinReanudar: undefined },
      { env: ENV_MP, id: "mercadopago", sinReanudar: undefined },
    ];
    for (const { env, id, sinReanudar } of casos) {
      const p = cobroFromEnv(env, { producto: "Producto Prueba" });
      expect(p.id).toBe(id);
      expect((p as unknown as Reg).sinReanudar, id).toBe(sinReanudar);
      const texto = JSON.stringify(p);
      for (const [k, v] of Object.entries(env)) if (k !== "CAPABASE_COBRO") expect(texto, `${id} ${k}`).not.toContain(v);
    }
    expect(aviso).not.toHaveBeenCalled();

    const manual = cobroFromEnv({ ...ENV_LS, CAPABASE_COBRO: "flow" }, { producto: "Producto Prueba" });
    expect(manual.id).toBe("manual");
    expect(aviso).toHaveBeenCalledTimes(1);
    const dicho = aviso.mock.calls[0].join(" ");
    expect(dicho).toContain("FLOW_API_KEY");
    expect(dicho).not.toContain("ls_clave_prueba");
    expect(dicho).not.toContain("secreto_prueba");
    for (const v of Object.values(ENV_LS).filter((x) => x !== "lemonsqueezy")) expect(JSON.stringify(manual)).not.toContain(v);
  });
});
