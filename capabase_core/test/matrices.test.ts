/**
 * RF-58 · matrices Word por ítem de mantenedor (C1–C7, C9–C17 y C29). Datos inventados: `MemoryStore`, carpeta
 * temporal y `LocalGateway` (sin IA); `fetch` simulado solo para el SDK. Sin red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { existsSync, promises as fs, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { api } from "../src/client";
import type { CatalogDef, Job, OutputTemplate, Pack, Session } from "../src/types";

const ADMIN = "admin@ejemplo.cl";
const CLAVE = "secreta123";
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function docx(texto: string): Promise<Buffer> {
  return Buffer.from(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(texto)] })] }] })));
}

const mantenedor = (id: string, singular: string): CatalogDef => ({
  id,
  name: `${singular}es`,
  singular,
  titleField: "nombre",
  fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }],
});

function packPrueba(ejemplo: string, muestra: string): Pack {
  const base: OutputTemplate = {
    id: "doc",
    name: "Documento",
    description: "",
    category: "",
    mode: "fixed",
    review: "optional",
    fields: ["nombre", "rut"],
    requires: [
      { catalog: "emisores", label: "Emisor" },
      { catalog: "lugares", label: "Lugar" },
    ],
    docxPath: ejemplo,
    prepare: (d) => ({ ...d, saludo: `Hola ${d.nombre}` }),
  };
  const matrixBy = { catalog: "emisores", optionalCatalog: "lugares" };
  return {
    id: "matrices",
    name: "Pack de matrices",
    branding: { productName: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" } },
    documentTypes: [],
    fields: [
      { key: "nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
      { key: "rut", label: "RUT", type: "rut", aliases: ["RUT"] },
    ],
    catalogs: [mantenedor("emisores", "Emisor"), mantenedor("lugares", "Lugar")],
    templates: [
      { ...base, matrixBy, derivedTags: { saludo: ["nombre"] } },
      { ...base, id: "doc2", matrixBy },
      { ...base, id: "libre", requires: [] },
    ],
    muestras: { templateId: "doc", files: [muestra] },
  };
}

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      origin: "http://localhost",
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

interface MatrizT {
  id: string;
  status: string;
  version: number;
  uploadedBy: string;
  selections: Record<string, string>;
  hash: string;
  missingTags?: string[];
  extraTags?: string[];
}

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "matrices-"));
  carpetas.push(tmp);
  const ejemplo = path.join(tmp, "ejemplo.docx");
  await fs.writeFile(ejemplo, await docx("EJEMPLO {nombre}"));
  const muestra = path.join(tmp, "muestra.txt");
  await fs.writeFile(muestra, "Nombre: Ana");
  const store = new MemoryStore();
  const app = new Capabase({ pack: packPrueba(ejemplo, muestra), dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s" });
  await app.whenReady();
  const h = createHandlers(app);

  const empresa = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: orgName, email, password: CLAVE } });
    expect(res.status).toBe(201);
    const cookie = cookieDe(res);
    const { session } = await app.login(email, CLAVE);
    const item = async (catalogo: string, nombre: string) => (await app.createCatalogItem(session, catalogo, { nombre })).id;
    return { cookie, session, orgName, oid: session.org.id, item };
  };
  const A = await empresa("Empresa Prueba", ADMIN);
  const items = {
    e1: await A.item("emisores", "Emisor Uno"),
    e2: await A.item("emisores", "Emisor Dos"),
    l1: await A.item("lugares", "Lugar Uno"),
    l2: await A.item("lugares", "Lugar Dos"),
  };

  const persona = async (rol: "editor" | "lector") => {
    const email = `${rol}@ejemplo.cl`;
    await store.collection<{ id: string }>("users").insert({ id: `usr_${rol}`, orgId: A.oid, email, name: rol, role: rol, passwordHash: await hashPassword(CLAVE), createdAt: new Date().toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: CLAVE } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  };

  const formulario = (archivo: Buffer | null, selecciones: Record<string, string>) => {
    const f = new FormData();
    if (archivo) f.append("file", new File([new Uint8Array(archivo)], "matriz.docx"));
    for (const [k, v] of Object.entries(selecciones)) f.append(k, v);
    return f;
  };
  const subirCrudo = (cookie: string, plantilla: string, archivo: Buffer | null, selecciones: Record<string, string>) =>
    llamar(h, "POST", `templates/${plantilla}/matrices`, { cookie, form: formulario(archivo, selecciones) });
  const subir = async (texto: string, emisor: string, lugar?: string, plantilla = "doc", cookie = A.cookie) => {
    const bytes = await docx(texto);
    const res = await subirCrudo(cookie, plantilla, bytes, { emisores: emisor, ...(lugar ? { lugares: lugar } : {}) });
    expect(res.status, await res.clone().text()).toBe(201);
    return { ...((await res.json()) as MatrizT), bytes };
  };
  const estado = (id: string, status: string, cookie = A.cookie, plantilla = "doc") => llamar(h, "PATCH", `templates/${plantilla}/matrices/${id}`, { cookie, body: { status } });
  const vigente = async (id: string) => {
    const res = await estado(id, "vigente");
    expect(res.status, await res.clone().text()).toBe(200);
  };
  const lista = async (cookie = A.cookie, plantilla = "doc") => {
    const res = await llamar(h, "GET", `templates/${plantilla}/matrices`, { cookie });
    expect(res.status, await res.clone().text()).toBe(200);
    return (await res.json()) as MatrizT[];
  };

  const esperar = async (s: Session, id: string, hecho: (j: Job) => boolean) => {
    const t0 = Date.now();
    for (;;) {
      const j = await app.getJob(s, id);
      if (hecho(j)) return j;
      if (Date.now() - t0 > 15_000) throw new Error(`timeout (estado ${j.status}, error ${j.error})`);
      await new Promise((r) => setTimeout(r, 30));
    }
  };
  const terminado = (j: Job) => j.status === "generada" || j.status.startsWith("error");
  const procesar = async (s: Session, jobId: string) => {
    await app.process(s, jobId);
    return esperar(s, jobId, terminado);
  };
  const trabajo = async (templateId = "doc", extra: Record<string, unknown> = {}) => {
    const res = await llamar(h, "POST", "jobs", { cookie: A.cookie, body: { templateId, selections: { emisores: items.e1, lugares: items.l1 }, ...extra } });
    expect(res.status, await res.clone().text()).toBeLessThan(300);
    const { id } = (await res.json()) as { id: string };
    await app.addFiles(A.session, id, [{ name: "ficha.txt", data: Buffer.from("Nombre: Ana") }]);
    return id;
  };
  const texto = async (job: Job, i = 0) => (await app.renderOutput(A.session, job.id, job.outputs[i].id, "md")).data as string;

  return { app, store, h, A, items, empresa, persona, formulario, subirCrudo, subir, estado, vigente, lista, esperar, terminado, procesar, trabajo, texto, ejemplo };
}

const SIN_MATRIZ = "No hay una matriz vigente para Emisor Uno y Lugar Uno. Súbela en Plantillas.";

describe("RF-58 · subir y validar", () => {
  it("C1 · subir deja borrador con versión, autor, huella y etiquetas que faltan y sobran", async () => {
    const m = await mundo();
    const r = await m.subir("{nombre} {saludo} {hoy} {otro}", m.items.e1, m.items.l1);
    expect(r).toMatchObject({ status: "borrador", version: 1, uploadedBy: ADMIN, selections: { emisores: m.items.e1, lugares: m.items.l1 } });
    expect(r.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(r.hash).toBe(sha(r.bytes));
    expect(r.missingTags).toEqual(["rut"]);
    expect(r.extraTags).toEqual(["otro"]);
  });

  it("C2 · la versión corre por plantilla y combinación de ítems", async () => {
    const m = await mundo();
    const uno = await m.subir("{nombre}", m.items.e1, m.items.l1);
    const dos = await m.subir("{nombre}", m.items.e1, m.items.l1);
    const tres = await m.subir("{nombre}", m.items.e1);
    expect([uno.version, dos.version, tres.version]).toEqual([1, 2, 1]);
    expect(tres.selections).toEqual({ emisores: m.items.e1 });
    expect(Object.keys(tres.selections)).not.toContain("lugares");
  });

  it("C3 · los errores de subida no crean matriz", async () => {
    const m = await mundo();
    await m.subir("{nombre}", m.items.e1, m.items.l1);
    const antes = await m.lista();
    expect(antes).toHaveLength(1);
    const B = await m.empresa("Empresa Ajena", "otra@ejemplo.cl");
    const ajeno = await B.item("emisores", "Emisor Ajeno");
    const bueno = await docx("{nombre}");
    const pedir = async (archivo: Buffer | null, sel: Record<string, string>) => {
      const res = await m.subirCrudo(m.A.cookie, "doc", archivo, sel);
      return { status: res.status, error: ((await res.json()) as { error: string }).error };
    };
    const sel = { emisores: m.items.e1 };
    expect(await pedir(null, sel)).toEqual({ status: 400, error: "Adjunta el archivo Word" });
    expect(await pedir(Buffer.from("no es word"), sel)).toEqual({ status: 400, error: "El archivo debe ser un Word (.docx)" });
    const mal = await pedir(await docx("{nombre"), sel);
    expect(mal.status).toBe(400);
    expect(mal.error).toMatch(/^La plantilla tiene etiquetas mal escritas/);
    expect(await pedir(bueno, {})).toEqual({ status: 400, error: "Elige emisor" });
    expect(await pedir(bueno, { emisores: ajeno })).toEqual({ status: 400, error: "Emisor: la opción elegida no existe" });
    expect(await m.lista()).toEqual(antes);
  });

  it("C4 · solo admin sube y cambia el estado; todos listan", async () => {
    const m = await mundo();
    const uno = await m.subir("{nombre}", m.items.e1, m.items.l1);
    const lector = await m.persona("lector");
    const editor = await m.persona("editor");
    const bytes = await docx("{nombre}");
    for (const cookie of [editor, lector]) {
      const alta = await m.subirCrudo(cookie, "doc", bytes, { emisores: m.items.e1 });
      expect(alta.status).toBe(403);
      expect(await alta.json()).toEqual({ error: "Tu rol no permite esta acción" });
      const cambio = await m.estado(uno.id, "vigente", cookie);
      expect(cambio.status).toBe(403);
      expect(await cambio.json()).toEqual({ error: "Tu rol no permite esta acción" });
    }
    const vista = await m.lista(lector);
    expect(vista.map((x) => [x.id, x.status])).toEqual([[uno.id, "borrador"]]);
  });

  it("C5 · una etiqueta derivada da por presente su campo de origen", async () => {
    const m = await mundo();
    const conDerivadas = await m.subir("{saludo} {otro}", m.items.e1);
    expect(conDerivadas.missingTags).toEqual(["rut"]);
    expect(conDerivadas.extraTags).toEqual(["otro"]);
    const sin = await m.subir("{saludo} {otro}", m.items.e1, undefined, "doc2");
    expect(sin.missingTags).toEqual(["nombre", "rut"]);
    expect(sin.extraTags).toEqual(["otro"]);
  });
});

describe("RF-58 · estados", () => {
  it("C6 · una vigente por combinación; estados permitidos", async () => {
    const m = await mundo();
    const v1 = await m.subir("{nombre}", m.items.e1, m.items.l1);
    const v2 = await m.subir("{nombre}", m.items.e1, m.items.l1);
    const general = await m.subir("{nombre}", m.items.e1);
    await m.vigente(general.id);
    await m.vigente(v1.id);
    const estados = async () => {
      const l = await m.lista();
      return [v1, v2, general].map((x) => l.find((y) => y.id === x.id)?.status);
    };
    expect(await estados()).toEqual(["vigente", "borrador", "vigente"]);
    expect((await m.estado(v2.id, "vigente")).status).toBe(200);
    expect(await estados()).toEqual(["retirada", "vigente", "vigente"]);
    expect((await m.estado(v2.id, "retirada")).status).toBe(200);
    expect(await estados()).toEqual(["retirada", "retirada", "vigente"]);
    const malo = await m.estado(v1.id, "borrador");
    expect(malo.status).toBe(400);
    expect(await malo.json()).toEqual({ error: "El estado debe ser vigente o retirada" });
    expect(await estados()).toEqual(["retirada", "retirada", "vigente"]);
  });

  it("C7 · lo ajeno es 404", async () => {
    const m = await mundo();
    const deA = await m.subir("{nombre}", m.items.e1);
    const B = await m.empresa("Empresa Ajena", "otra@ejemplo.cl");
    expect(await m.lista(B.cookie)).toEqual([]);
    const res = await m.estado(deA.id, "vigente", B.cookie);
    expect(res.status).toBe(404);
    expect(((await res.json()) as { error: string }).error).not.toBe("Ruta no encontrada");
    expect((await m.lista()).map((x) => [x.id, x.status])).toEqual([[deA.id, "borrador"]]);
  });
});

describe("RF-58 · generar", () => {
  async function conTres() {
    const m = await mundo();
    const par = await m.subir("PAR {nombre}", m.items.e1, m.items.l1);
    const general = await m.subir("GENERAL {nombre}", m.items.e1);
    const otra = await m.subir("OTRA {nombre}", m.items.e2, m.items.l1);
    for (const x of [par, general, otra]) await m.vigente(x.id);
    return { m, par };
  }

  it("C9 · usa la vigente de la mutuaria y el proyecto", async () => {
    const { m, par } = await conTres();
    const job = await m.procesar(m.A.session, await m.trabajo());
    expect(job.error).toBeUndefined();
    expect(job.status).toBe("generada");
    expect(await m.texto(job)).toContain("PAR Ana");
    expect(job.outputs[0].matrix).toEqual({ id: par.id, version: 1, hash: par.hash });
  });

  it("C10 · sin la del proyecto usa la de la mutuaria sin proyecto", async () => {
    const { m, par } = await conTres();
    const dos = await m.subir("LUGAR DOS {nombre}", m.items.e1, m.items.l2);
    await m.vigente(dos.id);
    expect((await m.estado(par.id, "retirada")).status).toBe(200);
    const job = await m.procesar(m.A.session, await m.trabajo());
    expect(job.status).toBe("generada");
    const salida = await m.texto(job);
    expect(salida).toContain("GENERAL Ana");
    expect(salida).not.toContain("LUGAR DOS");
    expect(salida).not.toContain("OTRA");
  });

  it("C11 · sin matriz que corresponda no genera nada y la propia queda intacta (RN-10)", async () => {
    const m = await mundo();
    const propia = await docx("PROPIA {nombre}");
    await m.app.setTemplateDocx(m.A.session, "doc", propia);
    const otra = await m.subir("OTRA {nombre}", m.items.e2);
    await m.vigente(otra.id);
    await m.subir("BORRADOR {nombre}", m.items.e1);
    const job = await m.procesar(m.A.session, await m.trabajo());
    expect(job.status).toBe("error_generacion");
    expect(job.error).toBe(SIN_MATRIZ);
    expect(job.outputs).toEqual([]);
    expect(await m.lista()).toHaveLength(2);
    const guardada = await m.app.templateDocx(m.A.session, "doc");
    expect(guardada.custom).toBe(true);
    expect(sha(guardada.data)).toBe(sha(propia));
  });

  it("C12 · una versión nueva no altera lo ya generado", async () => {
    const m = await mundo();
    const v1 = await m.subir("V1 {nombre}", m.items.e1, m.items.l1);
    await m.vigente(v1.id);
    const id = await m.trabajo();
    const primero = await m.procesar(m.A.session, id);
    expect(primero.status).toBe("generada");
    const v2 = await m.subir("V2 {nombre}", m.items.e1, m.items.l1);
    await m.vigente(v2.id);
    const res = await llamar(m.h, "POST", `jobs/${id}/regenerate`, { cookie: m.A.cookie, body: {} });
    expect(res.status).toBeLessThan(300);
    const job = await m.esperar(m.A.session, id, (j) => j.outputs.length === 2 || j.status.startsWith("error"));
    expect(job.error).toBeUndefined();
    expect(await m.texto(job, 0)).toContain("V1 Ana");
    expect(job.outputs[0].matrix?.version).toBe(1);
    expect(await m.texto(job, 1)).toContain("V2 Ana");
    expect(job.outputs[1].matrix?.version).toBe(2);
  });

  it("C13 · el modelo de ejemplo sirve solo para la muestra", async () => {
    const m = await mundo();
    const res = await llamar(m.h, "POST", "onboarding/sample-job", { cookie: m.A.cookie, body: {} });
    expect(res.status).toBeLessThan(300);
    const { id } = (await res.json()) as { id: string };
    const job = await m.procesar(m.A.session, id);
    expect(job.error).toBeUndefined();
    expect(await m.texto(job)).toContain("EJEMPLO Ana");
    expect(job.outputs[0].matrix).toEqual({ id: "ejemplo", version: 0, hash: sha(await fs.readFile(m.ejemplo)) });
  });

  it("C14 · la marca de muestra no se pone desde la petición", async () => {
    const m = await mundo();
    const id = await m.trabajo("doc", { sample: true });
    expect(await m.app.getJob(m.A.session, id)).not.toHaveProperty("sample");
    const job = await m.procesar(m.A.session, id);
    expect(job.status).toBe("error_generacion");
    expect(job.error).toBe(SIN_MATRIZ);
    expect(job.outputs).toEqual([]);
  });

  it("C15 · sin matrixBy nada cambia", async () => {
    const m = await mundo();
    const job = await m.procesar(m.A.session, await m.trabajo("libre"));
    expect(job.status).toBe("generada");
    expect(await m.texto(job)).toContain("EJEMPLO Ana");
    expect(job.outputs).toHaveLength(1);
    expect(job.outputs[0]).not.toHaveProperty("matrix");
  });
});

describe("RF-58 · lo demás del núcleo", () => {
  it("C16 · la baja borra las matrices de la empresa", async () => {
    const m = await mundo();
    await m.subir("{nombre}", m.items.e1);
    const B = await m.empresa("Empresa Ajena", "otra@ejemplo.cl");
    await m.subir("{nombre}", await B.item("emisores", "Emisor Ajeno"), undefined, "doc", B.cookie);
    const de = (oid: string) => m.store.paraEmpresa(oid).collection<{ id: string }>("matrices").find();
    expect(await de(m.A.oid)).toHaveLength(1);
    const res = await llamar(m.h, "DELETE", "org", { cookie: m.A.cookie, body: { confirmacion: m.A.orgName } });
    expect(res.status).toBe(200);
    expect(await de(m.A.oid)).toEqual([]);
    expect(await de(B.oid)).toHaveLength(1);
  });

  it("C17 · packInfo y SDK", async () => {
    const m = await mundo();
    const res = await llamar(m.h, "GET", "pack");
    const info = (await res.json()) as { templates: Array<{ id: string; matrixBy?: unknown }> };
    expect(info.templates.find((t) => t.id === "doc")?.matrixBy).toEqual({ catalog: "emisores", optionalCatalog: "lugares" });

    const fn = vi.fn(async () => new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fn);
    await api.listMatrices("doc");
    await api.uploadMatrix("doc", new File(["PK"], "matriz.docx"), { emisores: "e1" });
    await api.setMatrixStatus("doc", "m1", "vigente");
    const llamadas = fn.mock.calls as unknown as [string, RequestInit][];
    expect(llamadas.map(([url, init]) => `${init?.method ?? "GET"} ${url}`)).toEqual([
      "GET /api/templates/doc/matrices",
      "POST /api/templates/doc/matrices",
      "PATCH /api/templates/doc/matrices/m1",
    ]);
    const form = llamadas[1][1].body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect((form.get("file") as File).name).toBe("matriz.docx");
    expect(form.get("emisores")).toBe("e1");
    expect(llamadas[2][1].body).toBe('{"status":"vigente"}');
  });

  it("C29 · sin términos del rubro en lo común", () => {
    const raiz = path.resolve(__dirname, "..", "..");
    for (const rel of ["capabase_core/src/plantillas/matrices.ts", "capa_estructura_sass/src/rutas/matrices.tsx"]) {
      const ruta = path.join(raiz, rel);
      expect(existsSync(ruta), rel).toBe(true);
      expect(readFileSync(ruta, "utf8"), rel).not.toMatch(/mutuari|proyecto|escritura|notar[ií]a/i);
    }
  });
});
