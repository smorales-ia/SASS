/**
 * Tarea #123 · volver a contratar tras un pago manual no deja dos suscripciones cobrando (RF-21 · RF-23). Mercado Pago con
 * `fetch` simulado (sin red), el correo es un doble y la base un MemoryStore. Datos inventados (RO-86). El reloj se fija con
 * `vi.setSystemTime` (solo `Date`). Cada caso limpia las peticiones y los correos después de prepararse (RO-99).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { precioConIva } from "../src/cobro/iva";
import { PROVEEDOR_CAIDO } from "../src/cobro/morosidad";
import type { EventoCobro } from "../src/cobro/proveedor";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const T = "2026-12-29T15:00:00.000Z";
const APP = "https://app.prueba.test";
const BASE = "https://mp.ejemplo.test";
const IP = "203.0.113.7";
const REVISION = '{"error":"Tu suscripción anterior necesita una revisión antes de contratar. Escríbenos para completarla."}';
const INSTRUCCIONES = "Te contactaremos para coordinar el pago.";
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };
const TOTAL_INICIAL = precioConIva("19000").precioTotal;
const IMPAGO = { estado: "suspendida", suspendidaPor: "impago" };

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
const nueva = (id: string): Ruta => json({ id, init_point: `${BASE}/pagar/${id}` });

function simular() {
  const llamadas: Llamada[] = [];
  const rutas: Record<string, Ruta> = {
    [`POST ${BASE}/preapproval`]: nueva("pre-1"),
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

/** «Empresa Prueba» con perfil completo y correo confirmado, su admin y un operador activo */
async function mundo(o: { cobro?: string } = {}) {
  vi.stubEnv("CAPABASE_COBRO", o.cobro ?? "mercadopago");
  vi.setSystemTime(Date.parse(T));
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-contratar-viva-"));
  dirs.push(dir);
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  for (const [i, [id, nombre, miembros]] of ([["inicial", "Inicial", 3], ["profesional", "Profesional", 10]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes: 100, miembros }, visible: true, orden: i + 1 });
  const red = simular();
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void (x.precioMensual = "19000"));
  await planes.update("profesional", (x) => void (x.precioMensual = "49000"));
  const h = createHandlers(app);

  const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  await store.collection<Ent>("orgs").update(j.org.id, (x) => void (x.perfilFacturacion = structuredClone(PERFIL)));
  const oid = j.org.id as string;
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
  const op = await entrarComoOperador(app, h, { email: "op1@ejemplo.test", nombre: "Operador Uno", ip: IP });
  await esperaReal(60); // los correos del registro no son de esta prueba
  enviar.mockClear();

  const subCol = () => store.paraEmpresa(oid).collection<Ent>("suscripciones");
  const sub = async () => {
    const l = await subCol().find();
    expect(l).toHaveLength(1);
    return structuredClone(l[0]) as Reg;
  };
  const fijarSub = (cambios: Reg) =>
    subCol().update(`sus_${oid}`, (s) => {
      for (const [k, v] of Object.entries(cambios)) {
        if (v === undefined) delete s[k];
        else s[k] = v;
      }
    });
  const avisos = async (evento: string) => (await store.paraEmpresa(oid).collection<Ent>("avisos").find()).filter((a) => a.evento === evento);
  const contratar = (planId: string) => llamar(h, "POST", "account/subscribe", { cookie, body: { planId } });
  const operador = (metodo: string, ruta: string, body?: unknown) => llamar(h, metodo, ruta, { cookie: op.cookie, body });
  const aplicar = (proveedor: string, ev: EventoCobro) => (app as any).cobro.aplicar(proveedor, [ev]);
  /** Deja en cero lo que se mide: peticiones a la pasarela y correos (RO-99) */
  const limpiar = async () => {
    await esperaReal(60);
    enviar.mockClear();
    red.llamadas.length = 0;
  };

  return { oid, red, sub, fijarSub, avisos, contratar, operador, aplicar, limpiar };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/**
 * «Cuenta de C1»: contrata `inicial` (intento `pre-1`), se le aplica su `pago_confirmado`, el operador registra un pago
 * manual y la cuenta queda `suspendida (impago)`. La suscripción nueva de la pasarela simulada es `pre-2`.
 */
async function cuentaC1() {
  const w = await mundo();
  expect((await w.contratar("inicial")).status).toBe(200);
  await w.aplicar("mercadopago", { tipo: "pago_confirmado", orgId: w.oid, idExterno: "cuota-1", monto: TOTAL_INICIAL, moneda: "CLP", fecha: "2026-12-29", periodo: "2026-12", suscripcionExterna: "pre-1" });
  const pago = await w.operador("POST", `plataforma/orgs/${w.oid}/payments`, { monto: TOTAL_INICIAL, fecha: "2026-12-29", medio: "transferencia", periodo: "2026-12", motivo: "Pago de prueba" });
  expect(pago.status).toBe(201);
  await w.fijarSub(IMPAGO);
  expect(await w.sub()).toMatchObject({ ...IMPAGO, planId: "inicial", proveedor: "manual", suscripcionExterna: "pre-1" });
  w.red.rutas[`POST ${BASE}/preapproval`] = nueva("pre-2");
  await w.limpiar();
  return w;
}

const hechas = (w: Mundo) => w.red.llamadas.map((l) => `${l.metodo} ${l.url}`);
const GET_PRE_1 = `GET ${BASE}/preapproval/pre-1`;
const PUT_PRE_1 = `PUT ${BASE}/preapproval/pre-1`;
const POST_PRE = `POST ${BASE}/preapproval`;
const intento = (suscripcionExterna: string, extra: Reg = {}) => ({ suscripcionExterna, planId: "inicial", monto: TOTAL_INICIAL, proveedor: "mercadopago", creado: T, ...extra });
const REDIRIGE = (id: string) => ({ tipo: "redirigir", url: `${BASE}/pagar/${id}` });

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

describe("#123 · volver a contratar tras un pago manual", () => {
  it("C1 · desde impago tras un pago manual se anula la suscripción viva antes de crear la nueva", async () => {
    const w = await cuentaC1();

    const res = await w.contratar("profesional");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(REDIRIGE("pre-2"));
    expect(hechas(w)).toEqual([GET_PRE_1, PUT_PRE_1, POST_PRE]);
    expect(w.red.llamadas[1].cuerpo).toEqual({ status: "cancelled" });
    const s = await w.sub();
    expect(s.intentos).toHaveLength(2);
    expect(s.intentos[0]).toMatchObject({ suscripcionExterna: "pre-1", pagado: true, anulado: true });
    expect(s.intentos[1]).toMatchObject({ suscripcionExterna: "pre-2", planId: "profesional", proveedor: "mercadopago" });
    expect(s.intentos[1].anulado).toBeUndefined();
    expect(s.planProximo).toBe("profesional");
  });

  it("C2 · si falla la anulación, 502 sin crear la nueva y el reintento la completa", async () => {
    const w = await cuentaC1();
    w.red.rutas[PUT_PRE_1] = json({ message: "detalle interno de la pasarela" }, 500);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const antes = await w.sub();

    const res = await w.contratar("profesional");

    expect(res.status).toBe(502);
    expect(await res.text()).toBe(JSON.stringify({ error: PROVEEDOR_CAIDO }));
    expect(hechas(w)).toContain(PUT_PRE_1);
    expect(hechas(w)).not.toContain(POST_PRE);
    expect(await w.sub()).toEqual(antes);

    w.red.rutas[PUT_PRE_1] = json({ id: "pre-1" });
    w.red.llamadas.length = 0;
    const otra = await w.contratar("profesional");

    expect(otra.status).toBe(200);
    expect(hechas(w)).toEqual([GET_PRE_1, PUT_PRE_1, POST_PRE]);
    expect((await w.sub()).intentos[0]).toMatchObject({ suscripcionExterna: "pre-1", anulado: true });
  });

  it("C3 · pasarela desconocida o distinta de la elegida responde 409 sin efectos", async () => {
    const casos: Array<[string, string | undefined, Reg]> = [
      ["a: desconocida", undefined, { suscripcionExterna: "pre-9", proveedorSuscripcion: undefined, intentos: [intento("pre-0")] }],
      ["b: distinta", undefined, { suscripcionExterna: "pre-8", proveedorSuscripcion: "flow" }],
      ["c: elegida manual", "", { suscripcionExterna: "pre-1", proveedorSuscripcion: "mercadopago", intentos: [intento("pre-1", { pagado: true })] }],
    ];
    for (const [nombre, cobro, datos] of casos) {
      const w = await mundo({ cobro });
      await w.fijarSub({ ...IMPAGO, planId: "inicial", proveedor: "manual", ...datos });
      // la pasarela respondería a todo: que no se llame es decisión de contratar, no un 404 del doble
      w.red.rutas[`GET ${BASE}/preapproval/pre-0`] = json({ id: "pre-0", status: "pending" });
      w.red.rutas[`PUT ${BASE}/preapproval/pre-0`] = json({ id: "pre-0" });
      w.red.rutas[POST_PRE] = nueva("pre-2");
      await w.limpiar();
      const antes = await w.sub();

      const res = await w.contratar("profesional");

      // `soft`: las tres variantes se informan aunque falle la primera (FA-06)
      expect.soft(res.status, nombre).toBe(409);
      expect.soft(await res.text(), nombre).toBe(REVISION);
      expect.soft(hechas(w), nombre).toEqual([]);
      expect.soft(await w.sub(), nombre).toEqual(antes);
      expect.soft(await w.avisos("operador_pago_manual"), nombre).toHaveLength(0);
    }
  });

  it("C4 · sin suscripción externa no hay anulaciones", async () => {
    const sinExterna = { ...IMPAGO, planId: "inicial", proveedor: "manual", suscripcionExterna: undefined, proveedorSuscripcion: undefined, intentos: undefined };

    const a = await mundo();
    await a.fijarSub(sinExterna);
    await a.limpiar();
    const resA = await a.contratar("profesional");
    expect(resA.status, "a").toBe(200);
    expect(await resA.json(), "a").toEqual(REDIRIGE("pre-1"));
    expect(hechas(a), "a").toEqual([POST_PRE]);
    expect((await a.sub()).planProximo, "a").toBe("profesional");

    const b = await mundo({ cobro: "" });
    await b.fijarSub(sinExterna);
    await b.limpiar();
    const resB = await b.contratar("profesional");
    expect(resB.status, "b").toBe(200);
    expect(await resB.json(), "b").toEqual({ tipo: "instrucciones", texto: INSTRUCCIONES });
    expect(hechas(b), "b").toEqual([]);
    expect(await b.avisos("operador_pago_manual"), "b").toHaveLength(1);
    expect((await b.sub()).planProximo, "b").toBe("profesional");
  });

  it("C5 · lo ya cancelado o anulado no se vuelve a anular", async () => {
    const variantes: Array<[string, (w: Mundo) => Promise<unknown>]> = [
      ["a: cancelada en la pasarela", (w) => w.fijarSub({ suscripcionExternaCancelada: "pre-1" })],
      [
        "b: intento anulado",
        async (w) => {
          const { intentos } = await w.sub();
          await w.fijarSub({ intentos: intentos.map((i: Reg) => (i.suscripcionExterna === "pre-1" ? { ...i, anulado: true } : i)) });
        },
      ],
    ];
    for (const [nombre, preparar] of variantes) {
      const w = await cuentaC1();
      await preparar(w);

      const res = await w.contratar("profesional");

      expect(res.status, nombre).toBe(200);
      expect(await res.json(), nombre).toEqual(REDIRIGE("pre-2"));
      expect(hechas(w), nombre).toEqual([POST_PRE]);
    }
  });
});
