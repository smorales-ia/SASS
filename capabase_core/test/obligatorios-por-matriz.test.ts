/**
 * Tarea 95 · un obligatorio se exige solo si la matriz vigente lo usa o una regla lo necesita (C1–C7). Datos
 * inventados: `MemoryStore`, carpeta temporal y `LocalGateway` (sin IA). Sin red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import type { Job, OutputTemplate, Pack, Session, ValidationRule } from "../src/types";

/** Lo que la tarea agrega a los tipos */
type Regla = ValidationRule & { fields?: string[] };
const sinUso = (j: Job) => (j as Job & { unusedFields?: string[] }).unusedFields;

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true, maxRetries: 3 });
});

async function docx(texto: string): Promise<Buffer> {
  return Buffer.from(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(texto)] })] }] })));
}

interface Opciones {
  humanReview?: boolean;
  reglas?: Regla[];
}

function packPrueba({ humanReview, reglas }: Opciones): Pack {
  const doc: OutputTemplate = {
    id: "doc",
    name: "Documento",
    description: "",
    category: "",
    mode: "fixed",
    review: "required",
    matrixBy: { catalog: "emisores" },
    requires: [{ catalog: "emisores", label: "Emisor" }],
    fields: ["nombre", "rut"],
  };
  const libre: OutputTemplate = { ...doc, id: "libre", matrixBy: undefined, requires: [] };
  return {
    id: "obligatorios",
    name: "Pack de obligatorios",
    branding: { productName: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" } },
    documentTypes: [],
    fields: [
      { key: "nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
      { key: "rut", label: "RUT", type: "rut", required: true, humanReview },
    ],
    catalogs: [{ id: "emisores", name: "Emisores", singular: "Emisor", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }] }],
    templates: [doc, libre],
    validations: reglas,
  };
}

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`el trabajo no llegó a ${estados.join(" o ")}`);
}

async function mundo(opciones: Opciones = {}) {
  for (const k of ["info", "warn"] as const) vi.spyOn(console, k).mockImplementation(() => undefined);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "obligatorios-"));
  carpetas.push(tmp);
  const pack = packPrueba(opciones);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const { session, token } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const emisor = (await app.createCatalogItem(session, "emisores", { nombre: "Emisor Uno" })).id;

  const subir = async (texto: string) => (await app.uploadMatrix(session, "doc", await docx(texto), { emisores: emisor })).id;
  const vigente = async (texto: string) => {
    const id = await subir(texto);
    await app.setMatrixStatus(session, "doc", id, "vigente");
    return id;
  };

  /** Un trabajo leído con `nombre` = «Nombre Prueba» y `rut` vacío */
  const leido = async (plantilla = "doc") => {
    const { id } = await app.createJob(session, { templateId: plantilla, name: "Trabajo Prueba", selections: plantilla === "doc" ? { emisores: emisor } : {} });
    await app.addFiles(session, id, [{ name: "datos.txt", data: Buffer.from("Nombre: Nombre Prueba") }]);
    await app.process(session, id);
    const j = await esperar(app, session, id, ["pendiente_revision", "error_extraccion"]);
    expect(j.status, j.error).toBe("pendiente_revision");
    expect(j.fields.nombre?.value).toBe("Nombre Prueba");
    expect(j.fields.rut?.value ?? null).toBeNull();
    return j;
  };

  /** Confirma `nombre` (no toca `rut`), para que lo único en juego al aprobar sea `rut` */
  const confirmarNombre = (id: string) => app.reviewFields(session, id, { nombre: { confirmed: true } });

  const aprobar = async (id: string) => {
    const j = await app.approve(session, id);
    expect(j.status).toBe("generando");
    await esperar(app, session, id, ["generada", "error_generacion"]);
  };

  const h = createHandlers(app);
  const abrir = async (id: string) => {
    const res = await h.GET(
      new Request(`http://localhost/api/jobs/${id}`, { headers: { origin: "http://localhost", cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` } }),
      { params: Promise.resolve({ path: ["jobs", id] }) },
    );
    expect(res.status).toBe(200);
    return (await res.json()) as Job;
  };

  return { app, session, subir, vigente, leido, confirmarNombre, aprobar, abrir };
}

const requerido = (j: Job) => j.issues.filter((i) => i.field === "rut" && i.code === "requerido");
const USA_RUT: Regla = { id: "usa-rut", description: "Usa el RUT", fields: ["rut"], check: () => [] };

describe("obligatorios según la matriz vigente", { timeout: 60_000 }, () => {
  it("C1 · un obligatorio que la matriz no usa no impide aprobar", async () => {
    const m = await mundo();
    await m.vigente("{nombre}");
    const job = await m.leido();
    expect(requerido(job)).toEqual([]);
    expect(job.fields.rut!.requiresConfirmation).toBe(false);
    expect(sinUso(job)).toEqual(["rut"]);
    const revisado = await m.confirmarNombre(job.id);
    expect(requerido(revisado)).toEqual([]);
    expect(revisado.fields.rut!.requiresConfirmation).toBe(false);
    expect(sinUso(revisado)).toEqual(["rut"]);
    await m.aprobar(job.id);
  });

  it("C2 · un obligatorio que la matriz usa sigue exigido", async () => {
    const m = await mundo();
    await m.vigente("{nombre} {rut}");
    const job = await m.leido();
    await m.confirmarNombre(job.id);
    await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, code: "revision_incompleta", message: expect.stringContaining("Falta rut") });
    expect(sinUso(job)).toEqual([]);
  });

  it("C3 · lo que una regla necesita sigue obligatorio", async () => {
    const m = await mundo({ reglas: [USA_RUT] });
    await m.vigente("{nombre}");
    const job = await m.leido();
    await m.confirmarNombre(job.id);
    await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Falta rut") });
    expect(sinUso(job)).toEqual([]);
  });

  it("C4 · sin matriz la regla es la de hoy", async () => {
    const m = await mundo();
    await m.subir("{nombre}"); // queda en borrador
    for (const plantilla of ["doc", "libre"]) {
      const job = await m.leido(plantilla);
      expect(requerido(job), plantilla).toEqual([expect.objectContaining({ level: "error", message: "Falta rut" })]);
      expect(sinUso(job) ?? [], plantilla).toEqual([]);
      expect(job.fields.rut!.requiresConfirmation, plantilla).toBe(true);
    }
  });

  it("C5 · criterio profesional fuera de la matriz se confirma vacío", async () => {
    const m = await mundo({ humanReview: true });
    await m.vigente("{nombre}");
    const job = await m.leido();
    const revisado = await m.confirmarNombre(job.id);
    expect(requerido(revisado)).toEqual([]);
    expect(revisado.fields.rut!.requiresConfirmation).toBe(true);
    await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Falta confirmar: RUT") });
    const confirmado = await m.app.reviewFields(m.session, job.id, { rut: { confirmed: true } });
    expect(confirmado.fields.rut!.value).toBeNull();
    await m.aprobar(job.id);
    expect((await m.app.getJob(m.session, job.id)).fields.rut!.value).toBeNull();
  });

  it("C6 · aprobar mira la matriz vigente al aprobar", async () => {
    const m = await mundo();
    await m.vigente("{nombre}");
    const job = await m.leido();
    expect(sinUso(job)).toEqual(["rut"]);
    await m.confirmarNombre(job.id);
    await m.vigente("{nombre} {rut}");
    await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Falta rut") });
    expect((await m.app.getJob(m.session, job.id)).status).toBe("pendiente_revision");
  });

  it("C7 · abrir la revisión usa la matriz vigente de ese momento", async () => {
    const a = await mundo();
    await a.vigente("{nombre}");
    const job = await a.leido();
    expect(sinUso(job)).toEqual(["rut"]);
    expect(requerido(job)).toEqual([]);
    await a.confirmarNombre(job.id);
    await a.vigente("{nombre} {rut}");
    const abierto = await a.abrir(job.id);
    expect(sinUso(abierto)).toEqual([]);
    expect(requerido(abierto)).toEqual([expect.objectContaining({ message: "Falta rut" })]);
    expect(abierto.fields.rut!.requiresConfirmation).toBe(true);

    const b = await mundo();
    await b.vigente("{nombre} {rut}");
    const otro = await b.leido();
    expect(requerido(otro)).toHaveLength(1);
    await b.confirmarNombre(otro.id);
    await b.vigente("{nombre}");
    const despues = await b.abrir(otro.id);
    expect(sinUso(despues)).toEqual(["rut"]);
    expect(requerido(despues)).toEqual([]);
    expect(despues.fields.rut!.requiresConfirmation).toBe(false);
    await b.aprobar(otro.id);
  });
});
