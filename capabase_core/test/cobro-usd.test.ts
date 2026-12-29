/**
 * #67 RF-44 · el núcleo en dólares (C12 a C20): cobro sin IVA, calce por intento y variante, perfil internacional, precio
 * en dólares y consola por moneda. `Capabase` con MemoryStore y el adaptador que arma `cobroFromEnv`, sobre un simulador.
 * Datos inventados (RO-86); nada de red.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { cobroFromEnv, type EventoCobro, type ProveedorCobro } from "../src/cobro/proveedor";
import { equalDecimals } from "../src/util/chile";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;
type Cual = "lemonsqueezy" | "mercadopago" | "manual";

const APP = "https://app.prueba";
const IP = "203.0.113.7";
const CLAVE = "secreta123";
const AHORA = "2027-01-15T12:00:00.000Z";
const FALTAN_DATOS = "Completa los datos de facturación de tu empresa";
const ENV_LS = { CAPABASE_COBRO: "lemonsqueezy", LEMONSQUEEZY_API_KEY: "ls_clave_prueba", LEMONSQUEEZY_STORE_ID: "1234", LEMONSQUEEZY_WEBHOOK_SECRET: "secreto_prueba", CAPABASE_APP_URL: APP };
const ENV_MP = { CAPABASE_COBRO: "mercadopago", MP_ACCESS_TOKEN: "token-prueba", MP_WEBHOOK_SECRET: "secreto-mp-prueba", CAPABASE_APP_URL: APP };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const plan = (id: string, precioMensual: string, orden: number, extra: Reg = {}) => ({ id, nombre: id, descripcion: "", precioMensual, limites: { trabajosMes: 100, miembros: 10 }, visible: true, orden, ...extra });
const PLANES = [
  plan("estudio", "49000", 1, { idsProveedor: { lemonsqueezy: "111" }, precioUsd: "49.00" }),
  plan("profesional", "99000", 2, { idsProveedor: { lemonsqueezy: "222" }, precioUsd: "99.00" }),
  plan("aconvenir", "", 3, { idsProveedor: { lemonsqueezy: "333" } }),
  plan("basico", "49000", 4),
];
const INTERNACIONAL = { pais: "Uruguay", nombreLegal: "Empresa Prueba LLC", direccion: "Calle Falsa 123", correoFacturacion: "facturas@prueba.test" };
/** Con los datos chilenos y los internacionales: completo con cualquier proveedor */
const COMPLETO = { ...INTERNACIONAL, razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", comuna: "Santiago" };

const dirs: string[] = [];
let checkouts: Reg[] = [];
let peticiones: string[] = [];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(AHORA));
  for (const k of ["CAPABASE_IVA", "CAPABASE_COBRO", "CAPABASE_OPERADOR_IPS", "CAPABASE_DIAS_PRUEBA", "CAPABASE_PLAN_PRUEBA", "CAPABASE_DIAS_GRACIA"]) vi.stubEnv(k, "");
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  checkouts = [];
  peticiones = [];
  vi.stubGlobal("fetch", async (entrada: unknown, init: RequestInit = {}) => {
    peticiones.push(`${(init.method ?? "GET").toUpperCase()} ${String(entrada)}`);
    if (typeof init.body === "string" && init.body.startsWith("{")) checkouts.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ data: { type: "checkouts", id: "chk_1", attributes: { url: "https://tienda.prueba.test/checkout/chk_1" } } }), { status: 201 });
  });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

const proveedor = (cual: Cual): ProveedorCobro | undefined => (cual === "manual" ? undefined : cobroFromEnv(cual === "lemonsqueezy" ? ENV_LS : ENV_MP));

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}): Promise<Response> {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function mundo(cual: Cual = "lemonsqueezy") {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-usd-"));
  dirs.push(dir);
  const store = new MemoryStore();
  for (const p of PLANES) await store.collection<any>("planes").insert(structuredClone(p));
  const correo = { proveedor: "brevo", enviar: vi.fn(async () => undefined) } as unknown as Correo;
  const cobro = proveedor(cual);
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, ...(cobro ? { cobro } : {}) } as never);
  await app.whenReady();
  const h = createHandlers(app);

  /** Una empresa con su admin, su perfil guardado y su suscripción con `sus` encima de la de prueba */
  const empresa = async (n: string, o: { perfil?: Reg; sus?: Reg } = {}) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName: `Empresa Prueba ${n}`, name: "Ana Prueba", email: `admin-${n}@prueba.test`, password: CLAVE } });
    expect(res.status).toBe(201);
    const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
    const j = await res.json();
    const oid = j.org.id as string;
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    if (o.perfil) await store.collection<Ent>("orgs").update(oid, (x) => void (x.perfilFacturacion = structuredClone(o.perfil)));
    const subs = store.paraEmpresa(oid).collection<Ent>("suscripciones");
    if (o.sus) await subs.update(`sus_${oid}`, (s) => void Object.assign(s, o.sus));
    const sus = async () => structuredClone((await subs.find())[0]);
    const cobros = () => store.paraEmpresa(oid).collection<Ent>("cobros").find();
    return { oid, cookie, sus, cobros };
  };
  const aplicar = (id: string, eventos: Reg[]) => (app as any).cobro.aplicar(id, eventos as unknown as EventoCobro[]) as Promise<number>;
  return { app, h, store, empresa, aplicar };
}

const pagoUsd = (orgId: string, extra: Reg = {}) => ({ tipo: "pago_confirmado", orgId, idExterno: "inv_1", monto: "49.00", moneda: "USD", fecha: "2027-01-10", periodo: "2027-01", suscripcionExterna: "sub_1", ...extra });
const ACTIVA_LS = { planId: "estudio", estado: "activa", proveedor: "lemonsqueezy", suscripcionExterna: "sub_1", periodoInicio: "2026-12-10T15:00:00.000Z", periodoFin: "2027-01-10T15:00:00.000Z" };
const avisos = (espia: { mock: { calls: unknown[][] } }, tipo: string) => espia.mock.calls.filter((c) => c[0] === tipo).map((c) => c[1] as Reg);

describe("#67 RF-44 · cobro en dólares", () => {
  it("C12 · cobro en dólares sin IVA", async () => {
    const w = await mundo();
    const e = await w.empresa("uno", { sus: ACTIVA_LS });
    const emitir = vi.spyOn(w.app.avisos, "emitir");
    await w.aplicar("lemonsqueezy", [pagoUsd(e.oid, { variante: "111" })]);
    const l = await e.cobros();
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ monto: "49.00", moneda: "USD", proveedor: "lemonsqueezy", idExterno: "inv_1" });
    expect(Object.keys(l[0])).not.toContain("neto");
    expect(Object.keys(l[0])).not.toContain("iva");
    expect(avisos(emitir, "pago_recibido")).toHaveLength(1);
    expect(avisos(emitir, "pago_recibido")[0].monto).toBe("US$ 49.00");

    // gemelo: un pago en pesos sigue con su neto e IVA
    const clp = await w.empresa("dos", { sus: { ...ACTIVA_LS, proveedor: "mercadopago", suscripcionExterna: "pre_1" } });
    await w.aplicar("mercadopago", [pagoUsd(clp.oid, { idExterno: "mp_1", monto: "58310", moneda: "CLP", suscripcionExterna: "pre_1" })]);
    const c = await clp.cobros();
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ monto: "58310", moneda: "CLP", neto: "49000", iva: "9310" });
  });

  it("C13 · el primer pago calza con el intento y su variante", async () => {
    for (const variante of ["111", "222"]) {
      checkouts = [];
      const w = await mundo();
      const e = await w.empresa(`v${variante}`, { perfil: COMPLETO });
      const res = await llamar(w.h, "POST", "account/subscribe", { cookie: e.cookie, body: { planId: "estudio" } });
      expect(res.status).toBe(200);
      expect((await res.json()).tipo).toBe("redirigir");
      expect(checkouts).toHaveLength(1);
      const intento = checkouts[0].data.attributes.checkout_data.custom.intento as string;
      const antes = await e.sus();
      expect(antes.intentos).toHaveLength(1);
      expect(antes.intentos[0].suscripcionExterna).toBe(intento);

      const emitir = vi.spyOn(w.app.avisos, "emitir");
      await w.aplicar("lemonsqueezy", [pagoUsd(e.oid, { intento, variante })]);
      const despues = await e.sus();
      if (variante === "111") {
        expect(despues).toMatchObject({ estado: "activa", planId: "estudio", suscripcionExterna: "sub_1" });
        expect(despues.intentos).toHaveLength(1);
        expect(despues.intentos[0].pagado).toBe(true);
        expect(avisos(emitir, "operador_pago_sin_plan")).toHaveLength(0);
      } else {
        expect(despues).toEqual(antes);
        expect(avisos(emitir, "operador_pago_sin_plan")).toHaveLength(1);
        expect(avisos(emitir, "operador_pago_sin_plan")[0].monto).toBe("US$ 49.00");
      }
    }
  });

  it("C14 · la renovación pasa al plan próximo por su variante", async () => {
    const w = await mundo();
    const si = await w.empresa("si", { sus: { ...ACTIVA_LS, planProximo: "profesional" } });
    await w.aplicar("lemonsqueezy", [pagoUsd(si.oid, { idExterno: "inv_si", monto: "99.00", variante: "222" })]);
    const uno = await si.sus();
    expect(uno.planId).toBe("profesional");
    expect(uno.planProximo).toBeUndefined();

    const no = await w.empresa("no", { sus: { ...ACTIVA_LS, planProximo: "profesional" } });
    await w.aplicar("lemonsqueezy", [pagoUsd(no.oid, { idExterno: "inv_no", variante: "111" })]);
    expect(await no.cobros()).toHaveLength(1);
    expect(await no.sus()).toMatchObject({ planId: "estudio", planProximo: "profesional" });
  });

  it("C13 · el cobro de una suscripción vieja no vuelve a su plan", async () => {
    const w = await mundo();
    const e = await w.empresa("vieja", { perfil: COMPLETO });
    const res = await llamar(w.h, "POST", "account/subscribe", { cookie: e.cookie, body: { planId: "estudio" } });
    expect(res.status).toBe(200);
    const intento = checkouts[0].data.attributes.checkout_data.custom.intento as string;
    await w.aplicar("lemonsqueezy", [pagoUsd(e.oid, { intento, variante: "111" })]);
    expect(await e.sus()).toMatchObject({ planId: "estudio", suscripcionExterna: "sub_1" });

    // la cuenta ya está en otra suscripción vigente, con otro plan
    await w.store.paraEmpresa(e.oid).collection<Ent>("suscripciones").update(`sus_${e.oid}`, (s) => void Object.assign(s, { planId: "profesional", suscripcionExterna: "sub_2" }));
    const emitir = vi.spyOn(w.app.avisos, "emitir");
    await w.aplicar("lemonsqueezy", [pagoUsd(e.oid, { idExterno: "inv_viejo", intento, variante: "111", suscripcionExterna: "sub_1" })]);

    expect(await e.sus()).toMatchObject({ planId: "profesional", suscripcionExterna: "sub_2" });
    const cobros = await e.cobros();
    expect(cobros.map((c) => c.idExterno).sort()).toEqual(["inv_1", "inv_viejo"]);
    expect(avisos(emitir, "operador_pago_sin_plan")).toHaveLength(1);
    expect(avisos(emitir, "operador_pago_sin_plan")[0]).toMatchObject({ orgId: e.oid, monto: "US$ 49.00" });
  });

  it("C12 · la devolución en dólares avisa en dólares", async () => {
    const w = await mundo();
    const e = await w.empresa("dev", { sus: ACTIVA_LS });
    const emitir = vi.spyOn(w.app.avisos, "emitir");
    await w.aplicar("lemonsqueezy", [{ tipo: "pago_rechazado", orgId: e.oid, idExterno: "dev_1", motivo: "refunded", devuelto: true, monto: "49.00", fecha: "2027-01-10" }]);
    expect(avisos(emitir, "operador_pago_devuelto")).toHaveLength(1);
    expect(avisos(emitir, "operador_pago_devuelto")[0]).toMatchObject({ orgId: e.oid, monto: "US$ 49.00" });
  });

  it("C15 · sin precio o sin variante se cobra a mano", async () => {
    const w = await mundo();
    for (const planId of ["aconvenir", "basico"]) {
      const e = await w.empresa(planId, { perfil: COMPLETO });
      const res = await llamar(w.h, "POST", "account/subscribe", { cookie: e.cookie, body: { planId } });
      expect(res.status, planId).toBe(200);
      expect((await res.json()).tipo, planId).toBe("instrucciones");
      expect(peticiones, planId).toEqual([]);
    }
    const e = await w.empresa("con", { perfil: COMPLETO });
    const res = await llamar(w.h, "POST", "account/subscribe", { cookie: e.cookie, body: { planId: "estudio" } });
    expect((await res.json()).tipo).toBe("redirigir");
    expect(peticiones).toHaveLength(1);
  });

  it("C16 · perfil internacional", async () => {
    const w = await mundo();
    const e = await w.empresa("ls");
    const put = await llamar(w.h, "PUT", "account/billing-profile", { cookie: e.cookie, body: INTERNACIONAL });
    expect(put.status).toBe(200);
    const get = await (await llamar(w.h, "GET", "account/billing-profile", { cookie: e.cookie })).json();
    expect(get).toMatchObject({ ...INTERNACIONAL, internacional: true });
    const res = await llamar(w.h, "POST", "account/subscribe", { cookie: e.cookie, body: { planId: "estudio" } });
    expect(res.status).toBe(200);

    const sinPais = await w.empresa("sinpais", { perfil: { ...COMPLETO, pais: "" } });
    const mal = await llamar(w.h, "POST", "account/subscribe", { cookie: sinPais.cookie, body: { planId: "estudio" } });
    expect(mal.status).toBe(400);
    expect((await mal.json()).error).toBe(FALTAN_DATOS);

    const m = await mundo("manual");
    const c = await m.empresa("manual");
    expect((await llamar(m.h, "PUT", "account/billing-profile", { cookie: c.cookie, body: INTERNACIONAL })).status).toBe(200);
    const sin = await (await llamar(m.h, "GET", "account/billing-profile", { cookie: c.cookie })).json();
    expect(sin.direccion).toBe(INTERNACIONAL.direccion);
    expect(Object.keys(sin)).not.toContain("internacional");
    const chileno = await llamar(m.h, "POST", "account/subscribe", { cookie: c.cookie, body: { planId: "estudio" } });
    expect(chileno.status).toBe(400);
    expect((await chileno.json()).error).toBe(FALTAN_DATOS);
  });

  it("C17 · el plan guarda variante y precio en dólares", async () => {
    const w = await mundo();
    const op = await entrarComoOperador(w.app, w.h, { email: "operador@plataforma.test", nombre: "Operador Prueba", ip: IP });
    const patch = (body: unknown) => llamar(w.h, "PATCH", "plataforma/plans/basico", { cookie: op.cookie, body });
    const leer = async () => {
      const j = await (await llamar(w.h, "GET", "plataforma/plans", { cookie: op.cookie })).json();
      return (j.items as Reg[]).find((p) => p.id === "basico")!;
    };
    expect((await patch({ idsProveedor: { lemonsqueezy: "111" }, precioUsd: "49.00" })).status).toBe(200);
    expect(await leer()).toMatchObject({ idsProveedor: { lemonsqueezy: "111" }, precioUsd: "49.00" });

    const PRECIO = "Revisa el plan: el precio en dólares lleva punto y dos decimales, por ejemplo 49.00, o vacío";
    const VARIANTE = "Revisa el plan: el id de la variante lleva solo dígitos, o vacío";
    for (const [body, error] of [
      [{ precioUsd: "49" }, PRECIO],
      [{ precioUsd: "49.5" }, PRECIO],
      [{ idsProveedor: { lemonsqueezy: "abc" } }, VARIANTE],
    ] as const) {
      const res = await patch(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect((await res.json()).error, JSON.stringify(body)).toBe(error);
    }
    expect(await leer()).toMatchObject({ idsProveedor: { lemonsqueezy: "111" }, precioUsd: "49.00" });

    expect((await patch({ idsProveedor: { lemonsqueezy: "" }, precioUsd: "" })).status).toBe(200);
    const vacio = await leer();
    expect(vacio.idsProveedor?.lemonsqueezy ?? "").toBe("");
    expect(vacio.precioUsd ?? "").toBe("");
  });

  it("C18 · el precio en dólares sale solo con Lemon Squeezy", async () => {
    for (const cual of ["lemonsqueezy", "manual", "mercadopago"] as const) {
      const w = await mundo(cual);
      const e = await w.empresa(cual, { sus: { planId: "estudio", planProximo: "profesional" } });
      const planes = (await (await llamar(w.h, "GET", "plans")).json()).items as Reg[];
      const estudio = planes.find((p) => p.id === "estudio")!;
      const cuenta = await (await llamar(w.h, "GET", "account", { cookie: e.cookie })).json();
      expect(cuenta.plan.id, cual).toBe("estudio");
      expect(cuenta.planProximo.id, cual).toBe("profesional");
      for (const p of [estudio, cuenta.plan, cuenta.planProximo]) expect(Object.keys(p), cual).not.toContain("idsProveedor");
      if (cual === "lemonsqueezy") {
        expect(estudio.precioUsd).toBe("49.00");
        expect(cuenta.plan.precioUsd).toBe("49.00");
        expect(cuenta.planProximo.precioUsd).toBe("99.00");
      } else {
        for (const p of [estudio, cuenta.plan, cuenta.planProximo]) expect(Object.keys(p), cual).not.toContain("precioUsd");
      }
    }
  });

  it("C19 · el resumen suma cada moneda aparte", async () => {
    const sembrar = async (w: Awaited<ReturnType<typeof mundo>>, oid: string, id: string, monto: string, moneda: string) =>
      void (await w.store.paraEmpresa(oid).collection<Ent>("cobros").insert({ id, orgId: oid, monto, moneda, estado: "pagado", proveedor: moneda === "USD" ? "lemonsqueezy" : "mercadopago", fecha: "2027-01-10" }));
    const resumen = async (w: Awaited<ReturnType<typeof mundo>>) => {
      const op = await entrarComoOperador(w.app, w.h, { email: "operador@plataforma.test", nombre: "Operador Prueba", ip: IP });
      return (await llamar(w.h, "GET", "plataforma/summary", { cookie: op.cookie })).json();
    };
    const MP = { planId: "basico", estado: "activa", proveedor: "mercadopago" };

    const w = await mundo();
    const a = await w.empresa("mp", { sus: MP });
    const b = await w.empresa("ls", { sus: ACTIVA_LS });
    await sembrar(w, a.oid, "cob_1", "58310", "CLP");
    await sembrar(w, b.oid, "cob_2", "49.00", "USD");
    await sembrar(w, b.oid, "cob_3", "1.00", "USD");
    const r = await resumen(w);
    expect(r.porEstado.activa).toBe(2);
    expect(r.ingresoMensual).toBe("49000");
    expect(r.cobrosMes).toBe("58310");
    expect(typeof r.ingresoMensualUsd).toBe("string");
    expect(typeof r.cobrosMesUsd).toBe("string");
    expect(equalDecimals(r.ingresoMensualUsd, "49.00")).toBe(true);
    expect(equalDecimals(r.cobrosMesUsd, "50.00")).toBe(true);

    const s = await mundo();
    const c = await s.empresa("solo", { sus: MP });
    await sembrar(s, c.oid, "cob_4", "58310", "CLP");
    const solo = await resumen(s);
    expect(solo.cobrosMes).toBe("58310");
    expect(Object.keys(solo)).not.toContain("ingresoMensualUsd");
    expect(Object.keys(solo)).not.toContain("cobrosMesUsd");
  });

  it("C20 · el historial dice la moneda", async () => {
    const w = await mundo();
    const e = await w.empresa("hist");
    const col = w.store.paraEmpresa(e.oid).collection<Ent>("cobros");
    await col.insert({ id: "cob_usd", orgId: e.oid, monto: "49.00", moneda: "USD", estado: "pagado", proveedor: "lemonsqueezy", fecha: "2027-01-10" });
    await col.insert({ id: "cob_clp", orgId: e.oid, monto: "58310", moneda: "CLP", estado: "pagado", proveedor: "mercadopago", fecha: "2026-12-10" });
    const items = (await (await llamar(w.h, "GET", "account/payments", { cookie: e.cookie })).json()).items as Reg[];
    expect(items).toHaveLength(2);
    expect(items.map((i) => [i.id, i.monto, i.moneda])).toEqual([
      ["cob_usd", "49.00", "USD"],
      ["cob_clp", "58310", "CLP"],
    ]);
  });
});
