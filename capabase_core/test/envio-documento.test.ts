/**
 * Tarea 67 · bloque 5 · RF-81 · envío del documento generado a un destinatario del mantenedor (C1 a C14 y C22). Pack de
 * prueba sin términos del rubro, `MemoryStore`, `LocalStorage` temporal, `LocalGateway` y un correo doble inyectado:
 * nunca un envío real. Datos inventados (RN-12).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { existsSync, promises as fs } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { htmlCorreo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { blocksToText } from "../src/render/blocks";
import { docxToBlocks } from "../src/render/docx";
import type { Job, Pack, Session } from "../src/types";
import { correoCon, correosCon } from "./ayudantes/correos";

const TEXTO = "Estimados:\n\nTexto editado de prueba.\n";
const TEXTO_FIJO = "Texto fijo de prueba.";
const SIN_ENVIO = { error: "Este documento no se envía desde la app" };
const SIN_APROBAR = { error: "Aprueba los datos y genera el documento antes de enviarlo." };
const SIN_CORREO = { error: "No se puede enviar desde la app porque el correo no está configurado. Descarga el documento y envíalo desde tu correo." };
const SIN_TEXTO = { error: "Escribe el texto del correo." };
const SIN_DESTINO = { error: "Elige un destinatario de la lista." };

type Envio = { por: string; en: string; para: string; cc: string; asunto: string; texto: string; destinoId: string; destinoNombre: string; salidaId: string; adjunto: string };
type JobE = Job & { envios?: Envio[] };
type Mensaje = { para: string; cc?: string; responderA?: string; nombreRemitente?: string; asunto: string; texto: string; html: string; cabeceras?: Record<string, string>; adjuntos?: Array<{ nombre: string; contenido: Buffer }> };

let tplPath = "";

function packPrueba(): Pack {
  const plantilla = (id: string) => ({
    id,
    name: `Plantilla ${id}`,
    description: "Plantilla de prueba",
    category: "Pruebas",
    mode: "fixed" as const,
    review: "none" as const,
    fields: ["cliente.nombre"],
    get docxPath() {
      return tplPath;
    },
    fileName: () => "Documento de prueba",
  });
  const conEnvio = plantilla("doc");
  Object.assign(conEnvio, { send: { catalog: "contactos", emailField: "correo", text: TEXTO_FIJO } });
  return {
    id: "envio",
    name: "Pack de envío",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [{ key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] }],
    catalogs: [
      {
        id: "contactos",
        name: "Contactos",
        singular: "Contacto",
        titleField: "nombre",
        fields: [
          { key: "nombre", label: "Nombre", type: "text", required: true },
          { key: "correo", label: "Correo", type: "email" },
        ],
      },
    ],
    templates: [conEnvio, plantilla("sin-envio")],
  };
}

async function docxCon(texto: string): Promise<Buffer> {
  const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(`${texto} {cliente.nombre}`)] })] }] });
  return Packer.toBuffer(doc);
}

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie, origin: "http://localhost" } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function cuerpoDe(res: Response, estado = 200) {
  const texto = await res.text();
  expect(res.status, texto).toBe(estado);
  return JSON.parse(texto) as Record<string, any>;
}

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function esperar(app: Capabase, s: Session, id: string, estado: string) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (j.status === estado) return j;
    if (j.status.startsWith("error")) break;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`el trabajo ${id} no llegó a ${estado}`);
}

async function armar(o: { proveedor?: "brevo" | "consola"; plantilla?: string; sinCorreos?: boolean } = {}) {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "envio-"));
  carpetas.push(tmp);
  tplPath = path.join(tmp, "plantilla.docx");
  await fs.writeFile(tplPath, await docxCon("DOCUMENTO"));
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const store = new MemoryStore();
  const app = new Capabase({
    pack: packPrueba(),
    dataDir: tmp,
    store,
    storage: new LocalStorage(path.join(tmp, "files")),
    gateway: new LocalGateway(),
    secret: "secreto-de-prueba",
    correo: { proveedor: o.proveedor ?? "brevo", enviar },
  });
  await app.whenReady();
  const h = createHandlers(app);
  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Estudio Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const admin = (reg.headers.get("set-cookie") ?? "").split(";")[0];
  const oid = ((await reg.json()) as { org: { id: string } }).org.id;
  const alta = async (id: string, email: string, role: string) => {
    await store.collection<{ id: string }>("users").insert({ id, orgId: oid, email, name: id, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  };
  const editora = await alta("usr_editora", "editora@prueba.test", "editor");
  const lector = await alta("usr_lector", "lector@prueba.test", "lector");
  const { session } = await app.login("editora@prueba.test", "secreta123");

  const contacto = (nombre: string, correo?: string) => app.createCatalogItem(session, "contactos", { nombre, ...(correo ? { correo } : {}) });
  const uno = o.sinCorreos ? undefined : await contacto("Contacto Uno", "uno@destino.test");
  const dos = o.sinCorreos ? undefined : await contacto("Contacto Dos", "dos@destino.test");
  const sinCorreo = await contacto("Sin Correo");

  const creado = await app.createJob(session, { templateId: o.plantilla ?? "doc", name: "Operación Prueba" });
  await app.addFiles(session, creado.id, [{ name: "ficha.txt", data: Buffer.from("Nombre: Persona Inventada") }]);
  await app.process(session, creado.id);
  await esperar(app, session, creado.id, "generada");
  // los correos de registro y de avisos del armado no son de esta prueba
  await new Promise((r) => setTimeout(r, 100));
  enviar.mockClear();

  const jobs = store.paraEmpresa(oid).collection<JobE>("jobs");
  const leer = async () => (await jobs.get(creado.id))!;
  const salida = async () => (await leer()).outputs.filter((x) => x.templateId === (o.plantilla ?? "doc")).at(-1)!;
  const ruta = `jobs/${creado.id}/send`;
  const preparar = (cookie = editora) => llamar(h, "GET", ruta, { cookie });
  const mandar = (body: unknown = { destinoId: uno?.id, texto: TEXTO }, cookie = editora) => llamar(h, "POST", ruta, { cookie, body });
  return { app, store, h, enviar, admin, editora, lector, session, oid, uno: uno!, dos: dos!, sinCorreo, jobId: creado.id, jobs, leer, salida, ruta, preparar, mandar };
}

type Mundo = Awaited<ReturnType<typeof armar>>;
/** Los correos enviados: cada caso busca el suyo por asunto y destinatario con `correoCon`, no por posición (RO-99) */
const enviados = (m: Mundo) => m.enviar.mock.calls.map((c) => c[0] as Mensaje);

/** Ningún error envía ni escribe: el trabajo guardado queda igual, sin `envios` */
async function sinRastro(m: Mundo, antes: JobE) {
  expect(m.enviar).not.toHaveBeenCalled();
  const despues = await m.leer();
  expect(despues).toEqual(antes);
  expect(despues.envios).toBeUndefined();
}

describe("RF-81 · envío preparado", () => {
  it("C1 · envío preparado con destinatarios del mantenedor", async () => {
    const m = await armar();
    const salida = await m.salida();
    const destinatarios = [
      { id: m.dos.id, nombre: "Contacto Dos", correo: "dos@destino.test" },
      { id: m.uno.id, nombre: "Contacto Uno", correo: "uno@destino.test" },
    ];
    expect(await cuerpoDe(await m.preparar())).toStrictEqual({
      enviable: true,
      motivo: null,
      destinatarios,
      cc: "editora@prueba.test",
      responderA: "editora@prueba.test",
      remitente: "Estudio Prueba",
      asunto: salida.name,
      texto: TEXTO_FIJO,
      adjunto: `${salida.name}.docx`,
    });
    expect((await cuerpoDe(await m.preparar(m.lector))).destinatarios).toStrictEqual(destinatarios);
    expect(m.enviar).not.toHaveBeenCalled();
  });

  it("C2 · sin escritura aprobada y generada no se envía (RN-11)", async () => {
    const m = await armar();
    const esperado = { enviable: false, motivo: "sin_aprobar", adjunto: null };
    await m.jobs.update(m.jobId, (j) => void (j.status = "pendiente_revision"));
    expect(await cuerpoDe(await m.preparar())).toMatchObject(esperado);
    await m.jobs.update(m.jobId, (j) => void (j.status = "generando"));
    expect(await cuerpoDe(await m.preparar())).toMatchObject(esperado);
    await m.jobs.update(m.jobId, (j) => {
      j.status = "generada";
      j.outputs = [];
    });
    expect(await cuerpoDe(await m.preparar())).toMatchObject(esperado);
  });

  it("C3 · sin correo configurado o sin destinatarios", async () => {
    const consola = await armar({ proveedor: "consola" });
    expect(await cuerpoDe(await consola.preparar())).toMatchObject({ enviable: false, motivo: "sin_correo" });
    const vacio = await armar({ sinCorreos: true });
    expect(await cuerpoDe(await vacio.preparar())).toMatchObject({ enviable: false, motivo: "sin_destinatarios", destinatarios: [] });
  });
});

describe("RF-81 · envío", () => {
  it("C4 · envía la escritura con el texto exacto y el sobre de RF-70", async () => {
    const m = await armar();
    const salida = await m.salida();
    const word = await m.app.renderOutput(m.session, m.jobId, salida.id, "docx");
    await cuerpoDe(await m.mandar());
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const msg = correoCon(enviados(m), { asunto: salida.name, para: "uno@destino.test" });
    expect(msg).toMatchObject({ para: "uno@destino.test", cc: "editora@prueba.test", responderA: "editora@prueba.test", nombreRemitente: "Estudio Prueba", asunto: salida.name });
    expect(msg.texto).toBe(TEXTO);
    expect(msg.html).toBe(htmlCorreo(salida.name, TEXTO));
    expect(msg.cabeceras).toBeUndefined();
    expect(msg.adjuntos).toHaveLength(1);
    expect(msg.adjuntos![0]!.nombre).toBe(`${salida.name}.docx`);
    expect(Buffer.compare(msg.adjuntos![0]!.contenido, word.data as Buffer)).toBe(0);
  });

  it("C5 · el envío queda registrado como en RF-70", async () => {
    const m = await armar();
    const salida = await m.salida();
    const antes = await m.leer();
    await cuerpoDe(await m.mandar());
    const job = await m.leer();
    expect(job.envios).toStrictEqual([
      {
        por: "editora@prueba.test",
        en: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/),
        para: "uno@destino.test",
        cc: "editora@prueba.test",
        asunto: salida.name,
        texto: TEXTO,
        destinoId: m.uno.id,
        destinoNombre: "Contacto Uno",
        salidaId: salida.id,
        adjunto: `${salida.name}.docx`,
      },
    ]);
    expect(job.audit).toHaveLength(antes.audit.length + 1);
    const fila = job.audit.at(-1)!;
    expect(fila).toMatchObject({ action: "documento enviado", by: "editora@prueba.test", detail: `Contacto Uno · ${salida.name} (v${salida.version})` });
    expect(JSON.stringify(fila)).not.toContain("Texto editado");
    expect(JSON.stringify(fila)).not.toContain("uno@destino.test");
    expect({ status: job.status, stage: job.stage, outputs: job.outputs }).toEqual({ status: antes.status, stage: antes.stage, outputs: antes.outputs });
  });

  it("C6 · cada envío confirmado queda registrado", async () => {
    const m = await armar();
    await cuerpoDe(await m.mandar());
    await cuerpoDe(await m.mandar({ destinoId: m.dos.id, texto: "Segundo texto de prueba." }));
    expect((await m.leer()).envios?.map((e) => [e.para, e.destinoNombre, e.texto])).toEqual([
      ["uno@destino.test", "Contacto Uno", TEXTO],
      ["dos@destino.test", "Contacto Dos", "Segundo texto de prueba."],
    ]);
    expect(m.enviar).toHaveBeenCalledTimes(2);
  });

  it("C7 · el destinatario lo decide el servidor", async () => {
    const m = await armar();
    await cuerpoDe(await m.preparar());
    await m.app.updateCatalogItem(m.session, "contactos", m.uno.id, { nombre: "Contacto Uno", correo: "nuevo@destino.test" });
    await cuerpoDe(await m.mandar({ destinoId: m.uno.id, texto: TEXTO, para: "intruso@destino.test" }));
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const asunto = (await m.salida()).name;
    expect(correoCon(enviados(m), { asunto, para: "nuevo@destino.test" }).para).toBe("nuevo@destino.test");
  });

  it("C8 · se adjunta la salida guardada, sin regenerar", async () => {
    const m = await armar();
    const salida = await m.salida();
    await cuerpoDe(await m.mandar());
    await cuerpoDe(await m.mandar());
    const storage = new LocalStorage(path.join(path.dirname(tplPath), "files"));
    const guardado = await storage.get(salida.path);
    const huella = (b: Buffer) => createHash("sha256").update(b).digest("hex");
    // los dos envíos van con el mismo asunto y al mismo contacto: se leen los dos, en su orden
    const mandados = correosCon(enviados(m), { asunto: salida.name, para: "uno@destino.test" });
    for (const i of [0, 1]) {
      const adjunto = mandados[i]!.adjuntos![0]!;
      expect(adjunto.nombre.endsWith(".docx")).toBe(true);
      expect(huella(adjunto.contenido)).toBe(huella(guardado));
      // `GeneratedOutput.hash` es el sha256 del texto del Word, no de sus bytes (`generateOne`)
      expect(createHash("sha256").update(blocksToText(await docxToBlocks(adjunto.contenido))).digest("hex")).toBe(salida.hash);
    }
    expect((await m.leer()).outputs).toHaveLength(1);
  });

  it("C9 · la admin también envía", async () => {
    const m = await armar();
    await cuerpoDe(await m.mandar(undefined, m.admin));
    expect((await m.leer()).envios?.[0]?.por).toBe("admin@prueba.test");
  });
});

describe("RF-81 · errores: ni se envía ni se escribe", () => {
  it("C10 · el rol lector no envía", async () => {
    const m = await armar();
    const antes = await m.leer();
    expect(await cuerpoDe(await m.mandar(undefined, m.lector), 403)).toEqual({ error: "Tu rol no permite esta acción" });
    // el rol se mira antes de buscar el trabajo (RO-118)
    const ajeno = await llamar(m.h, "POST", "jobs/job_inventado/send", { cookie: m.lector, body: { destinoId: m.uno.id, texto: TEXTO } });
    expect(await cuerpoDe(ajeno, 403)).toEqual({ error: "Tu rol no permite esta acción" });
    await sinRastro(m, antes);
  });

  it("C11 · una plantilla sin envío responde 404", async () => {
    const m = await armar({ plantilla: "sin-envio" });
    const antes = await m.leer();
    expect(antes.status).toBe("generada");
    expect(await cuerpoDe(await m.preparar(), 404)).toEqual(SIN_ENVIO);
    expect(await cuerpoDe(await m.mandar(), 404)).toEqual(SIN_ENVIO);
    await sinRastro(m, antes);
  });

  it("C12 · sin aprobar o sin correo responde 409", async () => {
    const m = await armar();
    await m.jobs.update(m.jobId, (j) => void (j.status = "pendiente_revision"));
    const antes = await m.leer();
    expect(await cuerpoDe(await m.mandar(), 409)).toEqual(SIN_APROBAR);
    await sinRastro(m, antes);

    const consola = await armar({ proveedor: "consola" });
    const antesConsola = await consola.leer();
    expect(await cuerpoDe(await consola.mandar(), 409)).toEqual(SIN_CORREO);
    await sinRastro(consola, antesConsola);
  });

  it("C13 · sin texto o sin destinatario válido no se envía", async () => {
    const m = await armar();
    const reg = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Otra Prueba", name: "Otra", email: "otra@prueba.test", password: "secreta123" } });
    expect(reg.status).toBe(201);
    const { session: otra } = await m.app.login("otra@prueba.test", "secreta123");
    const ajeno = await m.app.createCatalogItem(otra, "contactos", { nombre: "Contacto Ajeno", correo: "ajeno@destino.test" });
    await new Promise((r) => setTimeout(r, 100));
    m.enviar.mockClear();
    const antes = await m.leer();
    const casos: Array<[string, unknown, { error: string }]> = [
      ["a", { destinoId: m.uno.id, texto: "   " }, SIN_TEXTO],
      ["b", { destinoId: m.uno.id }, SIN_TEXTO],
      ["c", { texto: "Texto." }, SIN_DESTINO],
      ["d", { destinoId: m.sinCorreo.id, texto: "Texto." }, SIN_DESTINO],
      ["e", { destinoId: "cat_inventado", texto: "Texto." }, SIN_DESTINO],
      ["f", { destinoId: ajeno.id, texto: "Texto." }, SIN_DESTINO],
    ];
    for (const [nombre, body, error] of casos) {
      expect(await cuerpoDe(await m.mandar(body), 400), nombre).toEqual(error);
    }
    await sinRastro(m, antes);
  });

  it("C14 · si el proveedor falla no queda registro", async () => {
    const m = await armar();
    const antes = await m.leer();
    m.enviar.mockRejectedValue(new Error("Brevo respondió 500"));
    const res = await m.mandar();
    const texto = await res.text();
    expect(res.status, texto).toBe(502);
    expect(JSON.parse(texto)).toEqual({ error: "No pudimos enviar el correo. Vuelve a intentar en unos minutos." });
    expect(texto).not.toContain("Brevo respondió 500");
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const despues = await m.leer();
    expect(despues).toEqual(antes);
    expect(despues.envios).toBeUndefined();
  });
});

describe("RF-81 · núcleo genérico", () => {
  it("C22 · sin términos del rubro en lo común", async () => {
    const ruta = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "engine", "envio.ts");
    expect(existsSync(ruta), "capabase_core/src/engine/envio.ts existe").toBe(true);
    expect(await fs.readFile(ruta, "utf8")).not.toMatch(/notar|escritura|mutuari|conservador|abogad/i);
  });
});
