/**
 * Tarea 66 · bloque 4 · RF-72 · la tarea diaria `vencimientos` y su aviso (C8 a C12). `MemoryStore`, correo doble
 * (nunca red), reloj simulado. Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { TAREAS } from "../src/tareas/tareas";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const SECRETO = "cron-prueba-0000-0000";
const ASUNTO = "Una fecha de vencimiento se acerca";
const EVENTO = "vencimiento_proximo";
/** Reloj de la preparación: anterior a las corridas, para no tomar sus candados */
const PREPARACION = "2027-02-27T15:00:00.000Z";
/** Mediodía de Santiago de un día de marzo de 2027 */
const dia = (n: number) => new Date(`2027-03-${String(n).padStart(2, "0")}T15:00:00.000Z`);
const cuerpo = (trabajo: string, cuanto: string) =>
  `La fecha «Tipo B» de «${trabajo}» vence el 8 de marzo de 2027, ${cuanto}. Revisa los próximos vencimientos en https://app.ejemplo.test/inicio.`;

const pack = {
  id: "vencimientos",
  name: "Pack de vencimientos",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
  plazos: {
    tipos: [
      { id: "tipo-a", nombre: "Tipo A" },
      { id: "tipo-b", nombre: "Tipo B" },
      { id: "tipo-c", nombre: "Tipo C" },
    ],
    enlace: "/inicio",
  },
} as Pack;

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;
type Entrada = { tarea: string; frecuencia: string; estado: string };

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; bearer?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(PREPARACION));
  vi.stubEnv("CAPABASE_APP_URL", "https://app.ejemplo.test");
  vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

async function armar() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vencimientos-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const enviar = vi.fn(async (_m: { para: string; asunto: string }) => undefined);
  const correo = { proveedor: "consola", enviar } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@example.com", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const j = await reg.json();
  const oid = j.org.id as string;
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  for (const [id, email, name] of [
    ["usr_editora", "editora@example.com", "Editora Prueba"],
    ["usr_otra", "otra.persona@example.com", "Otra Persona"],
  ]) {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name, role: "editor", correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() });
  }
  const login = await llamar(h, "POST", "auth/login", { body: { email: "editora@example.com", password: "secreta123" } });
  expect(login.status).toBe(200);
  const cookie = cookieDe(login);

  const jobs = store.paraEmpresa(oid).collection<Ent>("jobs");
  /** Operación de la editora con «Tipo B» en `fecha`; `sinResponsable` la deja como una anterior a RF-67 */
  const operacion = async (name: string, fecha: string | null = "2027-03-08", sinResponsable = true) => {
    const res = await llamar(h, "POST", "jobs", { cookie, body: { templateId: "t", name } });
    expect(res.status).toBe(201);
    const id = (await res.json()).id as string;
    const put = await llamar(h, "PUT", `jobs/${id}/plazos`, { cookie, body: { plazos: [{ tipo: "tipo-b", fecha }] } });
    expect(put.status, await put.clone().text()).toBe(200);
    if (sinResponsable) await jobs.update(id, (x) => void delete x.assignee);
    return id;
  };

  const correr = async (ahora: Date) => {
    const r = (await app.tareas.correr(ahora)) as { tareas: Entrada[] };
    const entrada = r.tareas.find((t) => t.tarea === "vencimientos");
    expect(entrada, "la tarea vencimientos está en el resumen").toBeDefined();
    expect(entrada!.estado).toBe("corrida");
  };
  const avisos = async () => (await store.paraEmpresa(oid).collection<Ent>("avisos").find()).filter((a) => a.evento === EVENTO);
  const correos = () => enviar.mock.calls.map((c) => c[0]).filter((m) => m.asunto === ASUNTO);
  return { app, h, store, oid, cookie, jobs, operacion, correr, avisos, correos };
}

describe("RF-72 · tarea vencimientos", () => {
  it("C8 · vencimientos es una tarea diaria con candado", async () => {
    const lista = TAREAS.map((t) => t.nombre as string);
    expect(TAREAS).toContainEqual({ nombre: "vencimientos", frecuencia: "diaria" });
    expect(lista.indexOf("vencimientos")).toBeGreaterThan(lista.indexOf("respaldo"));

    const m = await armar();
    vi.setSystemTime(dia(1));
    const tareas = async () => {
      const res = await llamar(m.h, "POST", "plataforma/tareas", { bearer: SECRETO });
      expect(res.status).toBe(200);
      return ((await res.json()).tareas as Entrada[]).find((t) => t.tarea === "vencimientos");
    };
    expect((await tareas())?.estado).toBe("corrida");
    const ids = (await m.store.collection<Ent>("tareas_corridas").find()).map((r) => r.id);
    expect(ids).toContain("vencimientos:2027-03-01");
    expect((await tareas())?.estado).toBe("saltada");
  });

  it("C9 · avisa a 7 días en la app y por correo", async () => {
    const m = await armar();
    await m.operacion("Operación Prueba");
    await m.correr(dia(1));
    const regs = await m.avisos();
    expect(regs).toHaveLength(2);
    expect(regs.map((r) => r.canal).sort()).toEqual(["app", "correo"]);
    for (const r of regs) {
      expect(r.uid).toBe("usr_editora");
      expect(r.asunto).toBe(ASUNTO);
      expect(r.cuerpo).toBe(cuerpo("Operación Prueba", "en 7 días"));
    }
    expect(m.correos()).toHaveLength(1);
    expect(m.correos()[0].para).toBe("editora@example.com");
  });

  it("C10 · una vez por día de aviso, sin vencidas", async () => {
    const m = await armar();
    await m.operacion("Operación Prueba");
    const acumulado: Array<[number, number]> = [[1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 4], [8, 4], [9, 4]];
    for (const [d, total] of acumulado) {
      await m.correr(dia(d));
      expect(await m.avisos(), `avisos tras el ${d} de marzo`).toHaveLength(total);
    }
    const cuerpos = (await m.avisos()).map((r) => r.cuerpo).sort();
    expect(cuerpos).toEqual([cuerpo("Operación Prueba", "en 1 día"), cuerpo("Operación Prueba", "en 1 día"), cuerpo("Operación Prueba", "en 7 días"), cuerpo("Operación Prueba", "en 7 días")].sort());
    expect(m.correos()).toHaveLength(2);

    // se perdió la corrida del 1: el aviso sale el 2 y no se repite hasta el 7
    vi.setSystemTime(new Date(PREPARACION));
    const n = await armar();
    await n.operacion("Operación Prueba");
    for (const [d, total] of [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 4]]) {
      await n.correr(dia(d));
      expect(await n.avisos(), `avisos tras el ${d} de marzo`).toHaveLength(total);
    }
    expect((await n.avisos()).filter((r) => r.cuerpo === cuerpo("Operación Prueba", "en 6 días"))).toHaveLength(2);
  });

  it("C11 · vacías, archivadas, responsable y persona ausente", async () => {
    const m = await armar();
    await m.operacion("Sin fecha", null);
    const archivada = await m.operacion("Archivada");
    expect((await llamar(m.h, "PATCH", `jobs/${archivada}`, { cookie: m.cookie, body: { archived: true } })).status).toBe(200);
    const asignada = await m.operacion("Asignada a otra", "2027-03-08", false);
    expect((await llamar(m.h, "PATCH", `jobs/${asignada}`, { cookie: m.cookie, body: { assignee: "usr_otra" } })).status).toBe(200);
    const huerfana = await m.operacion("Sin persona");
    await m.jobs.update(huerfana, (x) => void (x.createdBy = "usr_ya_no_esta"));
    await m.operacion("Propia");

    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await m.correr(dia(1));
    const regs = await m.avisos();
    const de = (trabajo: string) => regs.filter((r) => r.cuerpo === cuerpo(trabajo, "en 7 días")).map((r) => `${r.uid}:${r.canal}`).sort();
    expect(de("Asignada a otra")).toEqual(["usr_otra:app", "usr_otra:correo"]);
    expect(de("Propia")).toEqual(["usr_editora:app", "usr_editora:correo"]);
    expect(regs).toHaveLength(4);
    expect(m.correos().map((c) => c.para).sort()).toEqual(["editora@example.com", "otra.persona@example.com"]);

    const lineas = error.mock.calls.map((c) => c.map(String).join(" ")).filter((l) => /vencimiento/i.test(l));
    expect(lineas.length, "una línea en console.error por la operación sin persona").toBeGreaterThan(0);
    for (const l of lineas) expect(l).not.toMatch(/@|Editora|Otra Persona|Admin Prueba/);

    const fuente = await fs.readFile(fileURLToPath(new URL("../src/tareas/vencimientos.ts", import.meta.url)), "utf8");
    expect(fuente).toContain("responsibleUserId");
  });

  it("C12 · el correo de vencimiento se puede apagar", async () => {
    const entrada = (catalogoAvisos as unknown as Record<string, { apagable: boolean; canales: string[] }>)[EVENTO];
    expect(entrada).toMatchObject({ apagable: true, canales: ["app", "correo"] });

    const m = await armar();
    await m.operacion("Operación Prueba");
    const put = await llamar(m.h, "PUT", "notifications/preferences", { cookie: m.cookie, body: { correo: { [EVENTO]: false } } });
    expect(put.status).toBe(200);
    const items = (await put.json()).items as Array<{ evento: string; correo: boolean; bloqueado: boolean }>;
    expect(items.find((i) => i.evento === EVENTO)).toMatchObject({ correo: false, bloqueado: false });
    await m.correr(dia(1));
    const regs = await m.avisos();
    expect(regs.map((r) => r.canal)).toEqual(["app"]);
    expect(regs[0].uid).toBe("usr_editora");
    expect(m.correos()).toHaveLength(0);
  });
});
