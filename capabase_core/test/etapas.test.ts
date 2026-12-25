/**
 * Tarea 66 · bloque 1 · RF-67 · etapas de la operación en el núcleo (C1 a C16). Pack de prueba sin términos de rubro,
 * `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA ni red). Datos inventados (RN-12).
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import * as nucleo from "../src/index";
import { hashPassword } from "../src/auth/auth";
import type { Job, Pack, Session } from "../src/types";

// ───────────── forma fijada por la spec (RF-67 §5) ─────────────
interface StageDef {
  id: string;
  label: string;
  next?: string;
  enters?: Array<{ on: string; templates?: string[]; from?: string[] }>;
}
interface Entrada {
  stage: string;
  at: string;
  by: string;
}
type JobE = Job & { stage?: string; stageHistory?: Entrada[]; assignee?: string };
interface Funciones {
  jobStageFacts(before: Job, after: Job): string[];
  applyStageFacts(job: Job, stages: StageDef[], facts: string[], by: string, at: string): boolean;
  responsibleUserId(job: Job): string;
}
const funciones = nucleo as unknown as Funciones;

const ETAPAS: StageDef[] = [
  { id: "uno", label: "Uno", next: "dos" },
  { id: "dos", label: "Dos", next: "tres", enters: [{ on: "status:pendiente_revision" }] },
  { id: "tres", label: "Tres", enters: [{ on: "status:generada", templates: ["t"] }] },
  { id: "cuatro", label: "Cuatro", enters: [{ on: "status:generada", templates: ["t2"] }] },
  { id: "cinco", label: "Cinco", enters: [{ on: "field:campo" }] },
  { id: "seis", label: "Seis", enters: [{ on: "hecho-a", from: ["siete"] }] },
  { id: "siete", label: "Siete", enters: [{ on: "hecho-b" }] },
];

function packPrueba(conEtapas: boolean): Pack {
  const plantilla = (id: string) => ({
    id,
    name: `Plantilla ${id}`,
    description: "Plantilla fija de prueba",
    category: "Pruebas",
    mode: "fixed" as const,
    review: "required" as const,
    fields: ["campo"],
    renderBlocks: () => [{ type: "paragraph" as const, runs: [{ text: `Documento de prueba ${id}` }] }],
    fileName: () => `Documento ${id}`,
  });
  return {
    id: "etapas",
    name: "Pack de etapas",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [{ key: "campo", label: "Campo de prueba", type: "text", aliases: ["Campo de prueba"] }],
    catalogs: [],
    templates: [plantilla("t"), plantilla("t2")],
    compare: [],
    ...(conEtapas ? { stages: ETAPAS } : {}),
  } as Pack;
}

// ───────────── utilidades ─────────────
type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const [p, query] = ruta.split("?");
  const req = new Request(`http://localhost/api/${p}${query ? `?${query}` : ""}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: p.split("/") }) });
}

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function esperar(app: Capabase, s: Session, id: string, listo: (j: JobE) => boolean) {
  const t0 = Date.now();
  for (;;) {
    const j = (await app.getJob(s, id)) as JobE;
    if (listo(j)) return j;
    if (Date.now() - t0 > 10_000) throw new Error(`timeout (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 30));
  }
}

async function armar(conEtapas = true) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "etapas-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const app = new Capabase({ pack: packPrueba(conEtapas), dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "secreto-de-prueba" });
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cuerpo = (await res.json()) as { org: { id: string }; user: { id: string } };
    return { oid: cuerpo.org.id, userId: cuerpo.user.id, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const admin = await registrar("Empresa Prueba", "admin@example.com");
  const otra = await registrar("Otra Empresa", "otra@example.com");
  const alta = async (id: string, email: string, name: string, role: string) => {
    await store.collection<{ id: string }>("users").insert({ id, orgId: admin.oid, email, name, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return { userId: id, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const editor = await alta("usr_editor", "editor@example.com", "Editor Prueba", "editor");
  const lector = await alta("usr_lector", "lector@example.com", "Lector Prueba", "lector");
  const { session: sEditor } = await app.login("editor@example.com", "secreta123");

  const crear = async (templateId = "t") => {
    const res = await llamar(h, "POST", "jobs", { cookie: editor.cookie, body: { templateId, name: "Trabajo Prueba" } });
    expect(res.status).toBe(201);
    return (await res.json()) as JobE;
  };
  const leer = async (id: string) => (await app.getJob(sEditor, id)) as JobE;
  const procesar = async (id: string) => {
    await app.addFiles(sEditor, id, [{ name: "ficha.txt", data: Buffer.from("Texto inventado sin datos") }]);
    await app.process(sEditor, id);
    return esperar(app, sEditor, id, (j) => ["pendiente_revision", "error_extraccion"].includes(j.status));
  };
  const confirmar = async (id: string) => {
    const j = await leer(id);
    const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pend.length) await app.reviewFields(sEditor, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  };
  const generar = async (id: string) => {
    await confirmar(id);
    const antes = (await leer(id)).outputs.length;
    await app.approve(sEditor, id);
    return esperar(app, sEditor, id, (j) => j.status === "error_generacion" || (j.status === "generada" && j.outputs.length > antes));
  };
  /** Trabajo de `t` leído y generado: en `tres` cuando hay etapas */
  const generado = async (templateId = "t") => {
    const j = await crear(templateId);
    await procesar(j.id);
    const g = await generar(j.id);
    expect(g.status).toBe("generada");
    return g;
  };
  const patch = (cookie: string, id: string, body: unknown) => llamar(h, "PATCH", `jobs/${id}`, { cookie, body });
  const coleccion = () => store.paraEmpresa(admin.oid).collection<JobE>("jobs");
  return { app, store, h, admin, otra, editor, lector, sEditor, crear, leer, procesar, confirmar, generar, generado, patch, coleccion };
}

const deEtapa = (j: JobE) => j.audit.filter((a) => a.action === "etapa").map(({ by, action, detail }) => ({ by, action, detail }));
const historia = (j: JobE) => (j.stageHistory ?? []).map(({ stage, by }) => ({ stage, by }));

describe("RF-67 · etapas de la operación", () => {
  it("C1 · GET pack entrega las etapas", async () => {
    const con = await armar();
    const pack = (await (await llamar(con.h, "GET", "pack")).json()) as { stages?: StageDef[] };
    expect(pack.stages?.map((s) => s.id)).toEqual(["uno", "dos", "tres", "cuatro", "cinco", "seis", "siete"]);
    expect(pack.stages).toEqual(ETAPAS);
    const sin = await armar(false);
    const otro = (await (await llamar(sin.h, "GET", "pack")).json()) as { stages?: StageDef[] };
    expect(otro.stages).toEqual([]);
  });

  it("C2 · nace en la primera etapa con su creador de responsable", async () => {
    const m = await armar();
    const creado = await m.crear();
    const j = await m.leer(creado.id);
    expect(j.stage).toBe("uno");
    expect(j.stageHistory).toEqual([{ stage: "uno", at: j.createdAt, by: "editor@example.com" }]);
    expect(j.assignee).toBe("usr_editor");
  });

  it("C3 · un hecho registrado avanza la etapa", async () => {
    const m = await armar();
    const { id } = await m.crear();
    const j = await m.procesar(id);
    expect(j.status).toBe("pendiente_revision");
    expect(j.stage).toBe("dos");
    expect(historia(j)).toEqual([{ stage: "uno", by: "editor@example.com" }, { stage: "dos", by: "sistema" }]);
    expect(deEtapa(j)).toEqual([{ by: "sistema", action: "etapa", detail: "Uno → Dos" }]);
  });

  it("C4 · el hecho respeta la plantilla", async () => {
    const m = await armar();
    const j = await m.generado("t");
    expect(j.stage).toBe("tres");
    expect(historia(j).at(-1)).toEqual({ stage: "tres", by: "sistema" });
    expect(deEtapa(j).at(-1)).toEqual({ by: "sistema", action: "etapa", detail: "Dos → Tres" });
    const otro = await m.generado("t2");
    expect(otro.stage).toBe("cuatro");
  });

  it("C5 · un hecho sin from nunca hace retroceder la etapa", async () => {
    const m = await armar();
    const { id } = await m.generado();
    expect((await m.patch(m.editor.cookie, id, { stage: "cinco" })).status).toBe(200);
    const antes = await m.leer(id);
    expect(antes.stage).toBe("cinco");
    await m.app.regenerate(m.sEditor, id);
    const j = await esperar(m.app, m.sEditor, id, (x) => x.status === "generada" && x.outputs.length > antes.outputs.length);
    expect(j.stage).toBe("cinco");
    expect(j.stageHistory).toEqual(antes.stageHistory);
    expect(deEtapa(j)).toEqual(deEtapa(antes));
  });

  it("C6 · guardar un campo es un hecho registrado", async () => {
    const m = await armar();
    const antes = await m.generado();
    expect(antes.stage).toBe("tres");
    const guardar = (value: string) => llamar(m.h, "PATCH", `jobs/${antes.id}/fields`, { cookie: m.editor.cookie, body: { changes: { campo: { value } } } });
    expect((await guardar("Valor Prueba")).status).toBe(200);
    const j = await m.leer(antes.id);
    expect(j.stage).toBe("cinco");
    expect(j.stageHistory).toHaveLength(antes.stageHistory!.length + 1);
    expect(historia(j).at(-1)).toEqual({ stage: "cinco", by: "sistema" });
    expect(deEtapa(j)).toEqual([...deEtapa(antes), { by: "sistema", action: "etapa", detail: "Tres → Cinco" }]);
    for (const value of ["Valor Prueba", ""]) {
      expect((await guardar(value)).status).toBe(200);
      const despues = await m.leer(antes.id);
      expect(despues.stageHistory).toEqual(j.stageHistory);
      expect(deEtapa(despues)).toEqual(deEtapa(j));
    }
  });

  it("C7 · regla de avance por hechos explícitos", () => {
    const at = "2026-01-01T00:00:00.000Z";
    const trabajo = (extra: Partial<JobE>) => ({ templateId: "t", status: "borrador", fields: {}, audit: [], stageHistory: [], ...extra }) as unknown as JobE;
    const aplicar = (j: JobE, hechos: string[], etapas = ETAPAS) => funciones.applyStageFacts(j, etapas, hechos, "sistema", at);

    const a = trabajo({ stage: "tres" });
    expect(aplicar(a, ["hecho-a"])).toBe(true);
    expect(a.stage).toBe("seis");
    expect(a.stageHistory).toEqual([{ stage: "seis", at, by: "sistema" }]);
    expect(a.audit).toEqual([{ at, by: "sistema", action: "etapa", detail: "Tres → Seis" }]);

    const b = trabajo({ stage: "siete" });
    expect(aplicar(b, ["hecho-a"])).toBe(true);
    expect(b.stage).toBe("seis");

    const c = trabajo({ stage: "siete" });
    expect(aplicar(c, ["field:campo"])).toBe(false);
    expect(c.stage).toBe("siete");
    expect(c.stageHistory).toEqual([]);
    expect(c.audit).toEqual([]);

    const d = trabajo({ stage: "uno" });
    expect(aplicar(d, ["hecho-b", "hecho-a"])).toBe(true);
    expect(d.stage).toBe("seis");
    expect(d.stageHistory?.map((e) => e.stage)).toEqual(["siete", "seis"]);

    const e = trabajo({ stage: "uno" });
    expect(aplicar(e, ["inexistente:x"])).toBe(false);
    expect(aplicar(e, ["hecho-b"], [])).toBe(false);
    expect(e.stage).toBe("uno");
    expect(e.stageHistory).toEqual([]);
    expect(e.audit).toEqual([]);

    const f = trabajo({ status: "pendiente_revision", stageHistory: undefined });
    expect(aplicar(f, ["hecho-b"])).toBe(true);
    expect(f.stage).toBe("siete");
    expect(f.stageHistory?.at(-1)).toEqual({ stage: "siete", at, by: "sistema" });
    expect(f.audit.at(-1)?.detail).toBe("Dos → Siete");
  });

  it("C8 · hechos detectados al guardar", () => {
    const trabajo = (status: string, valor: string | null, cierre: string) =>
      ({ status, fields: { campo: { value: valor } }, closing: { status: cierre } }) as unknown as Job;
    const before = trabajo("generada", null, "borrador");
    expect(funciones.jobStageFacts(before, trabajo("pendiente_revision", "Valor Prueba", "generada"))).toEqual(["status:pendiente_revision", "field:campo", "closing:generada"]);
    expect(funciones.jobStageFacts(before, trabajo("generada", null, "borrador"))).toEqual([]);
    const conValor = trabajo("generada", "Valor Prueba", "borrador");
    expect(funciones.jobStageFacts(conValor, trabajo("generada", null, "borrador"))).not.toContain("field:campo");
    expect(funciones.jobStageFacts(conValor, trabajo("generada", "Otro Valor", "borrador"))).toContain("field:campo");
  });

  it("C9 · una persona cambia la etapa", async () => {
    const m = await armar();
    const antes = await m.generado();
    expect(antes.stage).toBe("tres");
    const res = await m.patch(m.editor.cookie, antes.id, { stage: "uno" });
    expect(res.status).toBe(200);
    expect(((await res.json()) as JobE).stage).toBe("uno");
    const j = await m.leer(antes.id);
    expect(j.stageHistory).toHaveLength(antes.stageHistory!.length + 1);
    expect(historia(j).at(-1)).toEqual({ stage: "uno", by: "editor@example.com" });
    expect(deEtapa(j)).toEqual([...deEtapa(antes), { by: "editor@example.com", action: "etapa", detail: "Tres → Uno" }]);
    expect((await m.patch(m.editor.cookie, antes.id, { stage: "uno" })).status).toBe(200);
    const otra = await m.leer(antes.id);
    expect(otra.stageHistory).toEqual(j.stageHistory);
    expect(deEtapa(otra)).toEqual(deEtapa(j));
  });

  it("C10 · el lector no cambia la etapa", async () => {
    const m = await armar();
    const { id } = await m.crear();
    const antes = await m.leer(id);
    const res = await m.patch(m.lector.cookie, id, { stage: "dos" });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: "Tu rol no permite esta acción" });
    const j = await m.leer(id);
    expect(j.stage).toBe("uno");
    expect(j.stageHistory).toEqual(antes.stageHistory);
    expect(j.audit).toEqual(antes.audit);
    expect(j.updatedAt).toBe(antes.updatedAt);
  });

  it("C11 · etapa que no existe", async () => {
    for (const [conEtapas, stage] of [[true, "inexistente"], [false, "uno"]] as const) {
      const m = await armar(conEtapas);
      const { id } = await m.crear();
      const antes = await m.leer(id);
      const res = await m.patch(m.editor.cookie, id, { stage });
      expect(res.status, stage).toBe(400);
      expect(await res.json()).toMatchObject({ error: "Etapa: la opción elegida no existe" });
      expect(await m.leer(id)).toEqual(antes);
    }
  });

  it("C12 · responsable de la misma empresa", async () => {
    const m = await armar();
    const { id } = await m.crear();
    const res = await m.patch(m.admin.cookie, id, { assignee: "usr_lector" });
    expect(res.status).toBe(200);
    expect(((await res.json()) as JobE).assignee).toBe("usr_lector");
    const j = await m.leer(id);
    expect(j.assignee).toBe("usr_lector");
    expect(j.audit.filter((a) => a.action === "responsable").map(({ by, detail }) => ({ by, detail }))).toEqual([{ by: "admin@example.com", detail: "Lector Prueba" }]);
    for (const ajeno of [m.otra.userId, "usr_inventado"]) {
      const mal = await m.patch(m.admin.cookie, id, { assignee: ajeno });
      expect(mal.status, ajeno).toBe(400);
      expect(await mal.json()).toMatchObject({ error: "Responsable: la opción elegida no existe" });
      expect((await m.leer(id)).assignee).toBe("usr_lector");
    }
  });

  it("C13 · responsable para avisos", async () => {
    const m = await armar();
    const { id } = await m.crear();
    expect((await m.patch(m.admin.cookie, id, { assignee: "usr_lector" })).status).toBe(200);
    const asignado = await m.leer(id);
    const sinAsignar = { ...asignado, id: "job_sin_responsable" } as JobE;
    delete sinAsignar.assignee;
    await m.coleccion().insert(sinAsignar);
    expect(funciones.responsibleUserId(asignado)).toBe("usr_lector");
    expect(funciones.responsibleUserId(await m.leer("job_sin_responsable"))).toBe("usr_editor");
  });

  it("C14 · lo creado antes calcula su etapa y sigue abriendo", async () => {
    const m = await armar();
    const antiguo = (id: string, templateId: string, status: string) =>
      ({
        id, orgId: m.admin.oid, createdBy: "usr_editor", name: `Antiguo ${id}`, templateId, status,
        params: { level: "estandar", length: "estandar", language: "español" }, selections: {}, files: [], fields: {}, issues: [],
        outputs: [], comparisons: [], steps: [], progress: 0, audit: [], createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
      }) as unknown as JobE;
    await m.coleccion().insert(antiguo("job_viejo_uno", "t2", "generada"));
    await m.coleccion().insert(antiguo("job_viejo_dos", "t", "borrador"));
    for (const id of ["job_viejo_uno", "job_viejo_dos"]) expect((await llamar(m.h, "GET", `jobs/${id}`, { cookie: m.editor.cookie })).status).toBe(200);
    const res = await llamar(m.h, "GET", "jobs", { cookie: m.editor.cookie });
    expect(res.status).toBe(200);
    const items = ((await res.json()) as { items: Array<{ id: string; stage?: string }> }).items;
    expect(items.find((x) => x.id === "job_viejo_uno")?.stage).toBe("cuatro");
    expect(items.find((x) => x.id === "job_viejo_dos")?.stage).toBe("uno");
    for (const id of ["job_viejo_uno", "job_viejo_dos"]) expect((await m.coleccion().get(id))?.stage).toBeUndefined();
  });

  it("C15 · filtro y conteo por etapa", async () => {
    const m = await armar();
    const crearEn = async (stage: string) => {
      const { id } = await m.crear();
      expect((await m.patch(m.editor.cookie, id, { stage })).status).toBe(200);
      return id;
    };
    await crearEn("uno");
    const dos = await crearEn("dos");
    const tres = await crearEn("tres");
    const archivado = await crearEn("dos");
    expect((await m.patch(m.editor.cookie, archivado, { archived: true })).status).toBe(200);
    const lista = async (q: string) => (await (await llamar(m.h, "GET", `jobs?${q}`, { cookie: m.editor.cookie })).json()) as { total: number; items: Array<{ id: string; stage?: string }> };
    const activos = await lista("stage=dos,tres");
    expect(activos.total).toBe(2);
    expect(activos.items.map((x) => [x.id, x.stage]).sort()).toEqual([[dos, "dos"], [tres, "tres"]].sort());
    const stats = (await (await llamar(m.h, "GET", "stats", { cookie: m.editor.cookie })).json()) as { byStage?: Record<string, number> };
    expect(stats.byStage).toEqual({ uno: 1, dos: 1, tres: 1, cuatro: 0, cinco: 0, seis: 0, siete: 0 });
    expect((await lista("stage=dos&archived=1")).items.map((x) => x.id)).toEqual([archivado]);
  });

  it("C16 · sin etapas en el pack nada cambia", async () => {
    const m = await armar(false);
    const j = await m.generado();
    expect(j.stage).toBeUndefined();
    expect(j.stageHistory).toBeUndefined();
    expect(deEtapa(j)).toEqual([]);
    const lista = (await (await llamar(m.h, "GET", "jobs", { cookie: m.editor.cookie })).json()) as { items: Array<{ id: string; stage?: string }> };
    expect(lista.items.map((x) => x.id)).toEqual([j.id]);
    expect(lista.items[0]).not.toHaveProperty("stage");
    const stats = await (await llamar(m.h, "GET", "stats", { cookie: m.editor.cookie })).json();
    expect(stats).not.toHaveProperty("byStage");
    expect(j.assignee).toBe("usr_editor");
  });
});
