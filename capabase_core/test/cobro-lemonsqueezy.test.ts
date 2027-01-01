/**
 * #67 RF-44 · adaptador de cobro Lemon Squeezy (C1 a C10) y batería de contrato en USD. Datos inventados (RO-86). Nada de
 * red: `fetch` es un simulador, el correo es un doble y la base es un MemoryStore. El adaptador se obtiene con
 * `cobroFromEnv`, como lo arma el motor.
 *
 * Formas que simula (JSON:API; lo por confirmar, spec §6):
 *   POST /v1/checkouts                       `{ data: { id, attributes: { url } } }`
 *   GET  /v1/subscription-invoices/{id}      `{ data: { id, attributes: { subscription_id, status, total, currency, created_at } } }`
 *   GET  /v1/subscription-invoices?filter…   `{ data: [factura] }`
 *   GET  /v1/subscriptions/{id}              `{ data: { id, attributes: { variant_id, status } } }`
 *   Notificación                             `{ meta: { event_name, custom_data }, data: { type, id, attributes } }` con `x-signature`
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { casosContrato, probarContrato, type ArnesContrato } from "../src/cobro/contrato.test-kit";
import { MOTIVO_DEVUELTO } from "../src/cobro/morosidad";
import { cobroFromEnv, type EventoCobro, type NotificacionCobro, type ProveedorCobro } from "../src/cobro/proveedor";
import type { Org, Pack, Plan, Suscripcion } from "../src/types";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Arnes = ArnesContrato & { moneda?: "CLP" | "USD" };

const API = "https://api.lemonsqueezy.com";
const APP = "https://app.prueba";
const APIKEY = "ls_clave_prueba";
const SECRETO = "secreto_prueba";
const ENV: Record<string, string> = {
  CAPABASE_COBRO: "lemonsqueezy",
  LEMONSQUEEZY_API_KEY: APIKEY,
  LEMONSQUEEZY_STORE_ID: "1234",
  LEMONSQUEEZY_WEBHOOK_SECRET: SECRETO,
  CAPABASE_APP_URL: APP,
};
const URL_CHECKOUT = "https://tienda.prueba.test/checkout/chk_1";
const SIN_SUSCRIPCION = "No encontramos una suscripción activa para cambiar. Vuelve a contratar un plan.";
const A_CONVENIR = "Este plan es a convenir. Escríbenos para coordinar el cambio.";

const planDe = (id: string, precioMensual: string, variante: string, precioUsd: string) =>
  ({ id, nombre: id, descripcion: "", precioMensual, limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1, idsProveedor: { lemonsqueezy: variante }, precioUsd }) as unknown as Plan;
const ESTUDIO = planDe("estudio", "49000", "111", "49.00");
const PROFESIONAL = planDe("profesional", "99000", "222", "99.00");
const SIN_VARIANTE = { id: "basico", nombre: "Básico", descripcion: "", precioMensual: "19000", limites: { trabajosMes: 10, miembros: 1 }, visible: true, orden: 2 } as Plan;

const PERFIL = { razonSocial: "", rut: "", giro: "", direccion: "Calle Falsa 123", comuna: "", correoFacturacion: "facturas@prueba.test", pais: "Uruguay", nombreLegal: "Empresa Prueba LLC" };
const ORG = { id: "org_1", name: "Empresa Prueba", packId: "demo", settings: { language: "es", defaultFormat: "docx", defaultLevel: "equilibrado", notifyByEmail: false, retentionDays: 90 }, createdAt: "2026-12-01T12:00:00.000Z", perfilFacturacion: PERFIL } as unknown as Org;
const SUS = {
  id: "sus_org_1",
  orgId: "org_1",
  planId: "estudio",
  estado: "activa",
  proveedor: "lemonsqueezy",
  suscripcionExterna: "sub_1",
  pruebaHasta: "2026-12-01T00:00:00.000Z",
  periodoInicio: "2026-12-10T15:00:00.000Z",
  periodoFin: "2027-01-10T15:00:00.000Z",
} as Suscripcion;

// ───────────── el simulador de Lemon Squeezy ─────────────
interface Peticion {
  metodo: string;
  url: string;
  ruta: string;
  cabeceras: Headers;
  cuerpo: any;
  init: RequestInit;
}
interface Opciones {
  /** Cambia la respuesta de la factura consultada por id */
  factura?: Reg;
  estadoSuscripcion?: string;
  /** Toda petición responde 500 */
  caido?: boolean;
}

const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/vnd.api+json" } });

const factura = (id: string, status: string, total: number) => ({
  type: "subscription-invoices",
  id,
  attributes: { store_id: 1234, subscription_id: "sub_1", status, total, currency: "USD", created_at: "2027-01-10T15:00:00Z" },
});
const FACTURAS: Record<string, ReturnType<typeof factura>> = {
  inv_1: factura("inv_1", "paid", 4900),
  inv_no: factura("inv_no", "failed", 4900),
  inv_dev: factura("inv_dev", "refunded", 4900),
  inv_2: factura("inv_2", "paid", 9900),
};
const suscripcionLs = (status: string) => ({ data: { type: "subscriptions", id: "sub_1", attributes: { store_id: 1234, variant_id: 111, status, cancelled: status === "cancelled" } } });

function simulador(o: Opciones = {}) {
  const peticiones: Peticion[] = [];
  const fn = async (entrada: unknown, init: RequestInit = {}): Promise<Response> => {
    const url = String(entrada);
    const u = new URL(url);
    const metodo = (init.method ?? "GET").toUpperCase();
    const cuerpo = typeof init.body === "string" && init.body ? JSON.parse(init.body) : undefined;
    peticiones.push({ metodo, url, ruta: u.pathname, cabeceras: new Headers(init.headers), cuerpo, init });
    if (o.caido) return new Response("detalle interno", { status: 500 });
    if (u.origin !== API) return json({}, 404);
    if (metodo === "POST" && u.pathname === "/v1/checkouts") return json({ data: { type: "checkouts", id: "chk_1", attributes: { url: URL_CHECKOUT } } }, 201);
    if (metodo === "GET" && u.pathname === "/v1/subscription-invoices") {
      const items = u.searchParams.get("filter[subscription_id]") === "sub_1" ? [FACTURAS.inv_2] : [];
      return json({ data: items, meta: { page: { currentPage: 1, lastPage: 1, total: items.length } } });
    }
    if (metodo === "GET" && u.pathname.startsWith("/v1/subscription-invoices/")) {
      const f = FACTURAS[u.pathname.split("/").pop()!];
      return f ? json({ data: { ...f, attributes: { ...f.attributes, ...o.factura } } }) : json({}, 404);
    }
    if (u.pathname === "/v1/subscriptions/sub_1") return json(suscripcionLs(o.estadoSuscripcion ?? "active"));
    return json({}, 404);
  };
  return { fetch: fn as unknown as typeof fetch, peticiones };
}
function simular(o: Opciones = {}) {
  const s = simulador(o);
  vi.stubGlobal("fetch", s.fetch);
  return s;
}
const orden = (l: Peticion[]) => l.map((p) => `${p.metodo} ${p.ruta}`);

const firmar = (cuerpo: string, secreto = SECRETO) => createHmac("sha256", secreto).update(cuerpo).digest("hex");
const cuerpoDe = (evento: string, tipo: string, id: string) =>
  JSON.stringify({ meta: { event_name: evento, custom_data: { org_id: "org_1", intento: "int_1" } }, data: { type: tipo, id, attributes: { store_id: 1234, subscription_id: "sub_1" } } });
const conFirma = (cuerpo: string, firma: string | undefined, evento = "subscription_payment_success"): NotificacionCobro => ({
  cabeceras: { "content-type": "application/json", "x-event-name": evento, ...(firma === undefined ? {} : { "x-signature": firma }) },
  query: {},
  cuerpo,
});
const firmada = (evento: string, tipo: string, id: string) => {
  const cuerpo = cuerpoDe(evento, tipo, id);
  return conFirma(cuerpo, firmar(cuerpo), evento);
};
const pagoDe = (id: string) => firmada("subscription_payment_success", "subscription-invoices", id);

/** El adaptador tal como lo elige el motor con las variables completas */
function adaptador(): ProveedorCobro {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const a = cobroFromEnv(ENV, { producto: "Producto Prueba" });
  expect(a.id, "cobroFromEnv no eligió lemonsqueezy").toBe("lemonsqueezy");
  return a;
}
async function errorDe(p: () => Promise<unknown>): Promise<any> {
  try {
    await p();
  } catch (e) {
    return e;
  }
  return undefined;
}

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse("2027-01-15T12:00:00.000Z"));
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

// ───────────── C2 · la batería de contrato en USD ─────────────
const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

function armarArnes(): Arnes {
  const sim = simulador();
  const peticiones: ArnesContrato["peticiones"] = [];
  const anotado = (async (entrada: unknown, init: RequestInit = {}) => {
    peticiones.push({ metodo: (init.method ?? "GET").toUpperCase(), url: String(entrada) });
    return sim.fetch(entrada as string, init);
  }) as typeof fetch;
  const aviso = console.warn;
  console.warn = () => undefined;
  const ls = cobroFromEnv(ENV, { producto: "Producto Prueba" });
  console.warn = aviso;

  let listo: Promise<{ app: Capabase; store: MemoryStore }> | undefined;
  const base = () =>
    (listo ??= (async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-ls-"));
      dirs.push(dir);
      const store = new MemoryStore();
      for (const p of [ESTUDIO, PROFESIONAL]) await store.collection<any>("planes").insert(structuredClone(p));
      const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
      const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro: ls } as never);
      await app.whenReady();
      await store.collection<Ent>("orgs").insert(structuredClone(ORG) as never);
      await store.collection<Ent>("users").insert({ id: "usr_arnes", orgId: ORG.id, email: "admin@prueba.test", name: "Ana Prueba", role: "admin", passwordHash: "x", createdAt: ORG.createdAt });
      await store.paraEmpresa(ORG.id).collection<Ent>("suscripciones").insert(structuredClone(SUS) as never);
      return { app, store };
    })());

  return {
    moneda: "USD",
    adaptador: ls,
    org: ORG,
    plan: ESTUDIO,
    suscripcion: SUS,
    fetch: anotado,
    peticiones,
    notificaciones: {
      valida: pagoDe("inv_1"),
      firmaInvalida: conFirma(cuerpoDe("subscription_payment_success", "subscription-invoices", "inv_1"), firmar("otro cuerpo")),
      rechazo: firmada("subscription_payment_failed", "subscription-invoices", "inv_no"),
      devolucion: firmada("subscription_payment_refunded", "subscription-invoices", "inv_dev"),
    },
    intentoAbandonado: "sub_abandonada",
    pagoInformado: { idExterno: "inv_1", monto: "49.00", suscripcionExterna: "sub_1" },
    pagoPerdido: { idExterno: "inv_2", monto: "99.00", suscripcionExterna: "sub_1" },
    esperadas: {
      cambiarPlan: { metodo: "PATCH", url: "/v1/subscriptions/sub_1" },
      cancelar: { metodo: "DELETE", url: "/v1/subscriptions/sub_1" },
      reanudar: { metodo: "PATCH", url: "/v1/subscriptions/sub_1" },
    },
    aplicar: async (eventos: EventoCobro[]) => void (await ((await base()).app as any).cobro.aplicar(ls.id, eventos)),
    contarCobros: async () => (await (await base()).store.paraEmpresa(ORG.id).collection("cobros").find()).length,
  };
}

probarContrato("RF-44 · Lemon Squeezy", armarArnes());

describe("#67 RF-44 · adaptador Lemon Squeezy", () => {
  it("C1 · se elige con sus variables y sin ellas cae a manual", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const a = cobroFromEnv(ENV, { producto: "Producto Prueba" });
    expect(a.id).toBe("lemonsqueezy");
    expect(aviso).not.toHaveBeenCalled();
    const serializado = JSON.stringify(a);
    expect(serializado).toContain("lemonsqueezy");
    for (const valor of [APIKEY, SECRETO]) expect(serializado).not.toContain(valor);

    for (const falta of ["LEMONSQUEEZY_STORE_ID", "LEMONSQUEEZY_API_KEY", "LEMONSQUEEZY_WEBHOOK_SECRET", "CAPABASE_APP_URL"]) {
      aviso.mockClear();
      expect(cobroFromEnv({ ...ENV, [falta]: "" }).id, falta).toBe("manual");
      expect(aviso, falta).toHaveBeenCalledTimes(1);
      const texto = aviso.mock.calls[0].join(" ");
      for (const parte of ["CAPABASE_COBRO", falta, "manual"]) expect(texto, falta).toContain(parte);
      for (const valor of [APIKEY, SECRETO]) expect(texto, falta).not.toContain(valor);
    }
  });

  it("C2 · la batería en USD trae sus seis casos sobre el adaptador lemonsqueezy", () => {
    const arnes = armarArnes();
    expect(arnes.adaptador.id).toBe("lemonsqueezy");
    expect(casosContrato(arnes)).toHaveLength(6);
  });

  it("C3 · contratar crea un checkout con la variante y la empresa", async () => {
    const s = simular();
    const r = await adaptador().iniciar(ORG, ESTUDIO);
    expect(orden(s.peticiones)).toEqual(["POST /v1/checkouts"]);
    const p = s.peticiones[0];
    expect(p.url).toBe(`${API}/v1/checkouts`);
    expect(p.cabeceras.get("authorization")).toBe(`Bearer ${APIKEY}`);
    expect(p.cabeceras.get("accept")).toBe("application/vnd.api+json");
    expect(p.cabeceras.get("content-type")).toBe("application/vnd.api+json");
    const d = p.cuerpo.data;
    expect(d.relationships.store.data.id).toBe("1234");
    expect(d.relationships.variant.data.id).toBe("111");
    expect(d.attributes.checkout_data.custom.org_id).toBe("org_1");
    const intento = d.attributes.checkout_data.custom.intento;
    expect(typeof intento).toBe("string");
    expect(intento.trim()).not.toBe("");
    expect(d.attributes.product_options.redirect_url).toBe(`${APP}/api/cobro/lemonsqueezy/vuelta`);
    expect(JSON.stringify(p.cuerpo)).not.toContain("custom_price");
    expect(r).toEqual({ tipo: "redirigir", url: URL_CHECKOUT, idExterno: intento });
  });

  it("C4 · firma inválida 401 sin consultar", async () => {
    const s = simular();
    const a = adaptador();
    const cuerpo = cuerpoDe("subscription_payment_success", "subscription-invoices", "inv_1");
    const casos: Array<[string, NotificacionCobro]> = [
      ["sin x-signature", conFirma(cuerpo, undefined)],
      ["firma de otro secreto", conFirma(cuerpo, firmar(cuerpo, "otro_secreto"))],
      ["un byte del cuerpo cambiado", conFirma(cuerpo.replace("int_1", "int_2"), firmar(cuerpo))],
      ["firma corta", conFirma(cuerpo, "abc")],
    ];
    for (const [nombre, n] of casos) {
      const e = await errorDe(() => a.procesarNotificacion(n));
      expect(e?.status, nombre).toBe(401);
      expect(s.peticiones, nombre).toHaveLength(0);
    }
    // gemelo de presencia: con la firma buena pasa a la consulta
    await a.procesarNotificacion(conFirma(cuerpo, firmar(cuerpo)));
    expect(s.peticiones.length).toBeGreaterThan(0);
    const fuente = readFileSync(fileURLToPath(new URL("../src/cobro/lemonsqueezy.ts", import.meta.url)), "utf8");
    expect(fuente).toContain("timingSafeEqual");
  });

  it("C5 · un pago se confirma consultando y queda en USD", async () => {
    const s = simular();
    const eventos = await adaptador().procesarNotificacion(pagoDe("inv_1"));
    expect(orden(s.peticiones).sort()).toEqual(["GET /v1/subscription-invoices/inv_1", "GET /v1/subscriptions/sub_1"]);
    expect(eventos).toEqual([
      { tipo: "pago_confirmado", orgId: "org_1", idExterno: "inv_1", monto: "49.00", moneda: "USD", fecha: "2027-01-10", periodo: "2027-01", suscripcionExterna: "sub_1", intento: "int_1", variante: "111" },
    ]);

    const p = simular({ factura: { status: "pending" } });
    expect(await adaptador().procesarNotificacion(pagoDe("inv_1"))).toEqual([]);
    expect(p.peticiones.length).toBeGreaterThan(0);
  });

  it("C6 · rechazo y devolución", async () => {
    simular({ factura: { status: "failed" } });
    const rechazo = await adaptador().procesarNotificacion(firmada("subscription_payment_failed", "subscription-invoices", "inv_1"));
    expect(rechazo).toHaveLength(1);
    expect(rechazo[0]).toMatchObject({ tipo: "pago_rechazado", orgId: "org_1", idExterno: "inv_1:rechazado", motivo: "Lemon Squeezy rechazó el cobro" });
    expect((rechazo[0] as Reg).devuelto).toBeUndefined();

    simular({ factura: { status: "refunded" } });
    const devuelto = await adaptador().procesarNotificacion(firmada("subscription_payment_refunded", "subscription-invoices", "inv_1"));
    expect(devuelto).toHaveLength(1);
    expect(devuelto[0]).toMatchObject({ tipo: "pago_rechazado", orgId: "org_1", idExterno: "inv_1:devuelto", devuelto: true, monto: "49.00", motivo: MOTIVO_DEVUELTO });
  });

  it("#91 · C15 · el rechazo y la devolución dicen su suscripción", async () => {
    simular();
    const a = adaptador();
    const rechazado = await a.procesarNotificacion(firmada("subscription_payment_failed", "subscription-invoices", "inv_no"));
    const devuelto = await a.procesarNotificacion(firmada("subscription_payment_refunded", "subscription-invoices", "inv_dev"));

    const todos = [...rechazado, ...devuelto] as Reg[];
    expect(todos.map((e) => [e.tipo, e.idExterno, e.suscripcionExterna])).toEqual([
      ["pago_rechazado", "inv_no:rechazado", "sub_1"],
      ["pago_rechazado", "inv_dev:devuelto", "sub_1"],
    ]);
  });

  it("C7 · cancelada se puede reanudar; expirada se informa", async () => {
    const c = simular({ estadoSuscripcion: "cancelled" });
    expect(await adaptador().procesarNotificacion(firmada("subscription_cancelled", "subscriptions", "sub_1"))).toEqual([]);
    expect(orden(c.peticiones)).toContain("GET /v1/subscriptions/sub_1");

    simular({ estadoSuscripcion: "expired" });
    const eventos = await adaptador().procesarNotificacion(firmada("subscription_expired", "subscriptions", "sub_1"));
    expect(eventos).toEqual([{ tipo: "suscripcion_cancelada", orgId: "org_1", suscripcionExterna: "sub_1", idExterno: "sub_1:expirada" }]);
  });

  it("C8 · cambiar, cancelar y reanudar", async () => {
    const s = simular();
    const a = adaptador();
    await a.cambiarPlan(SUS, PROFESIONAL);
    expect(orden(s.peticiones)).toEqual(["PATCH /v1/subscriptions/sub_1"]);
    expect(s.peticiones[0].cuerpo.data.attributes).toMatchObject({ variant_id: 222, disable_prorations: true });
    s.peticiones.length = 0;
    await a.cancelar(SUS);
    expect(orden(s.peticiones)).toEqual(["DELETE /v1/subscriptions/sub_1"]);
    s.peticiones.length = 0;
    await a.reanudar(SUS);
    expect(orden(s.peticiones)).toEqual(["PATCH /v1/subscriptions/sub_1"]);
    expect(s.peticiones[0].cuerpo.data.attributes).toMatchObject({ cancelled: false });
    s.peticiones.length = 0;

    const sin = { ...SUS, suscripcionExterna: undefined } as Suscripcion;
    for (const [nombre, accion] of [["cambiarPlan", () => a.cambiarPlan(sin, PROFESIONAL)], ["cancelar", () => a.cancelar(sin)], ["reanudar", () => a.reanudar(sin)]] as const) {
      const e = await errorDe(accion);
      expect(e?.status, nombre).toBe(409);
      expect(e?.message, nombre).toBe(SIN_SUSCRIPCION);
    }
    const e = await errorDe(() => a.cambiarPlan(SUS, SIN_VARIANTE));
    expect(e?.status).toBe(409);
    expect(e?.message).toBe(A_CONVENIR);
    expect(s.peticiones).toHaveLength(0);
  });

  it("C9 · sincronizar recupera un pago perdido", async () => {
    const s = simular();
    const eventos = await adaptador().sincronizar(SUS);
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({ tipo: "pago_confirmado", orgId: "org_1", idExterno: "inv_2", monto: "99.00", moneda: "USD", suscripcionExterna: "sub_1" });
    expect(s.peticiones.some((p) => p.ruta === "/v1/subscription-invoices" && new URL(p.url).searchParams.get("filter[subscription_id]") === "sub_1")).toBe(true);

    simular({ estadoSuscripcion: "expired" });
    const conBaja = await adaptador().sincronizar(SUS);
    expect(conBaja).toHaveLength(2);
    expect(conBaja.filter((e) => e.tipo === "pago_confirmado")).toHaveLength(1);
    expect(conBaja.find((e) => e.tipo === "suscripcion_cancelada")).toMatchObject({ orgId: "org_1", suscripcionExterna: "sub_1" });
  });

  it("C10 · un error dice solo el status", async () => {
    const tope = vi.spyOn(AbortSignal, "timeout");
    const s = simular({ caido: true });
    const conCaida = adaptador();
    const e = await errorDe(() => conCaida.cancelar(SUS));
    expect(s.peticiones).toHaveLength(1);
    expect(e).toBeInstanceOf(Error);
    expect(e.message).toContain("500");
    expect(e.message).not.toContain(APIKEY);
    expect(e.message).not.toContain("detalle interno");

    const ok = simular();
    const a = adaptador();
    await a.iniciar(ORG, ESTUDIO);
    await a.cambiarPlan(SUS, PROFESIONAL);
    await a.reanudar(SUS);
    await a.procesarNotificacion(pagoDe("inv_1"));
    await a.sincronizar(SUS);
    const todas = [...s.peticiones, ...ok.peticiones];
    for (const p of todas) expect(p.init.signal, `${p.metodo} ${p.ruta}`).toBeInstanceOf(AbortSignal);
    expect(tope).toHaveBeenCalledTimes(todas.length);
    for (const [ms] of tope.mock.calls) expect(ms).toBe(10_000);
  });
});
