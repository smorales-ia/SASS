/**
 * #64 · RF-57 · precio neto e IVA: el cálculo, lo que entrega la API, lo que se pide a Mercado Pago y lo que guarda cada
 * cobro. Montos y datos inventados; MemoryStore y `fetch` simulado: sin red ni base real.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

type Reg = Record<string, any>;
type Ent = { id: string } & Reg;
type Handlers = ReturnType<typeof createHandlers>;

// el módulo lo crea esta tarea: se importa al usarlo, así cada caso mide su comportamiento
const iva = () => import("../src/cobro/iva");

const T = "2026-12-05T15:00:00.000Z";
const IP = "203.0.113.7";
const MP = "https://mp.ejemplo.test";
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Falsa 123", comuna: "Providencia", correoFacturacion: "facturas@ejemplo.test" };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const plan = (id: string, nombre: string, precioMensual: string, orden: number) => ({ id, nombre, descripcion: "", precioMensual, limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden });

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

/** `fetch` simulado de Mercado Pago: anota cada petición y nunca sale a la red */
function simularMP() {
  const llamadas: Array<{ metodo: string; ruta: string; cuerpo?: any }> = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
      const url = String(entrada);
      const metodo = (init.method ?? "GET").toUpperCase();
      llamadas.push({ metodo, ruta: url.slice(MP.length), cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
      const json = (c: unknown) => new Response(JSON.stringify(c), { status: 200, headers: { "content-type": "application/json" } });
      if (metodo === "POST") return json({ id: "pre-1", init_point: `${MP}/pagar/pre-1` });
      return json({ id: "pre-1", status: "authorized", results: [] });
    }),
  );
  return llamadas;
}

const carpetas: string[] = [];
const PLANES = [plan("inicial", "Inicial", "49000", 1), plan("profesional", "Profesional", "99000", 2), plan("c", "Plan C", "", 3)];

async function armar(planes: Reg[] = PLANES) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "iva-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  for (const p of planes) await store.collection<Ent>("planes").insert(structuredClone(p) as Ent);
  const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Ana Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    await store.collection<Ent>("orgs").update(j.org.id, (o) => void (o.perfilFacturacion = { ...PERFIL }));
    return { oid: j.org.id as string, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const subs = (oid: string) => store.paraEmpresa(oid).collection<Ent>("suscripciones");
  const sub = async (oid: string) => (await subs(oid).find())[0];
  const fijar = (oid: string, cambios: Reg) => subs(oid).update(`sus_${oid}`, (s) => void Object.assign(s, structuredClone(cambios)));
  const cobros = (oid: string) => store.paraEmpresa(oid).collection<Ent>("cobros").find();
  const pagar = (oid: string, monto: string, id: string) =>
    (app as any).cobro.aplicar("mercadopago", [{ tipo: "pago_confirmado", orgId: oid, idExterno: id, monto, moneda: "CLP", fecha: "2026-12-05", periodo: "2026-12", suscripcionExterna: "pre-1" }]);
  return { app, h, store, registrar, sub, fijar, cobros, pagar };
}

/** La cuenta activa en Mercado Pago con la suscripción `pre-1` */
const ACTIVA = { estado: "activa", proveedor: "mercadopago", suscripcionExterna: "pre-1", planId: "inicial", periodoInicio: "2026-11-05T15:00:00.000Z", periodoFin: "2026-12-05T15:00:00.000Z" };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(T));
  vi.stubEnv("MP_ACCESS_TOKEN", "token-falso-de-prueba");
  vi.stubEnv("MP_WEBHOOK_SECRET", "secreto-falso-de-prueba");
  vi.stubEnv("MP_API_URL", MP);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.ejemplo.test");
  vi.stubEnv("CAPABASE_COBRO", "mercadopago");
  vi.stubEnv("CAPABASE_IVA", "");
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  simularMP();
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

describe("RF-57 · cálculo del IVA", () => {
  it("C1 · IVA de 19 por omisión, redondeado al peso", async () => {
    const { conIva } = await iva();
    expect(conIva("49000")).toEqual({ neto: "49000", iva: "9310", total: "58310" });
    expect(conIva("12350")).toEqual({ neto: "12350", iva: "2347", total: "14697" });
    expect(conIva("10001")).toEqual({ neto: "10001", iva: "1900", total: "11901" });
  });

  it("C2 · la tasa sale de CAPABASE_IVA y una inválida vale 19", async () => {
    const { conIva, tasaIva } = await iva();
    for (const [tasa, ivaEsperado, total] of [["10", "4900", "53900"], ["10.5", "5145", "54145"], ["0", "0", "49000"]]) {
      vi.stubEnv("CAPABASE_IVA", tasa);
      expect(conIva("49000"), tasa).toEqual({ neto: "49000", iva: ivaEsperado, total });
    }
    for (const mala of ["abc", "-5", "19,5"]) {
      vi.stubEnv("CAPABASE_IVA", mala);
      expect(conIva("49000"), mala).toEqual({ neto: "49000", iva: "9310", total: "58310" });
      expect(tasaIva(), mala).toBe("19");
    }
  });

  it("C3 · neto e IVA desde un total", async () => {
    const { desgloseDeTotal } = await iva();
    expect(desgloseDeTotal("58310")).toEqual({ neto: "49000", iva: "9310", total: "58310" });
    expect(desgloseDeTotal("14697")).toEqual({ neto: "12350", iva: "2347", total: "14697" });
    expect(desgloseDeTotal("49000")).toEqual({ neto: "41176", iva: "7824", total: "49000" });
  });
});

describe("RF-57 · API, pasarela y cobros", () => {
  it("C5 · GET plans entrega IVA y total sin guardarlos", async () => {
    const m = await armar([plan("b", "Plan B", "49000", 1), plan("c", "Plan C", "", 2)]);
    const res = await llamar(m.h, "GET", "plans");
    expect(res.status).toBe(200);
    const items: Reg[] = (await res.json()).items;
    expect(items.map((p) => [p.id, p.precioIva, p.precioTotal])).toEqual([["b", "9310", "58310"], ["c", "", ""]]);
    const guardados = await m.store.collection<Ent>("planes").find();
    expect(guardados).toHaveLength(2);
    for (const p of guardados) {
      expect(Object.keys(p)).not.toContain("precioIva");
      expect(Object.keys(p)).not.toContain("precioTotal");
    }
  });

  it("C6 · contratar pide el total a Mercado Pago", async () => {
    const m = await armar();
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const llamadas = simularMP();
    const res = await llamar(m.h, "POST", "account/subscribe", { cookie: A.cookie, body: { planId: "inicial" } });
    expect(res.status).toBe(200);
    const posts = llamadas.filter((l) => l.metodo === "POST" && l.ruta === "/preapproval");
    expect(posts).toHaveLength(1);
    expect(posts[0].cuerpo.auto_recurring.transaction_amount).toBe(58310);
    const intentos = (await m.sub(A.oid)).intentos;
    expect(intentos).toHaveLength(1);
    expect(intentos[0]).toMatchObject({ suscripcionExterna: "pre-1", planId: "inicial", monto: "58310" });
  });

  it("C7 · cambiar de plan pide el total", async () => {
    const m = await armar();
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    await m.fijar(A.oid, { ...ACTIVA, periodoFin: "2027-01-05T15:00:00.000Z" });
    const llamadas = simularMP();
    const res = await llamar(m.h, "POST", "account/change-plan", { cookie: A.cookie, body: { planId: "profesional" } });
    expect(res.status).toBe(200);
    const puts = llamadas.filter((l) => l.metodo === "PUT");
    expect(puts).toEqual([{ metodo: "PUT", ruta: "/preapproval/pre-1", cuerpo: { auto_recurring: { transaction_amount: 117810, currency_id: "CLP" } } }]);
  });

  it("C8 · el cobro guarda neto, IVA y total", async () => {
    const m = await armar();
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    expect((await llamar(m.h, "POST", "account/subscribe", { cookie: A.cookie, body: { planId: "inicial" } })).status).toBe(200);
    await m.pagar(A.oid, "58310", "pago-1");
    expect(await m.sub(A.oid)).toMatchObject({ estado: "activa", planId: "inicial" });
    const cobros = await m.cobros(A.oid);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ monto: "58310", neto: "49000", iva: "9310" });
  });

  it("C9 · el plan próximo rige al cobrarse su total", async () => {
    const m = await armar();
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const B = await m.registrar("Otra Empresa", "admin@otra.test");
    for (const E of [A, B]) await m.fijar(E.oid, { ...ACTIVA, planProximo: "profesional" });
    await m.pagar(A.oid, "117810", "pago-a");
    await m.pagar(B.oid, "99000", "pago-b");
    const a = await m.sub(A.oid);
    expect(a.planId).toBe("profesional");
    expect(a.planProximo).toBeUndefined();
    expect(await m.sub(B.oid)).toMatchObject({ planId: "inicial", planProximo: "profesional" });
  });

  it("C10 · una suscripción vigente conserva su monto", async () => {
    const m = await armar();
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    await m.fijar(A.oid, { ...ACTIVA, intentos: [{ suscripcionExterna: "pre-1", planId: "inicial", monto: "49000", pagado: true, proveedor: "mercadopago", creado: "2026-11-05T15:00:00.000Z" }] });
    const llamadas = simularMP();
    await m.pagar(A.oid, "49000", "pago-viejo");
    expect(await m.sub(A.oid)).toMatchObject({ estado: "activa", planId: "inicial", periodoInicio: T, periodoFin: "2027-01-05T15:00:00.000Z" });
    const cobros = await m.cobros(A.oid);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ monto: "49000", neto: "41176", iva: "7824" });
    expect(llamadas.filter((l) => l.metodo === "PUT")).toEqual([]);
  });

  it("C11 · el pago manual guarda neto e IVA", async () => {
    const m = await armar();
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const B = await m.registrar("Otra Empresa", "admin@otra.test");
    const op = await entrarComoOperador(m.app, m.h, { email: "operador@plataforma.test", nombre: "Operador Prueba", ip: IP });
    for (const [E, monto, neto, ivaEsperado] of [[A, "58310", "49000", "9310"], [B, "50000", "42017", "7983"]] as const) {
      const res = await llamar(m.h, "POST", `plataforma/orgs/${E.oid}/payments`, { cookie: op.cookie, body: { monto, fecha: "2026-12-05", medio: "transferencia", periodo: "2026-12", motivo: "Pago recibido" } });
      expect(res.status, monto).toBe(201);
      const cobros = await m.cobros(E.oid);
      expect(cobros, monto).toHaveLength(1);
      expect(cobros[0], monto).toMatchObject({ monto, neto, iva: ivaEsperado });
    }
  });

  it("C22 · el detalle de la consola entrega el total del plan", async () => {
    const m = await armar([plan("profesional", "Profesional", "49000", 1), plan("inicial", "Inicial", "", 2)]);
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const B = await m.registrar("Otra Empresa", "admin@otra.test");
    await m.fijar(A.oid, { planId: "profesional" });
    await m.fijar(B.oid, { planId: "inicial" });
    const op = await entrarComoOperador(m.app, m.h, { email: "operador@plataforma.test", nombre: "Operador Prueba", ip: IP });
    for (const [E, precioMensual, precioIva, precioTotal] of [[A, "49000", "9310", "58310"], [B, "", "", ""]] as const) {
      const res = await llamar(m.h, "GET", `plataforma/orgs/${E.oid}`, { cookie: op.cookie });
      expect(res.status).toBe(200);
      expect((await res.json()).plan).toMatchObject({ precioMensual, precioIva, precioTotal });
    }
    const guardados = await m.store.collection<Ent>("planes").find();
    expect(guardados).toHaveLength(2);
    for (const p of guardados) {
      expect(Object.keys(p)).not.toContain("precioIva");
      expect(Object.keys(p)).not.toContain("precioTotal");
    }
  });
});
