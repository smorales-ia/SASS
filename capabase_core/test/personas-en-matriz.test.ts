/**
 * Tarea 93 · una persona que no puede faltar y la matriz no trae (C10–C16). Datos inventados: `MemoryStore`, carpeta
 * temporal y `LocalGateway` (sin IA). Sin red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Job, OutputTemplate, Pack } from "../src/types";

const ADMIN = "admin@ejemplo.cl";
const CLAVE = "secreta123";
const FALTA_INVITADO = "Mensaje de prueba: falta el invitado";
const FALTA_APOYO = "Mensaje de prueba: falta el apoyo";

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true, maxRetries: 3 });
});

async function docx(texto: string): Promise<Buffer> {
  return Buffer.from(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(texto)] })] }] })));
}

type ConPersonas = OutputTemplate & { requiredPeople?: Array<{ field: string; message: string }> };

function packPrueba(): Pack {
  const doc: ConPersonas = {
    id: "doc",
    name: "Documento",
    description: "",
    category: "",
    mode: "fixed",
    review: "required",
    matrixBy: { catalog: "emisores" },
    requires: [{ catalog: "emisores", label: "Emisor" }],
    fields: ["nombre", "invitado.tiene", "invitado.nombre", "apoyo.nombre"],
    requiredPeople: [
      { field: "invitado.nombre", message: FALTA_INVITADO },
      { field: "apoyo.nombre", message: FALTA_APOYO },
    ],
  };
  return {
    id: "personas",
    name: "Pack de personas",
    branding: { productName: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" } },
    documentTypes: [],
    fields: [
      { key: "nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
      { key: "invitado.tiene", label: "¿Hay invitado?", type: "boolean", defaultValue: "false" },
      { key: "invitado.nombre", label: "Nombre del invitado", type: "text", showIf: { key: "invitado.tiene", equals: "true" } },
      { key: "apoyo.nombre", label: "Nombre del apoyo", type: "text", aliases: ["Apoyo"] },
    ],
    catalogs: [{ id: "emisores", name: "Emisores", singular: "Emisor", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }] }],
    templates: [doc, { ...doc, id: "doc-libre", review: "optional" }],
  };
}

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "personas-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack: packPrueba(), dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s" });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;

  const llamar = async (metodo: string, ruta: string, cookie: string, body?: unknown) => {
    const form = body instanceof FormData;
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { origin: "http://localhost", cookie, ...(body !== undefined && !form ? { "Content-Type": "application/json" } : {}) },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
    const res = await h[metodo]!(req, { params: Promise.resolve({ path: ruta.split("/") }) });
    return { status: res.status, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0]!, json: (await res.json()) as any };
  };

  const alta = await llamar("POST", "auth/register", "", { orgName: "Empresa Prueba", name: "Admin Prueba", email: ADMIN, password: CLAVE });
  expect(alta.status).toBe(201);
  const cookie = alta.cookie;
  const { session } = await app.login(ADMIN, CLAVE);
  const emisor = (await app.createCatalogItem(session, "emisores", { nombre: "Emisor Uno" })).id;

  /** Sube una matriz por la ruta de RF-58 y la deja vigente */
  const matriz = async (texto: string, plantilla = "doc") => {
    const form = new FormData();
    form.append("file", new File([new Uint8Array(await docx(texto))], "matriz.docx"));
    form.append("emisores", emisor);
    const sube = await llamar("POST", `templates/${plantilla}/matrices`, cookie, form);
    expect(sube.status, JSON.stringify(sube.json)).toBe(201);
    const vigente = await llamar("PATCH", `templates/${plantilla}/matrices/${sube.json.id}`, cookie, { status: "vigente" });
    expect(vigente.status).toBe(200);
  };

  const esperar = async (id: string, estados: string[]) => {
    for (let i = 0; i < 400; i++) {
      const j = await app.getJob(session, id);
      if (estados.includes(j.status)) return j;
      await new Promise((r) => setTimeout(r, 30));
    }
    throw new Error(`el trabajo no llegó a ${estados.join(" o ")}`);
  };
  const procesar = async (ficha = "Nombre: Ana", templateId = "doc") => {
    const { id } = await app.createJob(session, { templateId, selections: { emisores: emisor } });
    await app.addFiles(session, id, [{ name: "ficha.txt", data: Buffer.from(ficha) }]);
    await app.process(session, id);
    return esperar(id, ["pendiente_revision", "generada", "error_extraccion", "error_generacion"]);
  };
  const leido = async (ficha?: string) => {
    const j = await procesar(ficha);
    expect(j.status, j.error).toBe("pendiente_revision");
    return j;
  };
  const guardar = async (jobId: string, changes: Record<string, { value?: string; confirmed?: boolean }>) => {
    const res = await llamar("PATCH", `jobs/${jobId}/fields`, cookie, { changes });
    expect(res.status, JSON.stringify(res.json)).toBe(200);
    return res.json as Job;
  };
  const confirmarTodo = async (jobId: string) => {
    const j = await app.getJob(session, jobId);
    const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pend.length) await guardar(jobId, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  };
  const aprobar = (jobId: string) => llamar("POST", `jobs/${jobId}/approve`, cookie);
  const terminado = (id: string) => esperar(id, ["generada", "error_generacion"]);
  const md = async (job: Job) => (await app.renderOutput(session, job.id, job.outputs[0]!.id, "md")).data as string;

  return { app, session, matriz, procesar, leido, guardar, confirmarTodo, aprobar, terminado, md };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

const DOS_PERSONAS = { "invitado.tiene": { value: "true" }, "invitado.nombre": { value: "Luis Ejemplo" }, "apoyo.nombre": { value: "Ana Ejemplo" } };
const COMPLETA = "{nombre} {#invitado.tiene}{invitado.nombre}{/invitado.tiene} {apoyo.nombre}";

/** El trabajo de C10: la matriz no trae al invitado y las dos personas están presentes */
async function sinInvitado(m: Mundo) {
  await m.matriz("{nombre} {apoyo.nombre}");
  const j = await m.leido();
  return m.guardar(j.id, DOS_PERSONAS);
}

const avisoInvitado = expect.objectContaining({ level: "error", field: "invitado.nombre", message: FALTA_INVITADO });
const mensajes = (j: Job) => j.issues.map((i) => i.message);

describe("personas en la matriz", { timeout: 60_000 }, () => {
  it("C10 · la revisión avisa la persona que la matriz no trae", async () => {
    const m = await mundo();
    const job = await sinInvitado(m);
    expect(job.issues).toContainEqual(avisoInvitado);
    expect(mensajes(job)).not.toContain(FALTA_APOYO);
    expect(m.app.pendingApproval(job).errors).toContain(FALTA_INVITADO);
    // guardar otra vez no duplica el aviso
    const otra = await m.guardar(job.id, { nombre: { value: "Beatriz" } });
    expect(mensajes(otra).filter((x) => x === FALTA_INVITADO)).toHaveLength(1);
  });

  it("C10 · el aviso aparece ya al terminar la lectura, sin guardar nada", async () => {
    const m = await mundo();
    await m.matriz("{nombre}");
    const job = await m.leido("Nombre: Ana\nApoyo: Ana Ejemplo");
    expect(job.issues).toContainEqual(expect.objectContaining({ level: "error", field: "apoyo.nombre", message: FALTA_APOYO }));
    expect(mensajes(job)).not.toContain(FALTA_INVITADO);
  });

  it("C11 · aprobar se rechaza y no genera", async () => {
    const m = await mundo();
    const job = await sinInvitado(m);
    await m.confirmarTodo(job.id);
    const encolar = vi.spyOn(m.app.cola, "encolar");
    const res = await m.aprobar(job.id);
    expect(res.status, JSON.stringify(res.json)).toBe(409);
    expect(res.json.code).toBe("revision_incompleta");
    expect(res.json.error).toContain(FALTA_INVITADO);
    expect(encolar).not.toHaveBeenCalled();
    const despues = await m.app.getJob(m.session, job.id);
    expect(despues.status).toBe("pendiente_revision");
    expect(despues.outputs).toEqual([]);
  });

  it("C12 · aprobar compara con la matriz vigente de ese momento", async () => {
    const m = await mundo();
    const job = await sinInvitado(m);
    await m.confirmarTodo(job.id);
    expect((await m.app.getJob(m.session, job.id)).issues).toContainEqual(avisoInvitado);

    await m.matriz(COMPLETA);
    const res = await m.aprobar(job.id);
    expect(res.status, JSON.stringify(res.json)).toBe(200);
    const fin = await m.terminado(job.id);
    expect(fin.status, fin.error).toBe("generada");
    const texto = await m.md(fin);
    expect(texto).toContain("Luis Ejemplo");
    expect(texto).toContain("Ana Ejemplo");
  });

  it("C13 · el cambio de matriz después de revisar también se detecta", async () => {
    const m = await mundo();
    await m.matriz("{nombre} {invitado.nombre} {apoyo.nombre}");
    const j = await m.leido();
    await m.guardar(j.id, { "apoyo.nombre": { value: "Ana Ejemplo" } });
    await m.confirmarTodo(j.id);
    expect(m.app.pendingApproval(await m.app.getJob(m.session, j.id))).toEqual({ unconfirmed: [], errors: [] });

    await m.matriz("{nombre} {invitado.nombre}");
    const res = await m.aprobar(j.id);
    expect(res.status, JSON.stringify(res.json)).toBe(409);
    expect(res.json.error).toContain(FALTA_APOYO);
    expect((await m.app.getJob(m.session, j.id)).outputs).toEqual([]);
  });

  it("C14 · generar sin revisión tampoco crea el documento", async () => {
    const m = await mundo();
    await m.matriz("{nombre}", "doc-libre");
    const job = await m.procesar("Nombre: Ana\nApoyo: Ana Ejemplo", "doc-libre");
    const fin = await m.terminado(job.id);
    expect(fin.status).toBe("error_generacion");
    expect(fin.error).toBe(FALTA_APOYO);
    expect(fin.outputs).toEqual([]);
  });

  it("C15 · sin la persona o con su etiqueta se genera como hoy", async () => {
    // (a) el invitado quedó guardado pero su interruptor está apagado; no hay apoyo
    const a = await mundo();
    await a.matriz("{nombre}");
    const uno = await a.leido();
    const guardado = await a.guardar(uno.id, { "invitado.nombre": { value: "Luis Ejemplo" } });
    expect(guardado.fields["invitado.tiene"]!.value).toBe("false");
    expect(guardado.fields["invitado.nombre"]!.value).toBe("Luis Ejemplo");
    expect(guardado.fields["apoyo.nombre"]?.value ?? null).toBeNull();
    await a.confirmarTodo(uno.id);
    expect((await a.aprobar(uno.id)).status).toBe(200);
    const finA = await a.terminado(uno.id);
    expect(finA.status, finA.error).toBe("generada");
    expect(mensajes(finA)).not.toContain(FALTA_INVITADO);
    expect(mensajes(finA)).not.toContain(FALTA_APOYO);

    // (b) las dos presentes y las dos etiquetas, una dentro de una sección
    const b = await mundo();
    await b.matriz(COMPLETA);
    const dos = await b.leido();
    await b.guardar(dos.id, DOS_PERSONAS);
    await b.confirmarTodo(dos.id);
    expect((await b.aprobar(dos.id)).status).toBe(200);
    const finB = await b.terminado(dos.id);
    expect(finB.status, finB.error).toBe("generada");
    expect(mensajes(finB)).not.toContain(FALTA_INVITADO);
    expect(mensajes(finB)).not.toContain(FALTA_APOYO);
  });

  it("C16 · sin matriz vigente manda RF-58", async () => {
    const m = await mundo();
    const j = await m.leido();
    await m.guardar(j.id, DOS_PERSONAS);
    await m.confirmarTodo(j.id);
    expect((await m.aprobar(j.id)).status).toBe(200);
    const fin = await m.terminado(j.id);
    expect(fin.status).toBe("error_generacion");
    expect(fin.error).toBe("No hay una matriz vigente para Emisor Uno. Súbela en Plantillas.");
    expect(mensajes(fin)).not.toContain(FALTA_INVITADO);
    expect(mensajes(fin)).not.toContain(FALTA_APOYO);
  });
});
