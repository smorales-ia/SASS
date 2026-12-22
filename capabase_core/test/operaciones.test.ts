/**
 * #64 · RF-56 · el cupo del mes cuenta operaciones: la semilla de cuatro planes, lo que se borra y ya se procesó, y la
 * unidad del pack en los textos. Datos inventados; MemoryStore, carpeta temporal y lector local: sin red ni base real.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

type Reg = Record<string, any>;
type Ent = { id: string } & Reg;
type Handlers = ReturnType<typeof createHandlers>;

const AHORA = "2026-12-15T15:00:00.000Z";
const APP = "https://app.prueba.test";
const msg = (n: number) => `Llegaste al límite de ${n} operaciones de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.`;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [{ key: "precio", label: "Precio", type: "text" }],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
  compare: [{ id: "vb", name: "Visto bueno", fields: ["precio"], approvalText: "Se da visto bueno." }],
};

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

const carpetas: string[] = [];
const enHora = (iso: string) => vi.setSystemTime(Date.parse(iso));

/** Un motor con la semilla de planes (o con los `planes` que se pasen) */
async function armar(planes: Reg[] = [], planPrueba = "corto") {
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", planPrueba);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "operaciones-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  for (const p of planes) await store.collection<Ent>("planes").insert(structuredClone(p) as Ent);
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo, sessionDays: 400, demo: false } as never);
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Ana Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    // sin cierre por inactividad: la misma cookie se usa semanas después
    await store.collection<Ent>("orgs").update(j.org.id, (o) => void (o.settings = { ...o.settings, inactividadMinutos: 0 }));
    return { oid: j.org.id as string, uid: j.user.id as string, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const crear = (cookie: string) => llamar(h, "POST", "jobs", { cookie, body: { templateId: "t", name: "Trabajo Prueba" } });
  const creado = async (cookie: string): Promise<string> => {
    const res = await crear(cookie);
    expect(res.status).toBe(201);
    return (await res.json()).id;
  };
  const jobs = (oid: string) => store.paraEmpresa(oid).collection<Ent>("jobs");
  const marcas = (oid: string) => store.paraEmpresa(oid).collection<Ent>("operaciones_borradas").find();
  /** Sube un archivo, procesa y espera a que la lectura termine */
  const procesar = async (cookie: string, oid: string, id: string) => {
    const form = new FormData();
    form.append("files", new File(["Precio: 100"], "datos.txt", { type: "text/plain" }));
    expect((await llamar(h, "POST", `jobs/${id}/files`, { cookie, form })).status).toBe(200);
    expect((await llamar(h, "POST", `jobs/${id}/process`, { cookie })).status).toBe(200);
    await vi.waitFor(async () => expect((await jobs(oid).get(id))!.status).not.toBe("extrayendo"), { timeout: 5000 });
    expect((await jobs(oid).get(id))!.startedAt).toBeDefined();
  };
  const borrar = async (cookie: string, id: string) => expect((await llamar(h, "DELETE", `jobs/${id}`, { cookie })).status).toBe(200);
  const cuenta = async (cookie: string) => (await llamar(h, "GET", "account", { cookie })).json();
  return { app, h, store, registrar, crear, creado, jobs, marcas, procesar, borrar, cuenta };
}

/** Un plan de prueba con cupo de 2 */
const CORTO = { id: "corto", nombre: "Corto", descripcion: "", precioMensual: "", limites: { trabajosMes: 2, miembros: 10 }, visible: true, orden: 1 };

/** A procesada y borrada, y B viva: el punto de partida de C5 y C7 */
async function borradaProcesada() {
  const m = await armar([CORTO]);
  const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
  const a = await m.creado(A.cookie);
  await m.procesar(A.cookie, A.oid, a);
  const b = await m.creado(A.cookie);
  const creada = (await m.jobs(A.oid).get(a))!.createdAt as string;
  await m.borrar(A.cookie, a);
  return { m, A, a, b, creada };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  enHora(AHORA);
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "400");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

describe("RF-56 · el límite cuenta operaciones", () => {
  it("C1 · semilla de cuatro planes por operación", async () => {
    const m = await armar();
    const { items } = await (await llamar(m.h, "GET", "plans")).json();
    expect(items.map((p: Reg) => [p.id, p.nombre, p.limites.trabajosMes, p.limites.miembros, p.precioMensual])).toEqual([
      ["independiente", "Independiente", 10, 1, ""],
      ["estudio", "Estudio", 30, 3, ""],
      ["profesional", "Profesional", 100, 10, ""],
      ["empresa", "Empresa", 400, 50, ""],
    ]);
  });

  it("C2 · base con planes no cambia", async () => {
    const propio = { id: "propio", nombre: "Propio", descripcion: "", precioMensual: "", limites: { trabajosMes: 5, miembros: 2 }, visible: true, orden: 1 };
    const m = await armar([propio]);
    expect(await m.store.collection<Ent>("planes").find()).toEqual([propio]);
  });

  it("C3 · 402 con la unidad del pack", async () => {
    const m = await armar([CORTO]);
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    await m.creado(A.cookie);
    await m.creado(A.cookie);
    expect((await m.cuenta(A.cookie)).uso.trabajosMes).toBe(2);
    const res = await m.crear(A.cookie);
    expect(res.status).toBe(402);
    expect(await res.json()).toEqual({ error: msg(2), code: "limite_trabajos" });
  });

  it("C4 · cotejar no suma", async () => {
    const m = await armar([CORTO]);
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const id = await m.creado(A.cookie);
    await m.jobs(A.oid).update(id, (x) => void (x.fields = { precio: { value: "100" } }));
    expect((await m.cuenta(A.cookie)).uso.trabajosMes).toBe(1);
    const form = new FormData();
    form.set("configId", "vb");
    form.set("file", new File(["Precio 100"], "borrador.txt", { type: "text/plain" }));
    const res = await llamar(m.h, "POST", `jobs/${id}/compare`, { cookie: A.cookie, form });
    expect(res.status).toBe(200);
    expect((await m.jobs(A.oid).get(id))!.comparisons).toHaveLength(1);
    expect((await m.cuenta(A.cookie)).uso.trabajosMes).toBe(1);
    expect(await m.jobs(A.oid).find()).toHaveLength(1);
  });

  it("C5 · borrar una procesada no devuelve el cupo", async () => {
    const { m, A, a, b } = await borradaProcesada();
    const { items } = await (await llamar(m.h, "GET", "jobs", { cookie: A.cookie })).json();
    expect(items.map((j: Reg) => j.id)).toEqual([b]);
    expect(items.map((j: Reg) => j.id)).not.toContain(a);
    expect((await m.cuenta(A.cookie)).uso.trabajosMes).toBe(2);
    const res = await m.crear(A.cookie);
    expect(res.status).toBe(402);
    expect(await res.json()).toEqual({ error: msg(2), code: "limite_trabajos" });
  });

  it("C6 · borrar una sin procesar libera el cupo", async () => {
    const m = await armar([CORTO]);
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const a = await m.creado(A.cookie);
    await m.creado(A.cookie);
    expect((await m.crear(A.cookie)).status).toBe(402); // gemelo de presencia: estaba en el límite
    await m.borrar(A.cookie, a);
    expect((await m.cuenta(A.cookie)).uso.trabajosMes).toBe(1);
    expect((await m.crear(A.cookie)).status).toBe(201);
    expect(await m.marcas(A.oid)).toEqual([]);
  });

  it("C7 · la marca guarda solo id, empresa y fecha", async () => {
    const { m, A, a, creada } = await borradaProcesada();
    expect(await m.marcas(A.oid)).toEqual([{ id: a, orgId: A.oid, createdAt: creada }]);

    const raiz = fileURLToPath(new URL("../src", import.meta.url));
    const lineas: string[] = [];
    for (const r of (await fs.readdir(raiz, { recursive: true })).map(String).filter((f) => f.endsWith(".ts"))) {
      const texto = await fs.readFile(path.join(raiz, r), "utf8");
      lineas.push(...texto.split("\n").filter((l) => /collection.*"operaciones_borradas"/.test(l)));
    }
    expect(lineas.length).toBeGreaterThan(0);
    for (const l of lineas) expect(l).toContain("paraEmpresa(");
  });

  it("C8 · la marca cuenta solo en su mes", async () => {
    enHora("2026-11-10T15:00:00.000Z");
    const m = await armar([CORTO]);
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const a = await m.creado(A.cookie);
    await m.procesar(A.cookie, A.oid, a);
    await m.borrar(A.cookie, a);
    expect((await m.cuenta(A.cookie)).uso.trabajosMes).toBe(1); // en noviembre sí cuenta
    enHora(AHORA);
    expect((await m.cuenta(A.cookie)).uso.trabajosMes).toBe(0);
  });

  it("C9 · la baja borra las marcas", async () => {
    const m = await armar([CORTO]);
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const B = await m.registrar("Otra Empresa", "admin@otra.test");
    for (const [oid, id] of [[A.oid, "job_a"], [B.oid, "job_b"]]) {
      await m.store.paraEmpresa(oid).collection<Ent>("operaciones_borradas").insert({ id, orgId: oid, createdAt: AHORA });
    }
    const res = await llamar(m.h, "DELETE", "org", { cookie: A.cookie, body: { confirmacion: "Empresa Prueba" } });
    expect(res.status).toBe(200);
    const todas = m.store.collection<Ent>("operaciones_borradas");
    expect(await todas.find((r) => r.orgId === A.oid)).toEqual([]);
    expect((await todas.find((r) => r.orgId === B.oid)).map((r) => r.id)).toEqual(["job_b"]);
  });

  it("C10 · aviso de cuota con la unidad del pack", async () => {
    // el motor arranca el día anterior: las diarias del arranque no toman el candado del día que corre el caso
    enHora("2026-11-15T15:00:00.000Z");
    const m = await armar([], "independiente");
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    for (let i = 0; i < 8; i++) await m.jobs(A.oid).insert({ id: `job_${i}`, orgId: A.oid, status: "borrador", createdAt: "2026-11-05T15:00:00.000Z", updatedAt: "2026-11-05T15:00:00.000Z" });
    enHora("2026-11-16T15:00:00.000Z");
    await m.app.tareas.correr(new Date("2026-11-16T15:00:00.000Z"));
    const avisos = (await m.store.paraEmpresa(A.oid).collection<Ent>("avisos").find()).filter((a) => a.evento === "cuota_80");
    expect(avisos.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    for (const a of avisos) {
      expect(a.cuerpo).toBe(`Empresa Prueba usó 8 de 10 operaciones del plan Independiente este mes. Puedes cambiar de plan en ${APP}/configuracion/plan.`);
    }
  });

  it("C11 · franja de cuota con la unidad del pack", async () => {
    const m = await armar([], "independiente");
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const trabajo = (i: number) => m.jobs(A.oid).insert({ id: `job_${i}`, orgId: A.oid, status: "borrador", createdAt: AHORA, updatedAt: AHORA });
    const franja = async () => (await m.cuenta(A.cookie)).franjas.find((f: Reg) => f.tipo === "cuota")?.texto;
    for (let i = 0; i < 8; i++) await trabajo(i);
    expect(await franja()).toBe("Usaste 8 de 10 operaciones de este mes. Al llegar al límite no podrás iniciar más operaciones hasta el 1 de enero.");
    await trabajo(8);
    await trabajo(9);
    expect(await franja()).toBe("Llegaste al límite de 10 operaciones de este mes. Podrás iniciar más operaciones el 1 de enero o al cambiar de plan.");
  });

  it("C18 · la lista dice qué operación se procesó", async () => {
    const m = await armar([CORTO]);
    const A = await m.registrar("Empresa Prueba", "admin@prueba.test");
    const a = await m.creado(A.cookie);
    await m.procesar(A.cookie, A.oid, a);
    const b = await m.creado(A.cookie);
    await m.store.collection<Ent>("users").insert({ id: "u_editor", orgId: A.oid, email: "editor@prueba.test", name: "Edu Editor", role: "editor", passwordHash: await hashPassword("secreta123"), correoVerificado: true, createdAt: AHORA });
    const login = await llamar(m.h, "POST", "auth/login", { body: { email: "editor@prueba.test", password: "secreta123" } });
    expect(login.status).toBe(200);
    const editor = (login.headers.get("set-cookie") ?? "").split(";")[0];
    const { items } = await (await llamar(m.h, "GET", "jobs", { cookie: editor })).json();
    const itemA = items.find((j: Reg) => j.id === a);
    const itemB = items.find((j: Reg) => j.id === b);
    expect(itemA.startedAt).toBe((await m.jobs(A.oid).get(a))!.startedAt);
    expect(Object.keys(itemB)).not.toContain("startedAt");
  });
});
