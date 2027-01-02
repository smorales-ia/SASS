/**
 * RF-17 · entrar como soporte: un operador abre una sesión de 30 minutos de solo lectura en una empresa, con motivo,
 * huella en las dos bitácoras y aviso a sus admins. Datos inventados; el correo es un doble y la base un MemoryStore,
 * nunca red. C17, C18 y C19 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";
import { correoCon } from "./ayudantes/correos";

const T = Date.parse("2026-12-02T02:00:00.000Z");
const M = 60_000;
const IP = "203.0.113.7";
const MOTIVO = "Revisar un trabajo con error";
const M5 = '{"error":"Tu sesión terminó. Vuelve a entrar."}';
const M403 = '{"error":"Tu rol no permite esta acción"}';

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  catalogs: [
    {
      id: "proyectos",
      name: "Proyectos",
      singular: "Proyecto",
      titleField: "nombre",
      fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }],
      seed: [{ nombre: "Proyecto Uno" }],
    },
  ],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
} as Pack;

type Handlers = ReturnType<typeof createHandlers>;
type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; ip?: string } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (ms: number) => vi.setSystemTime(ms);

const dirs: string[] = [];
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  enviar: ReturnType<typeof vi.fn>;
  ctl: { error?: string };
  A: { oid: string; uid: string; cookie: string; jobId: string };
  B: { oid: string; uid: string; cookie: string; jobId: string };
  op: { cookie: string; id: string };
}

const job = (id: string, orgId: string): Ent => ({
  id,
  orgId,
  createdBy: "u_x",
  name: `Trabajo ${id}`,
  templateId: "t",
  status: "borrador",
  params: {},
  selections: {},
  files: [],
  fields: {},
  issues: [],
  outputs: [],
  comparisons: [],
  steps: [],
  progress: 0,
  audit: [],
  createdAt: new Date(T).toISOString(),
  updatedAt: new Date(T).toISOString(),
});

async function mundo(): Promise<Mundo> {
  enT(T);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "soporte-"));
  dirs.push(dir);
  const ctl: { error?: string } = {};
  const enviar = vi.fn(async (_m: unknown) => {
    if (ctl.error) throw new Error(ctl.error);
  });
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);
  const reg = async (orgName: string, name: string, email: string, jobId: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.paraEmpresa(j.org.id).collection<Ent>("jobs").insert(job(jobId, j.org.id));
    return { oid: j.org.id as string, uid: j.user.id as string, cookie: cookieDe(res), jobId };
  };
  const A = await reg("Empresa Prueba", "Ana Prueba", "ana@example.com", "job_a");
  await store.collection<Ent>("users").insert({ id: "u_beto", orgId: A.oid, email: "beto@example.com", name: "Beto Prueba", role: "editor", passwordHash: await hashPassword("secreta123"), createdAt: new Date(T).toISOString() });
  const B = await reg("Empresa Otra", "Carla Prueba", "carla@example.com", "job_b");
  const op = await entrarComoOperador(app, h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
  enviar.mockClear();
  return { app, h, store, enviar, ctl, A, B, op };
}

/** «Entrar»: el operador entra a la empresa A con el motivo de siempre; `cookie` es la de soporte (vacía si no la dio) */
async function entrar(w: Mundo, init: { oid?: string; body?: unknown; cookie?: string; ip?: string } = {}) {
  const res = await llamar(w.h, "POST", `plataforma/orgs/${init.oid ?? w.A.oid}/impersonate`, { cookie: init.cookie ?? w.op.cookie, body: init.body ?? { motivo: MOTIVO }, ip: init.ip });
  return { res, cookie: cookieDe(res), setCookie: res.headers.get("set-cookie") ?? "" };
}
async function entrarOk(w: Mundo) {
  const e = await entrar(w);
  expect(e.res.status).toBe(200);
  expect(e.cookie.startsWith(`${sessionCookieName(w.app.pack.id)}=`)).toBe(true);
  return e.cookie;
}
const get = (w: Mundo, ruta: string, cookie: string) => llamar(w.h, "GET", ruta, { cookie });
const sesionesSoporte = async (w: Mundo) => (await w.store.collection<Ent>("sesiones").find()).filter((s) => s.soporte);
const bitPlat = (w: Mundo) => w.store.collection<Ent>("bitacora_plataforma").find();
const avisosSoporte = async (w: Mundo) => (await w.store.paraEmpresa(w.A.oid).collection<Ent>("avisos").find()).filter((a) => a.evento === "soporte_ingreso");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  enT(T);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-17 · entrar como soporte", () => {
  it("C1 · entrar como soporte crea la sesión marcada", async () => {
    const w = await mundo();
    const antes = (await w.store.collection<Ent>("sesiones").find()).length;
    expect(await sesionesSoporte(w)).toHaveLength(0);
    const e = await entrar(w);
    expect(e.res.status).toBe(200);
    expect(e.setCookie.startsWith(`${sessionCookieName(w.app.pack.id)}=`)).toBe(true);
    expect(e.setCookie).toContain("Max-Age=1800");
    expect(e.setCookie).toContain("HttpOnly");
    const todas = await w.store.collection<Ent>("sesiones").find();
    expect(todas).toHaveLength(antes + 1);
    const soporte = await sesionesSoporte(w);
    expect(soporte).toHaveLength(1);
    const reg = soporte[0];
    expect(reg.oid).toBe(w.A.oid);
    expect(reg.soporte.operadorId).toBe(w.op.id);
    expect(reg.soporte.motivo).toBe(MOTIVO);
    expect(new Date(reg.soporte.hasta).getTime()).toBe(T + 30 * M);
    expect(new Date(reg.expira).getTime()).toBe(T + 30 * M);
    if (reg.uid) expect((await w.store.collection<Ent>("users").find()).some((u) => u.id === reg.uid)).toBe(false);
    const token = decodeURIComponent(e.cookie.split("=").slice(1).join("="));
    expect(JSON.stringify(reg)).not.toContain(token);
  });

  it("C2 · la sesión de soporte es lector de la empresa", async () => {
    const w = await mundo();
    const cookie = await entrarOk(w);
    const res = await get(w, "auth/me", cookie);
    expect(res.status).toBe(200);
    const texto = await res.text();
    const j = JSON.parse(texto);
    expect(j.org.id).toBe(w.A.oid);
    expect(j.user.role).toBe("lector");
    expect(j.soporte.operador).toBe("Operador Prueba");
    expect(new Date(j.soporte.hasta).getTime()).toBe(T + 30 * M);
    for (const prohibido of ["passwordHash", "totpSecretoCifrado", "codigosRespaldo"]) expect(texto).not.toContain(prohibido);
  });

  it("C3 · soporte ve los datos de la empresa", async () => {
    const w = await mundo();
    const cookie = await entrarOk(w);
    const lista = await get(w, "jobs", cookie);
    expect(lista.status).toBe(200);
    const texto = await lista.text();
    expect(texto).toContain(w.A.jobId);
    expect(texto).not.toContain(w.B.jobId);
    expect((await get(w, `jobs/${w.A.jobId}`, cookie)).status).toBe(200);
    expect((await get(w, "catalogs/proyectos", cookie)).status).toBe(200);
  });

  it("C4 · soporte no ve otra empresa", async () => {
    const w = await mundo();
    const cookie = await entrarOk(w);
    expect((await get(w, `jobs/${w.B.jobId}`, cookie)).status).toBe(404);
    const equipo = await get(w, "team", cookie);
    expect(await equipo.text()).not.toContain("carla@example.com");
  });

  it("C5 · 30 minutos sin renovar", async () => {
    const w = await mundo();
    const cookie = await entrarOk(w);
    enT(T + 10 * M);
    expect((await get(w, "auth/me", cookie)).status).toBe(200);
    enT(T + 29 * M);
    expect((await get(w, "auth/me", cookie)).status).toBe(200);
    expect(new Date((await sesionesSoporte(w))[0].expira).getTime()).toBe(T + 30 * M);
    enT(T + 30 * M + 1000);
    const fin = await get(w, "auth/me", cookie);
    expect(fin.status).toBe(401);
    expect(await fin.text()).toBe(M5);
  });

  it("C6 · solo lectura en toda mutación", async () => {
    const w = await mundo();
    const cookie = await entrarOk(w);
    const colA = (n: string) => w.store.paraEmpresa(w.A.oid).collection<Ent>(n).find();
    const foto = async () =>
      structuredClone({
        orgs: await w.store.collection<Ent>("orgs").find(),
        users: await w.store.collection<Ent>("users").find(),
        jobs: await colA("jobs"),
        catalog_items: await colA("catalog_items"),
        org_audit: await colA("org_audit"),
        avisos: await colA("avisos"),
        suscripciones: await colA("suscripciones"),
      });
    const antes = await foto();
    const mutaciones = RUTAS.filter((r) => r.sesion && !r.operador && r.metodo !== "GET").map((r) => ({ metodo: r.metodo as string, ruta: r.patron.replace(/:[a-z]+/g, "x_no_existe") }));
    mutaciones.push({ metodo: "DELETE", ruta: `jobs/${w.A.jobId}` });
    expect(mutaciones.length).toBeGreaterThan(20);
    for (const m of mutaciones) {
      const body = m.metodo === "PATCH" && m.ruta === "settings" ? { notifyByEmail: true } : {};
      const res = await llamar(w.h, m.metodo, m.ruta, { cookie, body });
      expect(res.status, `${m.metodo} ${m.ruta}`).toBe(403);
      expect(await res.text()).toBe(M403);
    }
    const ajustes = await llamar(w.h, "PATCH", "settings", { cookie, body: { notifyByEmail: true } });
    expect(ajustes.status).toBe(403);
    expect(await foto()).toEqual(antes);
  });

  it("C7 · una sesión normal no queda en solo lectura", async () => {
    const w = await mundo();
    await entrarOk(w);
    const login = await llamar(w.h, "POST", "auth/login", { body: { email: "ana@example.com", password: "secreta123" } });
    expect(login.status).toBe(200);
    const res = await llamar(w.h, "PATCH", "settings", { cookie: cookieDe(login), body: { notifyByEmail: true } });
    expect(res.status).toBe(200);
  });

  it("C8 · el ingreso queda en la bitácora de la empresa", async () => {
    const w = await mundo();
    await entrarOk(w);
    const ana = await (await get(w, "audit", w.A.cookie)).json();
    const fila = (ana.items as Reg[]).find((e) => e.action === "ingreso de soporte");
    expect(fila).toBeDefined();
    expect(String(fila!.by)).toContain("Operador Prueba");
    expect(String(fila!.detail)).toContain(MOTIVO);
    const carla = await (await get(w, "audit", w.B.cookie)).json();
    for (const e of carla.items as Reg[]) expect(JSON.stringify(e)).not.toContain("Operador Prueba");
  });

  it("C9 · el ingreso queda en la bitácora de plataforma", async () => {
    const w = await mundo();
    await entrarOk(w);
    const filas = await bitPlat(w);
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ operadorId: w.op.id, orgId: w.A.oid, accion: "impersonate", motivo: MOTIVO });
    expect(new Date(filas[0].fecha).getTime()).toBe(T);
    const texto = JSON.stringify(filas[0]);
    for (const dato of ["ana@example.com", "beto@example.com", "Ana Prueba", "Beto Prueba"]) expect(texto).not.toContain(dato);
  });

  it("C10 · se avisa a los admins", async () => {
    const w = await mundo();
    await entrarOk(w);
    const cuerpo = "Operador Prueba ingresó a Empresa Prueba en modo solo lectura el 1 de diciembre de 2026 por este motivo: Revisar un trabajo con error.";
    const avisos = await avisosSoporte(w);
    expect(avisos).toHaveLength(2);
    expect(avisos.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    for (const a of avisos) {
      expect(a.uid).toBe(w.A.uid);
      expect(a.asunto).toBe("Ingreso de soporte en tu cuenta");
      expect(a.cuerpo).toBe(cuerpo);
    }
    expect(avisos.some((a) => a.uid === "u_beto")).toBe(false);
    expect(w.enviar).toHaveBeenCalledTimes(1);
    const enviados = w.enviar.mock.calls.map((c) => c[0] as { para: string; asunto: string; html: string });
    const msg = correoCon(enviados, { asunto: "Ingreso de soporte en tu cuenta", para: "ana@example.com" });
    expect(msg.para).toBe("ana@example.com");
    expect(msg.asunto).toBe("Ingreso de soporte en tu cuenta");
    expect(msg.html).toContain("Producto Prueba");
    expect(msg.html).not.toContain("<a ");
    enT(T + 5 * M);
    await entrarOk(w);
    expect(await avisosSoporte(w)).toHaveLength(4);
  });

  it("C11 · un correo que falla no frena el ingreso", async () => {
    const w = await mundo();
    w.ctl.error = "falla de prueba";
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const e = await entrar(w);
    expect(e.res.status).toBe(200);
    expect((await get(w, "auth/me", e.cookie)).status).toBe(200);
  });

  it("C12 · franja de la sesión de soporte", async () => {
    const w = await mundo();
    const cookie = await entrarOk(w);
    const soporte = await get(w, "account", cookie);
    expect(soporte.status).toBe(200);
    expect((await soporte.json()).franjas).toContainEqual({ tipo: "soporte", texto: "Sesión de soporte de Operador Prueba · solo lectura · termina a las 23:30" });
    const normal = await (await get(w, "account", w.A.cookie)).json();
    expect((normal.franjas as Reg[]).some((f) => f.tipo === "soporte")).toBe(false);
  });

  it("C13 · sin motivo o sin empresa no entra", async () => {
    const w = await mundo();
    for (const body of [{}, { motivo: "" }, { motivo: "   " }]) {
      const e = await entrar(w, { body });
      expect(e.res.status, JSON.stringify(body)).toBe(400);
      const j = await e.res.json();
      expect(typeof j.error === "string" && j.error.length > 0).toBe(true);
    }
    const inexistente = await entrar(w, { oid: "org_no_existe" });
    expect(inexistente.res.status).toBe(404);
    expect(await inexistente.res.text()).toBe('{"error":"La organización no existe"}');
    expect(await sesionesSoporte(w)).toHaveLength(0);
    expect(await bitPlat(w)).toEqual([]);
    expect(await avisosSoporte(w)).toHaveLength(0);
  });

  it("C14 · solo un operador entra como soporte", async () => {
    const w = await mundo();
    for (const cookie of ["", w.A.cookie]) {
      const e = await entrar(w, { cookie });
      expect(e.res.status).toBe(401);
      expect(await e.res.text()).toBe(M5);
      expect(e.setCookie.startsWith(`${sessionCookieName(w.app.pack.id)}=`)).toBe(false);
    }
    expect(await sesionesSoporte(w)).toHaveLength(0);
    expect(await bitPlat(w)).toEqual([]);
    expect(await avisosSoporte(w)).toHaveLength(0);
  });

  it("C15 · fuera de las IP permitidas no hay consola", async () => {
    const w = await mundo();
    vi.stubEnv("CAPABASE_OPERADOR_IPS", "198.51.100.9");
    const fuera = await entrar(w, { ip: IP });
    expect(fuera.res.status).toBe(404);
    expect(await fuera.res.text()).toBe('{"error":"Ruta no encontrada"}');
    expect(fuera.setCookie).toBe("");
    expect(await sesionesSoporte(w)).toHaveLength(0);
    expect(await bitPlat(w)).toEqual([]);
    expect(await avisosSoporte(w)).toHaveLength(0);
    const dentro = await entrar(w, { ip: "198.51.100.9" });
    expect(dentro.res.status).toBe(200);
  });

  it("C16 · la ruta de soporte está en RUTAS como ruta de operador", () => {
    const con = RUTAS.filter((r) => r.metodo === "POST" && r.patron === "plataforma/orgs/:id/impersonate");
    expect(con).toHaveLength(1);
    expect(con[0].operador).toBe(true);
  });
});
