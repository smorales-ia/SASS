/**
 * Tarea 65 · RF-63 · insumos completos en el núcleo (C1 a C10): rechazo al subir de lo dañado o con clave, tipo de
 * archivo corregible y páginas sin leer. Datos inventados (RO-86); base MemoryStore, archivos en una carpeta temporal y
 * `LocalGateway` o un doble: nunca red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, type LlmGateway } from "../src/server";
import { api } from "../src/client";
import { hashPassword } from "../src/auth/auth";
import type { Job, Pack, Session, StoredFile } from "../src/types";

const MOTIVO_CLAVE = "El archivo está protegido con contraseña. Quítale la clave y vuelve a subirlo.";
const MOTIVO_DANADO = "El archivo está dañado y no se puede abrir. Revisa el original y vuelve a subirlo.";
const FIRMA_CIFRADO = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const FIRMA_ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

/** Lo que este cambio agrega a `StoredFile` */
type Archivo = StoredFile & { documentTypeManual?: boolean; unreadablePages?: number[] };

let tplPath = "";

const pack: Pack = {
  id: "insumos",
  name: "Pack de insumos",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [
    { id: "ode", name: "Orden de prueba", required: true },
    { id: "hoja-resumen", name: "Hoja resumen de prueba" },
  ],
  fields: [{ key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] }],
  templates: [
    {
      id: "escritura",
      name: "Escritura de prueba",
      description: "Plantilla fija",
      category: "Escrituras",
      mode: "fixed",
      review: "required",
      fields: ["cliente.nombre"],
      get docxPath() {
        return tplPath;
      },
      fileName: () => "Escritura de prueba",
      deliveryPath: () => "entrega-prueba",
    },
  ],
};

// ───────────── documentos inventados ─────────────
const relleno = (n: number) => "dato inventado ".repeat(40).slice(0, n);

/** Un PDF con una página por texto ("" = página sin texto) */
function pdf(paginas: string[], opciones: { userPassword?: string } = {}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ autoFirstPage: false, ...opciones });
    const trozos: Buffer[] = [];
    doc.on("data", (d: Buffer) => trozos.push(d));
    doc.on("end", () => resolve(Buffer.concat(trozos)));
    doc.on("error", reject);
    for (const t of paginas) {
      doc.addPage();
      if (t) doc.text(t);
    }
    doc.end();
  });
}

const word = (texto: string) => Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(texto)] })] }] }));

async function planilla(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet("Hoja 1").addRow(["Nombre", "Persona Inventada"]);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ───────────── mundo ─────────────
type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData } = {}) {
  const [p] = ruta.split("?");
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: p!.split("/") }) });
}

const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

/** Empresa Prueba con admin, editor y lector, y un trabajo sin archivos */
async function mundo(gateway: LlmGateway = new LocalGateway()) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "insumos-"));
  carpetas.push(tmp);
  tplPath = path.join(tmp, "plantilla.docx");
  await fs.writeFile(tplPath, await word("COMPRAVENTA {cliente.nombre}"));
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  const raiz = path.join(tmp, "files");
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(raiz), gateway, secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);

  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const cuerpo = await reg.json();
  const oid = cuerpo.org.id as string;
  await store.collection<any>("users").update(cuerpo.user.id, (u) => {
    u.correoVerificado = true;
  });
  for (const rol of ["editor", "lector"]) {
    await store.collection<any>("users").insert({ id: `usr_${rol}`, orgId: oid, email: `${rol}@prueba.test`, name: `Persona ${rol}`, role: rol, correoVerificado: true, passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() } as never);
  }
  const entrar = async (email: string, password: string) => {
    const res = await llamar(h, "POST", "auth/login", { body: { email, password } });
    expect(res.status, email).toBe(200);
    return (res.headers.get("set-cookie") ?? "").split(";")[0]!;
  };
  const cookies = {
    admin: await entrar("admin@prueba.test", "secreta123"),
    editor: await entrar("editor@prueba.test", "secreta456"),
    lector: await entrar("lector@prueba.test", "secreta456"),
  };
  const { session } = await app.login("admin@prueba.test", "secreta123");
  const { session: editor } = await app.login("editor@prueba.test", "secreta456");
  const job = await app.createJob(session, { templateId: "escritura", name: "Trabajo de prueba" });
  const jobs = store.paraEmpresa(oid).collection<any>("jobs");
  const leer = async () => (await jobs.get(job.id)) as Job;

  /** Todos los archivos del almacenamiento, con ruta relativa */
  const guardados = async () =>
    (await fs.readdir(raiz, { recursive: true, withFileTypes: true }).catch(() => []))
      .filter((e) => e.isFile())
      .map((e) => path.relative(raiz, path.join(e.parentPath, e.name)).split(path.sep).join("/"));

  return { app, store, h, cookies, session, editor, oid, jobId: job.id as string, jobs, leer, guardados };
}

type Mundo = Awaited<ReturnType<typeof mundo>>;

/** Sube un archivo por `POST jobs/:id/files` con la sesión del admin */
async function subir(m: Mundo, nombre: string, contenido: Buffer) {
  const f = new FormData();
  f.append("files", new File([new Uint8Array(contenido)], nombre));
  const res = await llamar(m.h, "POST", `jobs/${m.jobId}/files`, { cookie: m.cookies.admin, form: f });
  expect(res.status, nombre).toBe(200);
  return (await res.json()) as { job: Job; rejected: Array<{ name: string; reason: string }> };
}

async function esperarLectura(m: Mundo) {
  const t0 = Date.now();
  for (;;) {
    const j = await m.app.getJob(m.session, m.jobId);
    if (["pendiente_revision", "error_extraccion"].includes(j.status)) return j;
    if (Date.now() - t0 > 20_000) throw new Error(`timeout esperando la lectura (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

async function nadaEntro(m: Mundo, nombre: string) {
  const job = await m.leer();
  expect(job.files, nombre).toHaveLength(0);
  expect(job.status, nombre).toBe("borrador");
  expect(job.audit.map((a) => a.action), nombre).not.toContain("archivos agregados");
  // ni en las fuentes del trabajo ni en la carpeta de entrega
  expect((await m.guardados()).filter((r) => r.includes("/fuentes/") || r.endsWith(nombre)), nombre).toEqual([]);
}

describe("RF-63 · rechazo al subir", () => {
  it("C1 · un PDF con clave de apertura se rechaza al subir con su motivo", async () => {
    const m = await mundo();
    const { rejected } = await subir(m, "resolucion.pdf", await pdf([relleno(200)], { userPassword: "clave-inventada" }));
    expect(rejected).toEqual([{ name: "resolucion.pdf", reason: MOTIVO_CLAVE }]);
    await nadaEntro(m, "resolucion.pdf");
  });

  it("C2 · un Word cifrado se rechaza con el motivo de la clave", async () => {
    const m = await mundo();
    const { rejected } = await subir(m, "contrato.docx", Buffer.concat([FIRMA_CIFRADO, Buffer.alloc(504)]));
    expect(rejected).toEqual([{ name: "contrato.docx", reason: MOTIVO_CLAVE }]);
    await nadaEntro(m, "contrato.docx");
  });

  it("C3 · un PDF, Word o Excel dañado se rechaza con su motivo", async () => {
    const m = await mundo();
    const casos: Array<[string, Buffer]> = [
      ["falso.pdf", Buffer.from("<html>inventado</html>")],
      ["roto.docx", Buffer.concat([FIRMA_ZIP, Buffer.from("texto inventado")])],
      ["planilla.xlsx", Buffer.from("no es una planilla")],
    ];
    for (const [nombre, data] of casos) {
      const { rejected } = await subir(m, nombre, data);
      expect(rejected, nombre).toEqual([{ name: nombre, reason: MOTIVO_DANADO }]);
      await nadaEntro(m, nombre);
    }
  });

  it("C4 · en un lote solo se rechaza lo dañado o con clave", async () => {
    const m = await mundo();
    const validos = ["ode.xlsx", "hoja.pdf", "nota.docx", "datos.txt"];
    const { job, rejected } = await m.app.addFiles(m.session, m.jobId, [
      { name: "ode.xlsx", data: await planilla() },
      { name: "hoja.pdf", data: await pdf([relleno(200)]) },
      { name: "nota.docx", data: await word("Texto inventado") },
      { name: "datos.txt", data: Buffer.from("Nombre: Persona Inventada") },
      { name: "resolucion.pdf", data: await pdf([relleno(200)], { userPassword: "clave-inventada" }) },
    ]);
    expect(rejected).toEqual([{ name: "resolucion.pdf", reason: MOTIVO_CLAVE }]);
    expect(job.files.map((f) => f.name)).toEqual(validos);
    expect(job.status).toBe("documentos_cargados");
    const guardados = await m.guardados();
    for (const nombre of validos) expect(guardados.filter((r) => r.endsWith(nombre)), nombre).toHaveLength(2); // fuentes y entrega
    expect(guardados.filter((r) => r.endsWith("resolucion.pdf"))).toEqual([]);
  });
});

/** Trabajo con `nota.txt` (y `otra.txt`, que nadie corrige) subidos por el editor */
async function conNotas(gateway?: LlmGateway) {
  const m = await mundo(gateway);
  const { job } = await m.app.addFiles(m.editor, m.jobId, [
    { name: "nota.txt", data: Buffer.from("Nombre: Persona Inventada") },
    { name: "otra.txt", data: Buffer.from("Texto inventado") },
  ]);
  const [nota, otra] = job.files;
  const corregir = (fileId: string, documentType: string, cookie = m.cookies.editor) =>
    llamar(m.h, "PATCH", `jobs/${m.jobId}/files/${fileId}`, { cookie, body: { documentType } });
  return { ...m, nota: nota!, otra: otra!, corregir };
}

describe("RF-63 · tipo corregible", () => {
  it("C5 · el editor corrige el tipo de un archivo", async () => {
    const m = await conNotas();
    const antes = structuredClone(await m.leer());
    const res = await m.corregir(m.nota.id, "hoja-resumen");
    expect(res.status).toBe(200);
    const respuesta = (await res.json()) as Job;
    expect(respuesta.id).toBe(m.jobId);
    expect(respuesta.files.find((f) => f.id === m.nota.id)).toMatchObject({ documentType: "hoja-resumen", documentTypeManual: true });

    const despues = await m.leer();
    expect(despues.files).toEqual([{ ...antes.files[0], documentType: "hoja-resumen", documentTypeManual: true }, antes.files[1]]);
    expect(despues.audit).toHaveLength(antes.audit.length + 1);
    expect(despues.audit.at(-1)).toMatchObject({ action: "tipo de archivo corregido", detail: "nota.txt: Hoja resumen de prueba", by: "editor@prueba.test" });
    expect(despues.status).toBe(antes.status);
  });

  it("C6 · tipo inexistente, lector, archivo inexistente y proceso en curso no cambian nada", async () => {
    const m = await conNotas();
    const casos: Array<{ nombre: string; fileId: string; tipo: string; cookie: string; estado?: string; status: number; error: string }> = [
      { nombre: "tipo inexistente", fileId: m.nota.id, tipo: "inexistente", cookie: m.cookies.editor, status: 400, error: "Ese tipo de documento no existe." },
      { nombre: "lector", fileId: m.nota.id, tipo: "ode", cookie: m.cookies.lector, status: 403, error: "Tu rol no permite esta acción" },
      { nombre: "archivo inexistente", fileId: "fil_inexistente", tipo: "ode", cookie: m.cookies.editor, status: 404, error: "El archivo no existe" },
      { nombre: "proceso en curso", fileId: m.nota.id, tipo: "ode", cookie: m.cookies.editor, estado: "extrayendo", status: 409, error: "Espera a que termine el proceso en curso" },
    ];
    for (const c of casos) {
      if (c.estado)
        await m.jobs.update(m.jobId, (j) => {
          j.status = c.estado;
        });
      const antes = structuredClone(await m.leer());
      const res = await m.corregir(c.fileId, c.tipo, c.cookie);
      expect(res.status, c.nombre).toBe(c.status);
      expect(await res.json(), c.nombre).toEqual({ error: c.error });
      const despues = await m.leer();
      expect(despues.files, c.nombre).toEqual(antes.files);
      expect(despues.audit, c.nombre).toEqual(antes.audit);
    }
  });

  it("C7 · la lectura y la IA no pisan un tipo corregido", async () => {
    const chat = vi.fn(async () => '{"fields":{},"classification":{"nota.txt":"ode","otra.txt":"ode"}}');
    const m = await conNotas({ provider: "doble", configured: true, chat });
    expect((await m.corregir(m.nota.id, "hoja-resumen")).status).toBe(200);
    await m.app.process(m.editor, m.jobId);
    const job = await esperarLectura(m);
    expect(job.status).toBe("pendiente_revision");
    expect(chat).toHaveBeenCalled();
    const de = (id: string) => job.files.find((f) => f.id === id) as Archivo;
    expect(de(m.otra.id).documentType).toBe("ode"); // gemelo: la clasificación de la IA sí llegó
    expect(de(m.nota.id)).toMatchObject({ documentType: "hoja-resumen", documentTypeManual: true });
  }, 30_000);
});

describe("RF-63 · páginas sin leer, lo guardado y el SDK", () => {
  it("C8 · la lectura guarda qué páginas del PDF no se pudieron leer", async () => {
    const m = await mundo();
    const { job: subido } = await m.app.addFiles(m.session, m.jobId, [
      { name: "escrito.pdf", data: await pdf([relleno(200), "", relleno(200)]) },
      { name: "completo.pdf", data: await pdf([relleno(200), relleno(200)]) },
    ]);
    expect(subido.files).toHaveLength(2);
    await m.app.process(m.session, m.jobId);
    const job = await esperarLectura(m);
    const de = (nombre: string) => job.files.find((f) => f.name === nombre) as Archivo;
    expect(de("escrito.pdf").readStatus).toBe("leido");
    expect(de("escrito.pdf").pages).toBe(3);
    expect(de("escrito.pdf").unreadablePages).toEqual([2]);
    expect(de("completo.pdf").readStatus).toBe("leido");
    expect(de("completo.pdf").unreadablePages ?? []).toEqual([]);
  }, 30_000);

  it("C9 · lo guardado antes abre sin migración", async () => {
    const m = await mundo();
    const viejo: StoredFile = { id: "fil_viejo", name: "viejo.pdf", size: 10, mime: "application/pdf", path: "orgs/x/viejo.pdf", documentType: "ode", via: "upload", readStatus: "leido", pages: 1, chars: 10, uploadedAt: "2026-12-01T00:00:00.000Z" };
    await m.jobs.update(m.jobId, (j) => {
      j.files.push(structuredClone(viejo));
      j.status = "documentos_cargados";
    });
    const res = await llamar(m.h, "GET", `jobs/${m.jobId}`, { cookie: m.cookies.admin });
    expect(res.status).toBe(200);
    expect(((await res.json()) as Job).files).toEqual([viejo]);
  });

  it("C10 · el SDK corrige el tipo con PATCH", async () => {
    const job = { id: "job_1", files: [{ id: "fil_1", documentType: "ode" }] };
    const fn = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(job), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fn);
    const sdk = api as typeof api & { setFileType(id: string, fileId: string, documentType: string): Promise<Job> };
    expect(typeof sdk.setFileType, "api.setFileType").toBe("function");

    await expect(sdk.setFileType("job_1", "fil_1", "ode")).resolves.toEqual(job);
    expect(fn).toHaveBeenCalledTimes(1);
    const [url, init] = fn.mock.calls[0]!;
    expect(url).toMatch(/\/jobs\/job_1\/files\/fil_1$/);
    expect(init?.method).toBe("PATCH");
    expect(init?.body).toBe('{"documentType":"ode"}');
  });
});
