/**
 * Tarea 64 · RF-45 · archivos servidos sin riesgo: el tipo sale del nombre y los bytes, y toda respuesta con archivo
 * lleva `nosniff` y una CSP que no ejecuta código. Datos inventados (RO-86); el correo es un doble, la base un
 * MemoryStore, el almacenamiento una carpeta temporal y el orquestador `LocalGateway` (o un doble que solo anota lo
 * que recibe): nunca red ni base real.
 * C11 vive en `historial-cobros.test.ts`; C12 y C13 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import PDFDocument from "pdfkit";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, type ChatMessage, type LlmGateway } from "../src/server";
import type { Pack, Session } from "../src/types";

const CSP = "script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const SCRIPT = "<script>alert(1)</script>";
const HTML = `<html>${SCRIPT}</html>`;
const FIRMA_PDF = Buffer.from("%PDF-1.7\n% documento inventado\n");
const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const FIRMA_JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const FIRMA_WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([1, 2, 3, 4]), Buffer.from("WEBP")]);
const FIRMA_ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

let tplPath = "";

const pack: Pack = {
  id: "archivos",
  name: "Pack de archivos",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [{ key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] }],
  templates: [
    {
      id: "escritura",
      name: "Escritura de prueba",
      description: "Plantilla fija",
      category: "Escrituras",
      mode: "fixed",
      review: "none",
      fields: ["cliente.nombre"],
      get docxPath() {
        return tplPath;
      },
      fileName: () => "Escritura de prueba",
    },
  ],
};

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData } = {}) {
  const [p] = ruta.split("?");
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: p.split("/") }) });
}

/** Un PDF válido: al subir se rechaza el dañado (RF-63) */
function pdfValido(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const trozos: Buffer[] = [];
    doc.on("data", (d: Buffer) => trozos.push(d));
    doc.on("end", () => resolve(Buffer.concat(trozos)));
    doc.on("error", reject);
    doc.text("Documento inventado");
    doc.end();
  });
}

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

/** Empresa Prueba con su admin y un trabajo sin archivos */
async function mundo(gateway: LlmGateway = new LocalGateway()) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "archivos-servidos-"));
  carpetas.push(tmp);
  tplPath = path.join(tmp, "plantilla.docx");
  const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun("COMPRAVENTA {cliente.nombre}")] })] }] });
  await fs.writeFile(tplPath, await Packer.toBuffer(doc));
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(tmp, "files"));
  const app = new Capabase({ pack, dataDir: tmp, store, storage, gateway, secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);

  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const cuerpo = await reg.json();
  const oid = cuerpo.org.id as string;
  const cookie = (reg.headers.get("set-cookie") ?? "").split(";")[0];
  await store.collection<any>("users").update(cuerpo.user.id, (u) => {
    u.correoVerificado = true;
  });
  const { session } = await app.login("admin@prueba.test", "secreta123");
  const job = await app.createJob(session, { templateId: "escritura", name: "Trabajo de prueba" });
  return { app, store, storage, h, cookie, session, oid, jobId: job.id as string };
}

type Mundo = Awaited<ReturnType<typeof mundo>>;

/** Sube un archivo por `POST jobs/:id/files`, con el tipo que declara quien sube */
async function subir(m: Mundo, nombre: string, contenido: string | Buffer, declarado: string) {
  const f = new FormData();
  f.append("files", new File([new Uint8Array(Buffer.from(contenido))], nombre, { type: declarado }));
  const res = await llamar(m.h, "POST", `jobs/${m.jobId}/files`, { cookie: m.cookie, form: f });
  expect(res.status).toBe(200);
  const { job } = await res.json();
  const archivo = job.files.find((x: { name: string }) => x.name === nombre);
  expect(archivo, `archivo ${nombre} en el trabajo`).toBeDefined();
  return archivo as { id: string; mime: string };
}

/** Deja un archivo como lo ya guardado antes de RF-63: directo en el almacén y en el trabajo, sin pasar por la subida */
async function sembrar(m: Mundo, nombre: string, contenido: string | Buffer, mime: string) {
  const id = "fil_guardado";
  const rel = `orgs/${m.oid}/trabajos/${m.jobId}/fuentes/${id}-${nombre}`;
  const data = Buffer.from(contenido);
  await m.storage.put(rel, data);
  await m.store
    .paraEmpresa(m.oid)
    .collection<any>("jobs")
    .update(m.jobId, (j) => {
      j.files.push({ id, name: nombre, size: data.length, mime, path: rel, via: "upload", readStatus: "pendiente", uploadedAt: new Date().toISOString() });
      j.status = "documentos_cargados";
    });
  return { id };
}

const ver = (m: Mundo, fileId: string, query = "") => llamar(m.h, "GET", `jobs/${m.jobId}/files/${fileId}${query}`, { cookie: m.cookie });

function esperaProtegida(res: Response, etiqueta = "") {
  expect(res.headers.get("x-content-type-options"), `${etiqueta} nosniff`).toBe("nosniff");
  expect(res.headers.get("content-security-policy"), `${etiqueta} CSP`).toBe(CSP);
}
const disposicion = (res: Response) => res.headers.get("content-disposition") ?? "";

async function esperarSalida(app: Capabase, s: Session, id: string) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (["generada", "error_extraccion", "error_generacion"].includes(j.status)) return j;
    if (Date.now() - t0 > 20_000) throw new Error(`timeout esperando la salida (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

describe("RF-45 · archivos servidos sin riesgo", () => {
  it("C1 · el tipo sale del nombre y los bytes", async () => {
    const { detectFileType } = await import("../src/util/file-type");
    const binario = { mime: "application/octet-stream", inline: false };
    const tabla: Array<[string, Buffer, { mime: string; inline: boolean }]> = [
      ["informe.pdf", FIRMA_PDF, { mime: "application/pdf", inline: true }],
      ["foto.png", FIRMA_PNG, { mime: "image/png", inline: true }],
      ["foto.jpg", FIRMA_JPG, { mime: "image/jpeg", inline: true }],
      ["foto.JPEG", FIRMA_JPG, { mime: "image/jpeg", inline: true }],
      ["foto.webp", FIRMA_WEBP, { mime: "image/webp", inline: true }],
      ["nota.txt", Buffer.from(SCRIPT), { mime: "text/plain; charset=utf-8", inline: true }],
      ["falso.pdf", Buffer.from(HTML), binario],
      ["foto.png", FIRMA_JPG, binario],
      ["contrato.docx", FIRMA_ZIP, { mime: DOCX_MIME, inline: false }],
      ["datos.csv", Buffer.from("a;b"), { mime: "text/csv", inline: false }],
      ["pagina.html", Buffer.from("<html></html>"), binario],
      ["sin-extension", Buffer.from("abc"), binario],
    ];
    expect(tabla).toHaveLength(12);
    for (const [nombre, data, esperado] of tabla) expect(detectFileType(nombre, data), nombre).toEqual(esperado);
  });

  it("C2 · un .txt subido como text/html sale como texto plano", async () => {
    const m = await mundo();
    const { id } = await subir(m, "nota.txt", SCRIPT, "text/html");
    const res = await ver(m, id);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(disposicion(res)).toMatch(/^inline;/);
    esperaProtegida(res);
    expect(Buffer.from(await res.arrayBuffer()).equals(Buffer.from(SCRIPT))).toBe(true);
  });

  it("C3 · el registro guarda el tipo decidido, no el declarado", async () => {
    const m = await mundo();
    const archivo = await subir(m, "nota.txt", SCRIPT, "text/html");
    expect(archivo.mime).toBe("text/plain; charset=utf-8");
  });

  it("C4 · lo ya guardado también se sirve por extensión y contenido", async () => {
    const m = await mundo();
    const { id } = await subir(m, "nota.txt", "<b>hola</b>", "text/plain");
    const jobs = m.store.paraEmpresa(m.oid).collection<any>("jobs");
    await jobs.update(m.jobId, (j) => {
      j.files[0].mime = "text/html";
    });
    expect((await jobs.get(m.jobId))!.files[0].mime).toBe("text/html"); // el registro quedó como los anteriores al cambio
    const res = await ver(m, id);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("C5 · un PDF real se ve en línea y se descarga con download=1", async () => {
    const m = await mundo();
    const { id } = await subir(m, "informe.pdf", await pdfValido(), "application/pdf");
    for (const [query, forma] of [["", /^inline;/], ["?download=1", /^attachment;/]] as const) {
      const res = await ver(m, id, query);
      expect(res.status, query).toBe(200);
      expect(res.headers.get("content-type"), query).toBe("application/pdf");
      expect(disposicion(res), query).toMatch(forma);
      esperaProtegida(res, query);
    }
  });

  it("C6 · un PDF cuyo contenido no es PDF se descarga", async () => {
    const m = await mundo();
    const { id } = await sembrar(m, "falso.pdf", HTML, "application/pdf");
    const res = await ver(m, id);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/octet-stream");
    expect(disposicion(res)).toMatch(/^attachment;/);
  });

  it("C7 · lo que no es de los cinco tipos se descarga aunque no pida download", async () => {
    const m = await mundo();
    const { id } = await sembrar(m, "contrato.docx", FIRMA_ZIP, DOCX_MIME);
    const res = await ver(m, id);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(DOCX_MIME);
    expect(disposicion(res)).toMatch(/^attachment;/);
  });

  it("C8 · las salidas: solo el PDF en línea, todas con nosniff y CSP", async () => {
    const m = await mundo();
    await m.app.addFiles(m.session, m.jobId, [{ name: "ficha.txt", data: Buffer.from("Nombre: Persona Inventada") }]);
    await m.app.process(m.session, m.jobId);
    const job = await esperarSalida(m.app, m.session, m.jobId);
    expect(job.status).toBe("generada");
    for (const [formato, forma] of [["pdf", /^inline;/], ["md", /^attachment;/], ["html", /^attachment;/]] as const) {
      const res = await llamar(m.h, "GET", `jobs/${m.jobId}/outputs/${job.outputs[0].id}?format=${formato}`, { cookie: m.cookie });
      expect(res.status, formato).toBe(200);
      expect(disposicion(res), formato).toMatch(forma);
      esperaProtegida(res, formato);
    }
  }, 30_000);

  it("C9 · exportación y plantilla llevan nosniff y CSP", async () => {
    const m = await mundo();
    for (const ruta of ["org/export", "templates/escritura/docx"]) {
      const res = await llamar(m.h, "GET", ruta, { cookie: m.cookie });
      expect(res.status, ruta).toBe(200);
      expect(disposicion(res), ruta).toMatch(/^attachment;/);
      esperaProtegida(res, ruta);
    }
  });

  it("C10 · archivo inexistente responde 404 sin cambiar el mensaje", async () => {
    const m = await mundo();
    const res = await ver(m, "fil_inexistente");
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe("El archivo no existe");
    expect(res.headers.get("content-disposition")).toBeNull();
  });

  it("C13 · una imagen cuyos bytes no calzan con su extensión no va a la lectura con IA", async () => {
    const recibidos: ChatMessage[][] = [];
    const doble: LlmGateway = {
      provider: "doble",
      configured: true,
      chat: async (mensajes) => {
        recibidos.push(mensajes);
        return '{"fields":{}}';
      },
    };
    const m = await mundo(doble);
    await m.app.addFiles(m.session, m.jobId, [
      { name: "falsa.jpg", data: FIRMA_PNG },
      { name: "real.jpg", data: FIRMA_JPG },
    ]);
    await m.app.process(m.session, m.jobId);
    const job = await esperarSalida(m.app, m.session, m.jobId);
    expect(job.status).toBe("generada");

    expect(recibidos).toHaveLength(1);
    const usuario = recibidos[0].filter((x) => x.role === "user");
    expect(usuario).toHaveLength(1);
    const partes = usuario[0].content;
    if (typeof partes === "string") throw new Error("el mensaje de usuario no trae partes");
    const imagenes = partes.flatMap((p) => (p.type === "image_url" ? [p.image_url.url] : []));
    expect(imagenes).toHaveLength(1);
    expect(imagenes[0].startsWith("data:image/jpeg;base64,"), imagenes[0]).toBe(true);
    expect(imagenes[0]).toBe(`data:image/jpeg;base64,${FIRMA_JPG.toString("base64")}`);

    const falsa = job.files.find((f) => f.name === "falsa.jpg");
    expect(falsa?.readStatus).toBe("ilegible");
    expect(falsa?.readError).toBe("No pudimos leer este archivo. Puede estar dañado o protegido con contraseña.");
    expect(job.files.find((f) => f.name === "real.jpg")?.readStatus).toBe("leido");
  }, 30_000);
});
