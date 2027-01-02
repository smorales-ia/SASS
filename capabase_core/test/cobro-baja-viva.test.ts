/**
 * #92 · la baja de la cuenta cancela la suscripción viva en su pasarela aunque el último pago haya sido manual (RF-24).
 * Mercado Pago con `fetch` simulado (sin red), base en memoria y datos inventados (RO-86).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { BAJA_PASARELA_CAIDA } from "../src/cobro/baja";
import { precioConIva } from "../src/cobro/iva";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const T = "2026-12-29T15:00:00.000Z";
const BASE = "https://mp.ejemplo.test";
const IP = "203.0.113.7";
const NOMBRE = "Empresa Prueba";
const REVISION = '{"error":"Tu suscripción necesita una revisión antes de la baja. Escríbenos para completarla."}';
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };
const TOTAL_INICIAL = precioConIva("19000").precioTotal;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

interface Llamada {
  metodo: string;
  url: string;
  cuerpo?: any;
}
type Ruta = () => Response | Promise<Response>;
const json = (cuerpo: unknown, status = 200): Ruta => () => new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });

const dirs: string[] = [];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function mundo() {
  vi.stubEnv("CAPABASE_COBRO", "mercadopago");
  vi.setSystemTime(Date.parse(T));
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "baja-viva-"));
  dirs.push(dir);
  const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(dir, "f"));
  for (const [i, [id, nombre]] of ([["inicial", "Inicial"], ["profesional", "Profesional"]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes: 100, miembros: 10 }, visible: true, orden: i + 1 });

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

  const armarApp = async () => {
    const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "s", correo } as never);
    await app.whenReady();
    return { app, h: createHandlers(app) };
  };
  const { app, h } = await armarApp();
  await store.collection<Ent>("planes").update("inicial", (x) => void (x.precioMensual = "19000"));

  const res = await llamar(h, "POST", "auth/register", { body: { orgName: NOMBRE, name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  const oid = j.org.id as string;
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  await store.collection<Ent>("orgs").update(oid, (x) => void (x.perfilFacturacion = structuredClone(PERFIL)));
  const op = await entrarComoOperador(app, h, { email: "op1@ejemplo.test", nombre: "Operador Uno", ip: IP });
  await esperaReal(60);

  const subCol = () => store.paraEmpresa(oid).collection<Ent>("suscripciones");
  const subs = async () => structuredClone(await subCol().find()) as Reg[];
  const fijarSub = (cambios: Reg) => subCol().update(`sus_${oid}`, (s) => void Object.assign(s, cambios));
  const org = () => store.collection<Ent>("orgs").get(oid);
  const personas = () => store.collection<Ent>("users").find({ orgId: oid });
  const baja = (handlers: Handlers = h) => llamar(handlers, "DELETE", "org", { cookie, body: { confirmacion: NOMBRE } });
  return { app, h, store, oid, cookie, op, llamadas, rutas, armarApp, subs, fijarSub, org, personas, baja };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/** «Cuenta pagada por Mercado Pago»: contrata `inicial` (intento `pre-1`) y se le aplica su `pago_confirmado` */
async function pagarPorMP(w: Mundo) {
  expect((await llamar(w.h, "POST", "account/subscribe", { cookie: w.cookie, body: { planId: "inicial" } })).status).toBe(200);
  await (w.app as any).cobro.aplicar("mercadopago", [
    { tipo: "pago_confirmado", orgId: w.oid, idExterno: "cuota-1", monto: TOTAL_INICIAL, moneda: "CLP", fecha: "2026-12-29", periodo: "2026-12", suscripcionExterna: "pre-1" },
  ]);
  expect((await w.subs())[0]).toMatchObject({ estado: "activa", proveedor: "mercadopago", suscripcionExterna: "pre-1" });
  await esperaReal(60);
  w.llamadas.length = 0;
}

/** El estado final de C4: pagada por Mercado Pago y después a mano (suscripción viva, `proveedor` `manual`) */
async function mundoC4() {
  const w = await mundo();
  await pagarPorMP(w);
  const res = await llamar(w.h, "POST", `plataforma/orgs/${w.oid}/payments`, {
    cookie: w.op.cookie,
    body: { monto: TOTAL_INICIAL, fecha: "2026-12-29", medio: "transferencia", periodo: "2026-12", motivo: "Pago de prueba" },
  });
  expect(res.status).toBe(201);
  expect((await w.subs())[0]).toMatchObject({ proveedor: "manual", suscripcionExterna: "pre-1" });
  w.llamadas.length = 0;
  return w;
}

/** La empresa, sus personas y su suscripción siguen como estaban */
async function intacta(w: Mundo, antes: Reg[], res: Response) {
  expect(await w.org(), "orgs tiene la empresa").toBeTruthy();
  expect(await w.personas()).toHaveLength(1);
  expect(await w.subs()).toEqual(antes);
  expect(res.headers.get("set-cookie")).toBeNull();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("MP_ACCESS_TOKEN", "token-falso-de-prueba");
  vi.stubEnv("MP_WEBHOOK_SECRET", "secreto-falso-de-prueba");
  vi.stubEnv("MP_API_URL", BASE);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#92 · la baja con suscripción viva", () => {
  it("C22 · la baja tras un pago manual cancela la suscripción viva", async () => {
    // la referencia: lo que hoy pide la baja de una cuenta con `proveedor` `mercadopago`
    const referencia = await mundo();
    await pagarPorMP(referencia);
    expect((await referencia.baja()).status).toBe(200);
    const esperadas = structuredClone(referencia.llamadas);
    expect(esperadas.at(-1)).toEqual({ metodo: "PUT", url: `${BASE}/preapproval/pre-1`, cuerpo: { status: "cancelled" } });

    const w = await mundoC4();
    let habiaEmpresa: boolean | undefined;
    w.rutas[`PUT ${BASE}/preapproval/pre-1`] = async () => {
      habiaEmpresa = !!(await w.org());
      return json({ id: "pre-1" })();
    };

    const res = await w.baja();

    expect(w.llamadas).toEqual(esperadas);
    expect(habiaEmpresa).toBe(true);
    expect(res.status).toBe(200);
    expect(await w.org()).toBeFalsy();
  });

  it("C23 · la pasarela caída no deja borrar", async () => {
    const w = await mundoC4();
    w.rutas[`PUT ${BASE}/preapproval/pre-1`] = json({ message: "detalle interno de la pasarela" }, 500);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const antes = await w.subs();

    const res = await w.baja();

    expect(res.status).toBe(502);
    const cuerpo = await res.text();
    expect(JSON.parse(cuerpo).error).toBe(BAJA_PASARELA_CAIDA);
    expect(cuerpo).not.toContain("detalle interno");
    expect(cuerpo).not.toContain("Mercado Pago");
    expect(w.llamadas.filter((l) => l.metodo === "PUT")).toHaveLength(1);
    await intacta(w, antes, res);
  });

  it("C24 · sin saber la pasarela no hay baja", async () => {
    const w = await mundo();
    await w.fijarSub({ estado: "activa", proveedor: "manual", suscripcionExterna: "pre-9" });
    const antes = await w.subs();

    const res = await w.baja();

    expect(res.status).toBe(409);
    expect(await res.text()).toBe(REVISION);
    expect(w.llamadas).toEqual([]);
    await intacta(w, antes, res);
  });

  it("C25 · la pasarela de la suscripción no es la elegida", async () => {
    const w = await mundoC4();
    // se quitan las variables: el mismo almacén con el cobro manual elegido
    vi.stubEnv("CAPABASE_COBRO", "");
    const manual = await w.armarApp();
    const antes = await w.subs();

    const res = await w.baja(manual.h);

    expect(res.status).toBe(409);
    expect(await res.text()).toBe(REVISION);
    expect(w.llamadas).toEqual([]);
    await intacta(w, antes, res);
  });

  it("C26 · sin suscripción externa la baja no llama a nadie", async () => {
    const w = await mundo();
    await w.fijarSub({ estado: "activa", proveedor: "manual" });

    const res = await w.baja();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(w.llamadas).toEqual([]);
    expect(await w.org()).toBeFalsy();
    expect(await w.personas()).toEqual([]);
    expect(await w.subs()).toEqual([]);
  });
});
