/**
 * RF-40 · franja `cuota` de `GET account` (C1 a C3). Datos inventados; el correo es un doble de `Correo.enviar`, nunca red.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Pack } from "../src/types";

const AHORA = "2026-12-15T15:00:00.000Z";
const ACCION = { etiqueta: "Ver planes", href: "/configuracion/plan" };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
/** Cada alta llega desde su propia IP inventada: el límite de crear cuenta por IP (RF-47) no es lo que se mide aquí */
let altas = 0;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(ruta === "auth/register" ? { "x-real-ip": `203.0.113.${++altas}` } : {}),...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

interface SubT {
  id: string;
  orgId: string;
  planId: string;
  estado: string;
  suspendidaPor?: string;
}

const carpetas: string[] = [];
async function armar() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cuota-"));
  carpetas.push(tmp);
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo, sessionDays: 60 });
  await app.whenReady();
  const h = createHandlers(app);

  /** Una empresa con su admin (correo verificado salvo que se pida lo contrario), su plan, su estado y N trabajos del mes */
  const empresa = async (
    nombre: string,
    email: string,
    o: { planId: string; estado?: string; suspendidaPor?: string; verificada?: boolean; trabajos?: string[] | number },
  ) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName: nombre, name: "Ana", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cuerpo = await res.json();
    const cookie = cookieDe(res);
    const oid = cuerpo.org.id as string;
    await store.collection<any>("users").update(cuerpo.user.id, (u) => {
      u.correoVerificado = o.verificada !== false;
    });
    const subs = store.paraEmpresa(oid).collection<SubT>("suscripciones");
    const [sub] = await subs.find();
    await subs.update(sub.id, (x) => {
      x.planId = o.planId;
      x.estado = o.estado ?? "activa";
      if (o.suspendidaPor) x.suspendidaPor = o.suspendidaPor;
    });
    const fechas = Array.isArray(o.trabajos) ? o.trabajos : Array.from({ length: o.trabajos ?? 0 }, () => "2026-12-10T15:00:00.000Z");
    let i = 0;
    for (const createdAt of fechas) {
      i++;
      await store.paraEmpresa(oid).collection<any>("jobs").insert({ id: `job_${oid}_${i}`, orgId: oid, createdAt } as never);
    }
    return { cookie, oid };
  };
  const cuenta = async (cookie: string) => {
    const res = await llamar(h, "GET", "account", { cookie });
    return { status: res.status, cuerpo: await res.json() };
  };
  return { empresa, cuenta, store };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(AHORA));
});
afterEach(async () => {
  vi.useRealTimers();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

const cuotaDe = (franjas: { tipo: string; texto: string }[]) => franjas.find((f) => f.tipo === "cuota");

describe("RF-40 · franja de cuota", () => {
  it("C1 · franja de cuota al 80 %", async () => {
    const m = await armar();
    const e = await m.empresa("Estudio Prueba", "ana@example.com", { planId: "inicial", trabajos: 24 });
    const { status, cuerpo } = await m.cuenta(e.cookie);
    expect(status).toBe(200);
    expect(cuerpo.franjas).toEqual([
      {
        tipo: "cuota",
        texto: "Usaste 24 de 30 documentos de este mes. Al llegar al límite no podrás iniciar más documentos hasta el 1 de enero.",
        accion: ACCION,
      },
    ]);
  });

  it("C2 · bordes y textos de la franja de cuota", async () => {
    const m = await armar();
    const TEXTO_100 = "Llegaste al límite de 30 documentos de este mes. Podrás iniciar más documentos el 1 de enero o al cambiar de plan.";
    const TEXTO_80 = "Usaste 24 de 30 documentos de este mes. Al llegar al límite no podrás iniciar más documentos hasta el 1 de enero.";

    const a = await m.empresa("Empresa A", "a@example.com", { planId: "inicial", trabajos: 23 });
    expect(cuotaDe((await m.cuenta(a.cookie)).cuerpo.franjas), "(a) 23 de 30").toBeUndefined();

    const b = await m.empresa("Empresa B", "b@example.com", { planId: "inicial", trabajos: 30 });
    expect(cuotaDe((await m.cuenta(b.cookie)).cuerpo.franjas), "(b) 30 de 30").toEqual({ tipo: "cuota", texto: TEXTO_100, accion: ACCION });

    const c = await m.empresa("Empresa C", "c@example.com", { planId: "inicial", trabajos: 35 });
    expect(cuotaDe((await m.cuenta(c.cookie)).cuerpo.franjas)?.texto, "(c) 35 de 30").toBe(TEXTO_100);

    const d = await m.empresa("Empresa D", "d@example.com", { planId: "empresa", trabajos: 800 });
    const franjaD = cuotaDe((await m.cuenta(d.cookie)).cuerpo.franjas);
    expect(franjaD?.texto.startsWith("Usaste 800 de 1.000 documentos de este mes."), "(d) 800 de 1.000").toBe(true);

    const e = await m.empresa("Empresa E", "e@example.com", { planId: "empresa", trabajos: 1000 });
    expect(cuotaDe((await m.cuenta(e.cookie)).cuerpo.franjas)?.texto, "(e) 1000 de 1000").toBe(
      "Llegaste al límite de 1.000 documentos de este mes. Podrás iniciar más documentos el 1 de enero o al cambiar de plan.",
    );

    const f = await m.empresa("Empresa F", "f@example.com", { planId: "plan_que_ya_no_existe", trabajos: 40 });
    const cuentaF = (await m.cuenta(f.cookie)).cuerpo;
    expect(cuentaF.limites, "(f) sin catálogo").toBeNull();
    expect(cuotaDe(cuentaF.franjas), "(f) sin límite no hay franja").toBeUndefined();

    // (g) 24 trabajos entre el 1 y el 30 de diciembre y el reloj en el 31 de diciembre a las 23:00 de Santiago
    vi.setSystemTime(Date.parse("2027-01-01T02:00:00.000Z"));
    const fechas = Array.from({ length: 24 }, (_, i) => `2026-12-${String(1 + (i % 30)).padStart(2, "0")}T15:00:00.000Z`);
    const g = await m.empresa("Empresa G", "g@example.com", { planId: "inicial", trabajos: fechas });
    expect(cuotaDe((await m.cuenta(g.cookie)).cuerpo.franjas)?.texto, "(g) fin de mes en Santiago").toBe(TEXTO_80);
  });

  it("C3 · orden de las franjas y cuenta suspendida", async () => {
    const m = await armar();

    const a = await m.empresa("Empresa A", "a@example.com", { planId: "profesional", estado: "prueba", trabajos: 120, verificada: false });
    const franjasA = (await m.cuenta(a.cookie)).cuerpo.franjas as { tipo: string; texto: string; accion?: unknown }[];
    expect(franjasA.map((f) => f.tipo)).toEqual(["prueba", "cuota", "correo_sin_verificar"]);
    expect(franjasA[0].texto).toMatch(/^Te quedan \d+ días de prueba$/);
    expect(franjasA[0].accion).toEqual({ etiqueta: "Elegir plan", href: "/configuracion/plan" });
    expect(franjasA[2]).toEqual({ tipo: "correo_sin_verificar", texto: "Confirma tu correo" });

    const b = await m.empresa("Empresa B", "b@example.com", { planId: "inicial", estado: "pago_pendiente", trabajos: 30 });
    const franjasB = (await m.cuenta(b.cookie)).cuerpo.franjas as { tipo: string }[];
    expect(franjasB.map((f) => f.tipo)).toEqual(["pago_pendiente", "cuota"]);
    expect(franjasB[0]).toEqual({
      tipo: "pago_pendiente",
      texto: "No pudimos cobrar tu plan",
      accion: { etiqueta: "Actualizar medio de pago", href: "/configuracion/plan" },
    });

    const c = await m.empresa("Empresa C", "c@example.com", { planId: "inicial", estado: "suspendida", suspendidaPor: "operador", trabajos: 30 });
    const franjasC = (await m.cuenta(c.cookie)).cuerpo.franjas as { tipo: string; texto: string }[];
    expect(franjasC.map((f) => f.tipo)).toEqual(["suspendida"]);
    expect(franjasC[0]).not.toHaveProperty("accion");
    expect(franjasC[0].texto).toBe("Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.");
  });
});
