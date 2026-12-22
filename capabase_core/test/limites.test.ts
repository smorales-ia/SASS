/**
 * RF-12 · límites del plan (402 `limite_trabajos` y `limite_miembros`). Datos inventados; el correo es un doble de
 * `Correo.enviar`, nunca red. C9, C10 y C16 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Pack } from "../src/types";

const AHORA = "2026-12-10T15:00:00.000Z";
const DIA = 86_400_000;
const msg = (n: number | string) => `Llegaste al límite de ${n} documentos de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.`;
const msgMiembros = (n: number) => `Tu plan permite ${n} personas. Cambia de plan o quita a alguien para invitar.`;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

interface Mensaje {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}
interface Limites {
  trabajosMes: number;
  miembros: number;
}

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enHora = (iso: string | number) => vi.setSystemTime(typeof iso === "string" ? Date.parse(iso) : iso);
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

const carpetas: string[] = [];

/** `Capabase` con `planes` llena antes de crearlo (así no se siembra) y el plan de prueba elegido por el entorno */
async function armar(profesional: Limites, inicial: Limites = { trabajosMes: 3, miembros: 10 }) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "limites-"));
  carpetas.push(tmp);
  const llamadas: Mensaje[] = [];
  const correo = {
    proveedor: "consola" as const,
    enviar: async (m: Mensaje) => {
      llamadas.push(m);
    },
  };
  const store = new MemoryStore();
  const planes = store.collection<any>("planes");
  await planes.insert({ id: "inicial", nombre: "Inicial", descripcion: "", precioMensual: "", limites: inicial, visible: true, orden: 1 });
  await planes.insert({ id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "", limites: profesional, visible: true, orden: 2 });
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo, sessionDays: 400 });
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cuerpo = await res.json();
    await store.collection<any>("users").update(cuerpo.user.id, (u) => {
      u.correoVerificado = true;
    });
    return { cookie: cookieDe(res), uid: cuerpo.user.id as string, oid: cuerpo.org.id as string };
  };
  const agregar = (oid: string, id: string, email: string) =>
    store.collection<any>("users").insert({ id, orgId: oid, email, name: email.split("@")[0], role: "editor", passwordHash: "x", createdAt: new Date().toISOString() } as never);
  const trabajo = (cookie: string) => llamar(h, "POST", "jobs", { cookie, body: { templateId: "t", name: "Trabajo Prueba" } });
  const invitar = (cookie: string, email: string) => llamar(h, "POST", "team", { cookie, body: { email, role: "editor" } });
  const equipo = async (cookie: string) => {
    const res = await llamar(h, "GET", "team", { cookie });
    expect(res.status).toBe(200);
    return res.json();
  };
  const esperarCorreo = async (para: string) => {
    const t0 = performance.now();
    while (!llamadas.some((l) => l.para === para) && performance.now() - t0 < 1000) await esperaReal(10);
  };
  return { app, store, h, registrar, agregar, trabajo, invitar, equipo, llamadas, esperarCorreo };
}

async function cuerpoDe(res: Response) {
  return res.json();
}

beforeEach(() => {
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", "profesional");
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.useFakeTimers({ toFake: ["Date"] });
  enHora(AHORA);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

describe("RF-12 · límites del plan", () => {
  it("C1 · crear por sobre trabajosMes responde 402 y no crea", async () => {
    const m = await armar({ trabajosMes: 2, miembros: 10 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    const r1 = await m.trabajo(A.cookie);
    const r2 = await m.trabajo(A.cookie);
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    const r3 = await m.trabajo(A.cookie);
    expect(r3.status).toBe(402);
    expect(await r3.json()).toEqual({ error: msg(2), code: "limite_trabajos" });
    const lista = await (await llamar(m.h, "GET", "jobs", { cookie: A.cookie })).json();
    expect(lista.items.map((j: { id: string }) => j.id).sort()).toEqual([(await r1.json()).id, (await r2.json()).id].sort());
  });

  it("C2 · el mes es el de Santiago en horario de verano", async () => {
    const m = await armar({ trabajosMes: 2, miembros: 10 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    enHora("2026-11-15T15:00:00.000Z");
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    enHora("2026-12-01T02:30:00.000Z");
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    enHora("2026-12-01T02:45:00.000Z");
    const noviembre = await m.trabajo(A.cookie);
    expect(noviembre.status).toBe(402);
    expect((await noviembre.json()).code).toBe("limite_trabajos");
    enHora("2026-12-01T03:30:00.000Z");
    expect((await m.trabajo(A.cookie)).status).toBe(201);
  });

  it("C3 · el mes es el de Santiago en horario de invierno", async () => {
    const m = await armar({ trabajosMes: 2, miembros: 10 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    enHora("2026-06-15T15:00:00.000Z");
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    enHora("2026-07-01T03:30:00.000Z");
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    enHora("2026-07-01T03:45:00.000Z");
    const junio = await m.trabajo(A.cookie);
    expect(junio.status).toBe(402);
    expect((await junio.json()).code).toBe("limite_trabajos");
    enHora("2026-07-01T04:30:00.000Z");
    expect((await m.trabajo(A.cookie)).status).toBe(201);
  });

  it("C4 · el límite sale del plan de la empresa", async () => {
    vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial");
    const m = await armar({ trabajosMes: 2, miembros: 10 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    for (let i = 0; i < 3; i++) expect((await m.trabajo(A.cookie)).status).toBe(201);
    const cuarta = await m.trabajo(A.cookie);
    expect(cuarta.status).toBe(402);
    expect((await cuarta.json()).error).toBe(msg(3));
  });

  it("C5 · trabajos y personas de otra empresa no cuentan", async () => {
    const m = await armar({ trabajosMes: 2, miembros: 2 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    const B = await m.registrar("Empresa Prueba B", "Beto", "beto@example.com");
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    expect((await m.trabajo(A.cookie)).status).toBe(402); // gemelo de presencia: A sí está en su límite
    await m.agregar(B.oid, "usr_pia", "pia@example.com");
    await m.agregar(B.oid, "usr_quique", "quique@example.com");
    expect((await m.trabajo(B.cookie)).status).toBe(201);
    expect((await m.invitar(A.cookie, "dario@example.com")).status).toBe(201);
  });

  it("C6 · invitar por sobre miembros responde 402 y no invita", async () => {
    const m = await armar({ trabajosMes: 50, miembros: 3 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    expect((await m.invitar(A.cookie, "bruno@example.com")).status).toBe(201);
    expect((await m.invitar(A.cookie, "carla@example.com")).status).toBe(201);
    const tercera = await m.invitar(A.cookie, "dario@example.com");
    expect(tercera.status).toBe(402);
    expect(await tercera.json()).toEqual({ error: msgMiembros(3), code: "limite_miembros" });
    const texto = JSON.stringify(await m.equipo(A.cookie));
    expect(texto).toContain("bruno@example.com");
    expect(texto).not.toContain("dario@example.com");
    await m.esperarCorreo("bruno@example.com");
    await m.esperarCorreo("carla@example.com");
    expect(m.llamadas.some((l) => l.para === "bruno@example.com")).toBe(true);
    expect(m.llamadas.some((l) => l.para === "dario@example.com")).toBe(false);
  });

  it("C7 · anular una invitación libera un cupo", async () => {
    const m = await armar({ trabajosMes: 50, miembros: 3 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    expect((await m.invitar(A.cookie, "bruno@example.com")).status).toBe(201);
    expect((await m.invitar(A.cookie, "carla@example.com")).status).toBe(201);
    expect((await m.invitar(A.cookie, "dario@example.com")).status).toBe(402);
    const { invitaciones } = await m.equipo(A.cookie);
    const carla = invitaciones.find((i: { email: string }) => i.email === "carla@example.com");
    expect(carla).toBeDefined();
    const anular = await llamar(m.h, "DELETE", `team/invitations/${carla.id}`, { cookie: A.cookie });
    expect(anular.status).toBe(200);
    expect((await m.invitar(A.cookie, "dario@example.com")).status).toBe(201);
  });

  it("C8 · las personas cuentan y quitar a una libera un cupo", async () => {
    const m = await armar({ trabajosMes: 50, miembros: 3 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    await m.agregar(A.oid, "usr_pia", "pia@example.com");
    await m.agregar(A.oid, "usr_quique", "quique@example.com");
    const primero = await m.invitar(A.cookie, "dario@example.com");
    expect(primero.status).toBe(402);
    expect((await primero.json()).code).toBe("limite_miembros");
    const quitar = await llamar(m.h, "DELETE", "team/usr_quique", { cookie: A.cookie });
    expect(quitar.status).toBe(200);
    expect((await m.invitar(A.cookie, "dario@example.com")).status).toBe(201);
  });

  it("C11 · borrar un trabajo del mes libera un cupo", async () => {
    const m = await armar({ trabajosMes: 2, miembros: 10 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    const j1 = await cuerpoDe(await m.trabajo(A.cookie));
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    const tercero = await m.trabajo(A.cookie);
    expect(tercero.status).toBe(402);
    expect((await tercero.json()).code).toBe("limite_trabajos");
    const borrar = await llamar(m.h, "DELETE", `jobs/${j1.id}`, { cookie: A.cookie });
    expect(borrar.status).toBe(200);
    expect((await m.trabajo(A.cookie)).status).toBe(201);
  });

  it("C12 · una invitación vencida no cuenta para miembros", async () => {
    const m = await armar({ trabajosMes: 50, miembros: 2 });
    enHora("2026-12-01T12:00:00.000Z");
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    // sin cierre por inactividad (RF-52): la misma cookie se usa 8 días después
    await m.store.collection<any>("orgs").update(A.oid, (o) => void (o.settings = { ...o.settings, inactividadMinutos: 0 }));
    expect((await m.invitar(A.cookie, "bruno@example.com")).status).toBe(201);
    const segunda = await m.invitar(A.cookie, "carla@example.com");
    expect(segunda.status).toBe(402);
    expect((await segunda.json()).code).toBe("limite_miembros");
    enHora(Date.parse("2026-12-01T12:00:00.000Z") + 8 * DIA);
    expect((await m.invitar(A.cookie, "carla@example.com")).status).toBe(201);
  });

  it("C13 · el límite se escribe sin separador de miles", async () => {
    const m = await armar({ trabajosMes: 1000, miembros: 10 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    const jobs = m.store.paraEmpresa(A.oid).collection<any>("jobs");
    for (let i = 1; i <= 1000; i++) await jobs.insert({ id: `job_prueba_${i}`, orgId: A.oid, createdAt: "2026-12-05T15:00:00.000Z" } as never);
    const res = await m.trabajo(A.cookie);
    expect(res.status).toBe(402);
    expect(await res.json()).toEqual({ error: msg(1000), code: "limite_trabajos" });
  });

  it("C14 · una empresa sin suscripción usa el plan de prueba", async () => {
    const m = await armar({ trabajosMes: 2, miembros: 10 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    const subs = m.store.paraEmpresa(A.oid).collection<{ id: string }>("suscripciones");
    const existentes = await subs.find();
    expect(existentes).toHaveLength(1);
    expect(await subs.remove(existentes[0].id)).toBe(true);
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    expect((await m.trabajo(A.cookie)).status).toBe(201);
    const tercera = await m.trabajo(A.cookie);
    expect(tercera.status).toBe(402);
    expect((await tercera.json()).error).toBe(msg(2));
  });

  it("C15 · la invitación de otra empresa al mismo correo no libera cupo en A", async () => {
    const m = await armar({ trabajosMes: 50, miembros: 2 });
    const A = await m.registrar("Empresa Prueba A", "Ana", "ana@example.com");
    const B = await m.registrar("Empresa Prueba B", "Beto", "beto@example.com");
    expect((await m.invitar(A.cookie, "comun@example.com")).status).toBe(201);
    expect((await m.invitar(B.cookie, "comun@example.com")).status).toBe(201);
    const otro = await m.invitar(A.cookie, "otro@example.com");
    expect(otro.status).toBe(402);
    expect((await otro.json()).code).toBe("limite_miembros");
    const { invitaciones } = await m.equipo(A.cookie);
    expect(invitaciones.map((i: { email: string }) => i.email)).toContain("comun@example.com");
  });
});
