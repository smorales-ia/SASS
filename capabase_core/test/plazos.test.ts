/**
 * Tarea 66 · bloque 4 · RF-72 · plazos y vencimientos en el núcleo (C1 a C7 y C21). Pack de prueba sin términos de
 * rubro, `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA ni red), correo doble. Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import * as nucleo from "../src/index";
import { hashPassword } from "../src/auth/auth";
import { entrarComoOperador } from "./ayudantes/operador";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const HOY = "2027-03-01T15:00:00.000Z"; // mediodía de Santiago
const IP = "203.0.113.10";
const INVALIDO = { error: "Revisa los plazos: hay una fecha no válida o una fecha agregada sin nombre." };
const NO_DOC = { error: "No encontramos este documento" };
const ROL = { error: "Tu rol no permite esta acción" };

const TIPOS = [
  { id: "tipo-a", nombre: "Tipo A" },
  { id: "tipo-b", nombre: "Tipo B" },
  { id: "tipo-c", nombre: "Tipo C" },
];

const packPrueba = (conPlazos = true): Pack =>
  ({
    id: "plazos",
    name: "Pack de plazos",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [{ key: "campo.fecha", label: "Fecha del documento", type: "date", aliases: ["Fecha"] }],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    ...(conPlazos ? { plazos: { tipos: TIPOS, enlace: "/inicio" } } : {}),
  }) as Pack;

type Handlers = ReturnType<typeof createHandlers>;
type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(HOY));
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

async function armar(conPlazos = true) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "plazos-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack: packPrueba(conPlazos), dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { oid: j.org.id as string, cookie: cookieDe(res) };
  };
  const admin = await registrar("Empresa Prueba", "admin@example.com");
  const otra = await registrar("Otra Empresa", "otra@example.com");

  const alta = async (oid: string, id: string, email: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name: "Persona Prueba", role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() });
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return { id, email, cookie: cookieDe(res) };
  };
  const editor = await alta(admin.oid, "usr_editor", "editor@example.com", "editor");
  const lector = await alta(admin.oid, "usr_lector", "lector@example.com", "lector");
  const editorB = await alta(otra.oid, "usr_editor_b", "editor.b@example.com", "editor");

  const crear = async (cookie = editor.cookie, name = "Operación Prueba") => {
    const res = await llamar(h, "POST", "jobs", { cookie, body: { templateId: "t", name } });
    expect(res.status).toBe(201);
    return (await res.json()).id as string;
  };
  const jobs = (oid = admin.oid) => store.paraEmpresa(oid).collection<Ent>("jobs");
  const leer = async (id: string) => (await jobs().get(id)) as Ent;
  const get = (id: string, cookie = lector.cookie) => llamar(h, "GET", `jobs/${id}/plazos`, { cookie });
  const put = (id: string, plazos: unknown, cookie = editor.cookie) => llamar(h, "PUT", `jobs/${id}/plazos`, { cookie, body: { plazos } });
  return { app, h, store, admin, otra, editor, lector, editorB, crear, jobs, leer, get, put };
}
type Mundo = Awaited<ReturnType<typeof armar>>;

const C2_BODY = [
  { tipo: "tipo-b", fecha: "2027-03-10" },
  { nombre: "Póliza de prueba", fecha: "2027-04-01" },
];

/** La operación de C2: «Tipo B» con fecha y una fecha agregada */
async function operacionC2(m: Mundo) {
  const id = await m.crear();
  const res = await m.put(id, C2_BODY);
  expect(res.status, await res.clone().text()).toBe(200);
  const plazos = (await res.json()).plazos as Reg[];
  return { id, plazos, agregada: plazos.find((p) => p.nombre === "Póliza de prueba")! };
}

const VACIOS = TIPOS.map((t) => ({ id: t.id, tipo: t.id, nombre: t.nombre, fecha: null }));

describe("RF-72 · plazos de una operación", () => {
  it("C1 · sin fechas guardadas, los tipos del pack salen vacíos", async () => {
    const m = await armar();
    const id = await m.crear();
    await m.jobs().update(id, (j) => void (j.fields = { "campo.fecha": { value: "2027-03-01", source: "manual" } }));
    const res = await m.get(id);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ plazos: VACIOS });
    expect((m.app.packInfo() as unknown as { plazos?: { tipos: unknown } }).plazos?.tipos).toEqual(TIPOS);

    const sin = await armar(false);
    const otro = await sin.crear();
    const r = await sin.get(otro);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ plazos: [] });
    expect((sin.app.packInfo() as unknown as { plazos?: { tipos?: unknown[] } }).plazos?.tipos ?? []).toEqual([]);
  });

  it("C2 · guardar plazos los deja en la operación y en su historia", async () => {
    const m = await armar();
    const { id, plazos, agregada } = await operacionC2(m);
    expect(plazos).toHaveLength(4);
    expect(plazos.slice(0, 3)).toEqual([VACIOS[0], { ...VACIOS[1], fecha: "2027-03-10" }, VACIOS[2]]);
    expect(agregada).toEqual({ id: expect.any(String), nombre: "Póliza de prueba", fecha: "2027-04-01" });
    expect(TIPOS.map((t) => t.id)).not.toContain(agregada.id);
    expect(await (await m.get(id)).json()).toEqual({ plazos });
    const job = await m.leer(id);
    const ultimo = job.audit.at(-1) as Reg;
    expect(ultimo).toMatchObject({ by: m.editor.email, action: "plazos editados" });
    expect(ultimo.detail).toContain("Tipo B: — → 2027-03-10");
    expect(ultimo.detail).toContain("Póliza de prueba: — → 2027-04-01");
    expect(job.audit.filter((a: Reg) => a.action === "plazos editados")).toHaveLength(1);
  });

  it("C3 · sin cambios no hay evento; editar y quitar una agregada", async () => {
    const m = await armar();
    const { id, plazos } = await operacionC2(m);
    const antes = await m.leer(id);
    vi.setSystemTime(Date.parse(HOY) + 60_000);
    const res = await m.put(id, C2_BODY);
    expect(res.status).toBe(200);
    expect((await res.json()).plazos).toEqual(plazos);
    const igual = await m.leer(id);
    expect(igual.audit).toEqual(antes.audit);
    expect(igual.updatedAt).toBe(antes.updatedAt);

    const agregada = plazos.find((p) => p.nombre === "Póliza de prueba")!;
    const editado = await m.put(id, [C2_BODY[0], { id: agregada.id, nombre: "Póliza de prueba", fecha: "2027-04-02" }]);
    expect(editado.status).toBe(200);
    expect(((await editado.json()).plazos as Reg[]).find((p) => p.id === agregada.id)?.fecha).toBe("2027-04-02");
    const tras = await m.leer(id);
    expect(tras.audit).toHaveLength(antes.audit.length + 1);
    expect(tras.audit.at(-1).detail).toContain("Póliza de prueba: 2027-04-01 → 2027-04-02");

    const n = await armar();
    const c2 = await operacionC2(n);
    const previos = (await n.leer(c2.id)).audit.length;
    const quitado = await n.put(c2.id, [C2_BODY[0]]);
    expect(quitado.status).toBe(200);
    expect((await quitado.json()).plazos).toHaveLength(3);
    const fin = await n.leer(c2.id);
    expect(fin.audit).toHaveLength(previos + 1);
    expect(fin.audit.at(-1).detail).toContain("Póliza de prueba: 2027-04-01 → —");
  });

  it("C4 · un plazo no válido responde 400 sin escribir", async () => {
    const m = await armar();
    const { id } = await operacionC2(m);
    const antes = await m.leer(id);
    vi.setSystemTime(Date.parse(HOY) + 60_000);
    const agregadas = (n: number, largo = 80) => Array.from({ length: n }, (_, i) => ({ nombre: `${String(i).padStart(2, "0")}`.padEnd(largo, "x"), fecha: "2027-05-01" }));
    const casos: Array<[string, unknown[]]> = [
      ["fecha inexistente", [{ tipo: "tipo-b", fecha: "2027-02-30" }]],
      ["otro formato", [{ tipo: "tipo-b", fecha: "10-03-2027" }]],
      ["sin nombre", [{ nombre: "  ", fecha: "2027-04-01" }]],
      ["nombre de 81", [{ nombre: "x".repeat(81), fecha: "2027-04-01" }]],
      ["tipo desconocido", [{ tipo: "no-existe", fecha: "2027-04-01" }]],
      ["21 agregadas", agregadas(21, 10)],
    ];
    for (const [caso, plazos] of casos) {
      const res = await m.put(id, plazos);
      expect(res.status, caso).toBe(400);
      expect(await res.json(), caso).toEqual(INVALIDO);
      const job = await m.leer(id);
      expect(job, caso).toEqual(antes);
    }
    const tope = await m.put(id, agregadas(20));
    expect(tope.status).toBe(200);
    expect((await tope.json()).plazos).toHaveLength(23);
  });

  it("C5 · rol, empresa ajena y cuenta suspendida", async () => {
    const m = await armar();
    const { id, plazos } = await operacionC2(m);
    const antes = await m.leer(id);
    vi.setSystemTime(Date.parse(HOY) + 60_000);
    const cambio = [{ tipo: "tipo-a", fecha: "2027-06-01" }];

    // (a) lector: el rol se mira antes de buscar (un id inexistente responde igual)
    for (const destino of [id, "job_no_existe"]) {
      const res = await m.put(destino, cambio, m.lector.cookie);
      expect(res.status, destino).toBe(403);
      expect(await res.json()).toEqual(ROL);
    }
    // (b) sesión de soporte
    const op = await entrarComoOperador(m.app, m.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    const entrada = await llamar(m.h, "POST", `plataforma/orgs/${m.admin.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisar una operación con error" } });
    expect(entrada.status).toBe(200);
    const soporte = cookieDe(entrada);
    expect((await m.get(id, soporte)).status).toBe(200);
    for (const destino of [id, "job_no_existe"]) expect((await m.put(destino, cambio, soporte)).status, destino).toBe(403);

    // (c) editor de otra empresa: lo ajeno no se distingue de lo inexistente
    for (const destino of [id, "job_no_existe"]) {
      const res = await m.put(destino, cambio, m.editorB.cookie);
      expect(res.status, destino).toBe(404);
      expect(await res.json()).toEqual(NO_DOC);
    }
    const ajeno = await m.get(id, m.editorB.cookie);
    expect(ajeno.status).toBe(404);
    expect(await ajeno.json()).toEqual(NO_DOC);

    // (d) empresa suspendida
    const subs = m.store.paraEmpresa(m.admin.oid).collection<Ent>("suscripciones");
    const [sub] = await subs.find();
    await subs.update(sub.id, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "operador";
    });
    const res = await m.put(id, cambio);
    expect(res.status).toBe(402);
    expect((await res.json()).code).toBe("cuenta_suspendida");

    expect(await m.leer(id)).toEqual(antes);
    expect((await (await m.get(id)).json()).plazos).toEqual(plazos);
  });

  it("C6 · próximos 14 días, sin archivadas ni otra empresa", async () => {
    const m = await armar();
    const activa = await m.crear();
    expect(
      (
        await m.put(activa, [
          { tipo: "tipo-a", fecha: "2027-02-28" },
          { tipo: "tipo-b", fecha: "2027-03-01" },
          { tipo: "tipo-c", fecha: "2027-03-15" },
          { nombre: "Fuera de plazo", fecha: "2027-03-16" },
        ])
      ).status,
    ).toBe(200);
    const archivada = await m.crear(m.editor.cookie, "Operación Archivada");
    expect((await m.put(archivada, [{ tipo: "tipo-a", fecha: "2027-03-05" }])).status).toBe(200);
    expect((await llamar(m.h, "PATCH", `jobs/${archivada}`, { cookie: m.editor.cookie, body: { archived: true } })).status).toBe(200);
    const ajena = await m.crear(m.editorB.cookie, "Operación Ajena");
    expect((await m.put(ajena, [{ tipo: "tipo-a", fecha: "2027-03-02" }], m.editorB.cookie)).status).toBe(200);

    const res = await llamar(m.h, "GET", "plazos/proximos", { cookie: m.lector.cookie });
    expect(res.status).toBe(200);
    expect((await res.json()).items).toEqual([
      { jobId: activa, trabajo: "Operación Prueba", plazoId: "tipo-b", nombre: "Tipo B", fecha: "2027-03-01", dias: 0 },
      { jobId: activa, trabajo: "Operación Prueba", plazoId: "tipo-c", nombre: "Tipo C", fecha: "2027-03-15", dias: 14 },
    ]);
  });

  it("C7 · días de aviso por empresa", async () => {
    const m = await armar();
    const dias = (nucleo as unknown as { diasAvisoVencimiento?: (s: unknown) => number[] }).diasAvisoVencimiento;
    expect(typeof dias, "diasAvisoVencimiento exportada por el núcleo").toBe("function");
    expect(dias!({})).toEqual([7, 1]);

    const guardados = async () => (await (await llamar(m.h, "GET", "settings", { cookie: m.admin.cookie })).json()).settings.diasAvisoVencimiento;
    const lineas = async () => ((await (await llamar(m.h, "GET", "audit", { cookie: m.admin.cookie })).json()).items as Reg[]).filter((e) => e.action === "ajustes cambiados");
    const patch = (v: unknown, cookie = m.admin.cookie) => llamar(m.h, "PATCH", "settings", { cookie, body: { diasAvisoVencimiento: v } });
    expect(await guardados()).toBeUndefined();

    const res = await patch([3, 10]);
    expect(res.status).toBe(200);
    expect((await res.json()).settings.diasAvisoVencimiento).toEqual([10, 3]);
    expect(await guardados()).toEqual([10, 3]);
    expect(await lineas()).toHaveLength(1);
    expect((await lineas())[0].detail).toContain("días de aviso de vencimientos");

    expect((await patch([10, 3])).status).toBe(200);
    expect(await lineas()).toHaveLength(1);

    expect((await patch([90, 30, 7, 1])).status).toBe(200);
    expect(await guardados()).toEqual([90, 30, 7, 1]);
    expect(await lineas()).toHaveLength(2);

    for (const v of [[0], [91], [], [5, 5], [1, 2, 3, 4, 5], [2.5], "7"]) {
      const mal = await patch(v);
      expect(mal.status, JSON.stringify(v)).toBe(400);
      expect(await mal.json(), JSON.stringify(v)).toEqual({ error: "Días de aviso no válidos" });
      expect(await guardados(), JSON.stringify(v)).toEqual([90, 30, 7, 1]);
    }
    expect((await patch([3], m.editor.cookie)).status).toBe(403);
    expect(await guardados()).toEqual([90, 30, 7, 1]);
    expect(await lineas()).toHaveLength(2);
  });

  it("C21 · sin términos del rubro en lo común", async () => {
    const src = fileURLToPath(new URL("../src/", import.meta.url));
    const nombres = await fs.readdir(path.join(src, "plazos")).catch(() => [] as string[]);
    const archivos = [...nombres.map((n) => `plazos/${n}`), "tareas/vencimientos.ts"];
    expect(archivos).toContain("plazos/plazos.ts");
    for (const a of archivos) {
      const texto = await fs.readFile(path.join(src, a), "utf8").catch(() => null);
      expect(texto, `falta capabase_core/src/${a}`).not.toBeNull();
      expect(texto, a).not.toMatch(/Conservador|subsidio|personer|escritura|mutuaria/i);
    }
  });
});
