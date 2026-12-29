/**
 * RF-03 · pruebas de aislamiento. La matriz recorre cada endpoint con sesión de empresa con la sesión de B y
 * comprueba que nada de A se ve, se cambia ni se borra. Los casos de las rutas de hoy van aquí mismo porque el
 * candado del probador solo deja escribir `*.test.ts`; los bloques siguientes pueden sumar los suyos en
 * `capabase_core/test/aislamiento/casos-*.ts` (se descubren solos).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import PizZip from "pizzip";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, FileStore, LocalGateway, LocalStorage, PostgresStore, createHandlers, sessionCookieName, type Store } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Pack, Session } from "../src/types";

// ───────────── tipos y utilidades de la prueba ─────────────
interface RutaT {
  metodo: string;
  patron: string;
  sesion: boolean;
  operador?: boolean;
}

const clave = (r: { metodo: string; patron: string }) => `${r.metodo} ${r.patron}`;

/** Claves de las rutas públicas (sin sesión y sin marca de operador) que la lista permitida no nombra */
export function publicasFueraDeLista(rutas: RutaT[], permitidas: string[]): string[] {
  return rutas.filter((r) => !r.sesion && !r.operador && !permitidas.includes(clave(r))).map(clave);
}

/** Claves de las rutas con sesión de empresa sin caso, y de los casos sin ruta */
export function rutasSinCaso(rutas: RutaT[], casos: Array<{ clave: string }>): string[] {
  const deRutas = rutas.filter((r) => r.sesion && !r.operador).map(clave);
  const deCasos = casos.map((c) => c.clave);
  return [...deRutas.filter((k) => !deCasos.includes(k)), ...deCasos.filter((k) => !deRutas.includes(k))];
}

const POR_EMPRESA = ["jobs", "catalog_items", "org_audit", "suscripciones", "cobros", "avisos", "matrices", "correos_entrada", "enlaces_seguimiento", "conexiones_carpeta", "equivalencias"];

/** "<ruta>:<línea>" de cada `.collection(` fuera de `capabase_core/src/datos/` que rompe la lista blanca */
export function aperturasFueraDeDatos(archivos: Array<{ ruta: string; texto: string }>): string[] {
  const out: string[] = [];
  for (const { ruta, texto } of archivos) {
    if (ruta.startsWith("capabase_core/src/datos/")) continue;
    const re = /\.collection\s*(?:<[^>]*>)?\s*\(\s*/g;
    for (let m = re.exec(texto); m; m = re.exec(texto)) {
      const resto = texto.slice(m.index + m[0].length);
      const lit = /^(["'`])([^"'`$\\\n]*)\1/.exec(resto);
      const ini = Math.max(texto.lastIndexOf(";", m.index), texto.lastIndexOf("{", m.index), texto.lastIndexOf("}", m.index));
      const enLaExpresion = texto.slice(ini + 1, m.index).includes("paraEmpresa(");
      const viola = lit ? POR_EMPRESA.includes(lit[2]) : true;
      if (viola && !enLaExpresion) out.push(`${ruta}:${texto.slice(0, m.index).split("\n").length}`);
    }
  }
  return out;
}

// ───────────── casos de la matriz ─────────────
interface Datos {
  orgId: string;
  orgName: string;
  adminEmail: string;
  editorId: string;
  editorEmail: string;
  catalogo: string;
  itemId: string;
  plantilla: string;
  jobId: string;
  fileId: string;
  outputId: string;
  /** Matriz propia (RF-58); la de B no se siembra */
  matrizId: string;
  /** #66 RF-70: cotejo hecho sobre el trabajo; #66 RF-69: correo «Por asociar» de A (B no los tiene) */
  cotejoId: string;
  correoId: string;
  /** #66 RF-73: enlace de seguimiento del trabajo de A (B no tiene) */
  enlaceId: string;
  /** #67 RF-82: propuesta y equivalencia aceptada de A (B no tiene) */
  propuestaId: string;
  equivalenciaId: string;
}
interface Ctx {
  A: Datos;
  B: Datos;
  docx: Buffer;
}
interface CtxSiembra extends Ctx {
  app: Capabase;
  store: Store;
  sA: Session;
  sB: Session;
}
interface Peticion {
  path: string;
  body?: unknown;
  form?: () => FormData;
}
interface Caso {
  clave: string;
  /** ajeno: la ruta lleva un id de A (la sesión es de B); propio: no lleva ids de A */
  tipo: "ajeno" | "propio";
  lectura?: boolean;
  ultimo?: boolean;
  peticion(ctx: Ctx): Peticion;
}

const formArchivo = (campo: string, nombre: string, contenido: string | Uint8Array, extra: Record<string, string> = {}) => () => {
  const f = new FormData();
  f.append(campo, new File([contenido as BlobPart], nombre));
  for (const [k, v] of Object.entries(extra)) f.append(k, v);
  return f;
};

const casosBase: Caso[] = [
  { clave: "GET auth/me", tipo: "propio", lectura: true, peticion: () => ({ path: "auth/me" }) },
  { clave: "PATCH auth/profile", tipo: "propio", peticion: () => ({ path: "auth/profile", body: { name: "Admin B renombrado" } }) },
  { clave: "GET stats", tipo: "propio", lectura: true, peticion: () => ({ path: "stats" }) },
  { clave: "GET team", tipo: "propio", lectura: true, peticion: () => ({ path: "team" }) },
  { clave: "POST team", tipo: "propio", peticion: () => ({ path: "team", body: { email: "nuevo-b@ejemplo.cl", role: "lector" } }) },
  { clave: "PATCH team/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `team/${A.editorId}`, body: { role: "lector" } }) },
  { clave: "DELETE team/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `team/${A.editorId}` }) },
  { clave: "DELETE team/:id/totp", tipo: "ajeno", peticion: ({ A }) => ({ path: `team/${A.editorId}/totp` }) },
  { clave: "POST auth/totp/setup", tipo: "propio", peticion: () => ({ path: "auth/totp/setup" }) },
  { clave: "POST auth/totp/enable", tipo: "propio", peticion: () => ({ path: "auth/totp/enable", body: { code: "abc" } }) },
  { clave: "POST auth/totp/disable", tipo: "propio", peticion: () => ({ path: "auth/totp/disable", body: { code: "abc" } }) },
  { clave: "POST auth/totp/backup-codes", tipo: "propio", peticion: () => ({ path: "auth/totp/backup-codes", body: { code: "abc" } }) },
  { clave: "GET org/export", tipo: "propio", lectura: true, peticion: () => ({ path: "org/export" }) },
  { clave: "DELETE org", tipo: "propio", ultimo: true, peticion: ({ B }) => ({ path: "org", body: { confirmacion: B.orgName } }) },
  { clave: "GET audit", tipo: "propio", lectura: true, peticion: () => ({ path: "audit" }) },
  // #66 RF-74: exportación a Excel y vista mensual
  { clave: "GET jobs/export", tipo: "propio", lectura: true, peticion: () => ({ path: "jobs/export" }) },
  { clave: "GET reports/monthly", tipo: "propio", lectura: true, peticion: () => ({ path: "reports/monthly" }) },
  { clave: "GET settings", tipo: "propio", lectura: true, peticion: () => ({ path: "settings" }) },
  { clave: "PATCH settings", tipo: "propio", peticion: () => ({ path: "settings", body: { retentionDays: 30 } }) },
  { clave: "GET templates", tipo: "propio", lectura: true, peticion: () => ({ path: "templates" }) },
  { clave: "GET templates/:id/docx", tipo: "propio", lectura: true, peticion: ({ B }) => ({ path: `templates/${B.plantilla}/docx` }) },
  { clave: "PUT templates/:id/docx", tipo: "propio", peticion: ({ B, docx }) => ({ path: `templates/${B.plantilla}/docx`, form: formArchivo("file", "plantilla.docx", new Uint8Array(docx)) }) },
  { clave: "POST templates/:id/docx", tipo: "propio", peticion: ({ B, docx }) => ({ path: `templates/${B.plantilla}/docx`, form: formArchivo("file", "plantilla.docx", new Uint8Array(docx)) }) },
  { clave: "DELETE templates/:id/docx", tipo: "propio", peticion: ({ B }) => ({ path: `templates/${B.plantilla}/docx` }) },
  // RF-58: matrices por ítem de mantenedor, sobre la plantilla `con-matriz`
  { clave: "GET templates/:id/matrices", tipo: "propio", lectura: true, peticion: () => ({ path: "templates/con-matriz/matrices" }) },
  { clave: "POST templates/:id/matrices", tipo: "propio", peticion: ({ B, docx }) => ({ path: "templates/con-matriz/matrices", form: formArchivo("file", "matriz.docx", new Uint8Array(docx), { [B.catalogo]: B.itemId }) }) },
  { clave: "PATCH templates/:id/matrices/:matriz", tipo: "ajeno", peticion: ({ A }) => ({ path: `templates/con-matriz/matrices/${A.matrizId}`, body: { status: "vigente" } }) },
  { clave: "GET folder", tipo: "propio", lectura: true, peticion: () => ({ path: "folder" }) },
  { clave: "GET catalogs/:catalogo", tipo: "propio", lectura: true, peticion: ({ B }) => ({ path: `catalogs/${B.catalogo}` }) },
  { clave: "POST catalogs/:catalogo", tipo: "propio", peticion: ({ B }) => ({ path: `catalogs/${B.catalogo}`, body: { nombre: "Proyecto nuevo de B" } }) },
  { clave: "PATCH catalogs/:catalogo/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `catalogs/${A.catalogo}/${A.itemId}`, body: { nombre: "Tomado" } }) },
  { clave: "PUT catalogs/:catalogo/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `catalogs/${A.catalogo}/${A.itemId}`, body: { nombre: "Tomado" } }) },
  { clave: "DELETE catalogs/:catalogo/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `catalogs/${A.catalogo}/${A.itemId}` }) },
  { clave: "GET jobs", tipo: "propio", lectura: true, peticion: () => ({ path: "jobs" }) },
  { clave: "POST jobs", tipo: "propio", peticion: ({ B }) => ({ path: "jobs", body: { templateId: B.plantilla, name: "Trabajo nuevo de B", selections: { [B.catalogo]: B.itemId } } }) },
  { clave: "GET jobs/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}` }) },
  { clave: "PATCH jobs/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}`, body: { name: "Tomado" } }) },
  { clave: "DELETE jobs/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}` }) },
  { clave: "POST jobs/:id/files", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/files`, form: formArchivo("files", "intruso.txt", "texto inventado") }) },
  { clave: "GET jobs/:id/files/:archivo", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/files/${A.fileId}` }) },
  { clave: "GET jobs/:id/files/:archivo/text", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/files/${A.fileId}/text` }) },
  { clave: "DELETE jobs/:id/files/:archivo", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/files/${A.fileId}` }) },
  // RF-63: corregir el tipo de un insumo
  { clave: "PATCH jobs/:id/files/:archivo", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/files/${A.fileId}`, body: { documentType: "ode" } }) },
  { clave: "GET jobs/:id/folder", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/folder` }) },
  { clave: "POST jobs/:id/folder/import", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/folder/import`, body: { paths: ["ficha.txt"] } }) },
  { clave: "POST jobs/:id/process", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/process`, body: {} }) },
  { clave: "PATCH jobs/:id/fields", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/fields`, body: { changes: { "cliente.nombre": { value: "Tomado" } } } }) },
  { clave: "POST jobs/:id/approve", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/approve`, body: {} }) },
  { clave: "POST jobs/:id/regenerate", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/regenerate`, body: {} }) },
  { clave: "POST jobs/:id/cancel", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/cancel`, body: {} }) },
  { clave: "POST jobs/:id/feedback", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/feedback`, body: { rating: "down", comment: "intruso" } }) },
  { clave: "POST jobs/:id/compare", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/compare`, form: formArchivo("file", "borrador.txt", "Nombre: Persona Inventada", { configId: "vb" }) }) },
  // #66 RF-71: cierre dentro del mismo trabajo
  { clave: "POST jobs/:id/closing/files", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/closing/files`, form: formArchivo("files", "intruso.txt", "texto inventado") }) },
  { clave: "POST jobs/:id/closing/process", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/closing/process`, body: {} }) },
  { clave: "POST jobs/:id/closing/approve", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/closing/approve`, body: {} }) },
  { clave: "GET jobs/:id/outputs/:salida", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/outputs/${A.outputId}?format=md` }) },
  // #66 RF-72 · C22: plazos de una operación y próximos vencimientos
  { clave: "GET jobs/:id/plazos", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/plazos` }) },
  { clave: "PUT jobs/:id/plazos", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/plazos`, body: { plazos: [] } }) },
  { clave: "GET plazos/proximos", tipo: "propio", lectura: true, peticion: () => ({ path: "plazos/proximos" }) },
  // #66 RF-73: enlaces de seguimiento de una operación
  { clave: "GET jobs/:id/seguimiento", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/seguimiento` }) },
  { clave: "POST jobs/:id/seguimiento", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/seguimiento`, body: {} }) },
  { clave: "DELETE jobs/:id/seguimiento/:enlace", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/seguimiento/${A.enlaceId}` }) },
  // #66 RF-70: preparar y enviar la respuesta de un cotejo
  { clave: "GET jobs/:id/compare/:cotejo/reply", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/compare/${A.cotejoId}/reply` }) },
  { clave: "POST jobs/:id/compare/:cotejo/reply", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/compare/${A.cotejoId}/reply`, body: { texto: "Texto intruso.", tipo: "conforme" } }) },
  // #66 RF-69: correo de entrada («Por asociar»)
  { clave: "GET inbox", tipo: "propio", lectura: true, peticion: () => ({ path: "inbox" }) },
  { clave: "POST inbox/:id/associate", tipo: "ajeno", peticion: ({ A, B }) => ({ path: `inbox/${A.correoId}/associate`, body: { jobId: B.jobId } }) },
  { clave: "DELETE inbox/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `inbox/${A.correoId}` }) },
  // #67 RF-76: volver a guardar en la carpeta
  { clave: "POST jobs/:id/outputs/:salida/folder", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/outputs/${A.outputId}/folder`, body: {} }) },
  // #67 RF-77: la conexión de la carpeta es de la empresa de la sesión, sin ids
  { clave: "GET carpeta", tipo: "propio", lectura: true, peticion: () => ({ path: "carpeta" }) },
  { clave: "POST carpeta/conectar", tipo: "propio", peticion: () => ({ path: "carpeta/conectar", body: { proveedor: "onedrive", carpeta: "Carpeta de B" } }) },
  { clave: "GET carpeta/vuelta", tipo: "propio", peticion: () => ({ path: "carpeta/vuelta?code=cod-prueba&state=inventado" }) },
  { clave: "DELETE carpeta", tipo: "propio", peticion: () => ({ path: "carpeta" }) },
  // #67 RF-80: trabajo nocturno (apagado en A y en B: las mutaciones y la vista previa no existen)
  { clave: "GET night", tipo: "propio", lectura: true, peticion: () => ({ path: "night" }) },
  { clave: "PUT night", tipo: "ajeno", peticion: ({ A }) => ({ path: "night", body: { jobIds: [A.jobId] } }) },
  { clave: "POST night/now", tipo: "propio", peticion: () => ({ path: "night/now" }) },
  { clave: "GET jobs/:id/night-preview", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/night-preview` }) },
  // #67 RF-81 · C18: preparar y enviar el documento generado (el candado del probador no deja escribir `casos-envio.ts`)
  { clave: "GET jobs/:id/send", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/send` }) },
  { clave: "POST jobs/:id/send", tipo: "ajeno", peticion: ({ A }) => ({ path: `jobs/${A.jobId}/send`, body: { destinoId: A.itemId, texto: "Texto intruso." } }) },
  // #67 RF-82 · C11: equivalencias (el candado del probador no deja escribir `casos-equivalencias.ts`)
  { clave: "GET equivalences", tipo: "propio", lectura: true, peticion: () => ({ path: "equivalences" }) },
  { clave: "GET equivalences/accepted", tipo: "propio", lectura: true, peticion: () => ({ path: "equivalences/accepted" }) },
  { clave: "POST equivalences/:id/accept", tipo: "ajeno", peticion: ({ A }) => ({ path: `equivalences/${A.propuestaId}/accept` }) },
  { clave: "POST equivalences/:id/dismiss", tipo: "ajeno", peticion: ({ A }) => ({ path: `equivalences/${A.propuestaId}/dismiss` }) },
  { clave: "DELETE equivalences/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `equivalences/${A.equivalenciaId}` }) },
];

/** Casos de los bloques siguientes: `capabase_core/test/aislamiento/casos-*.ts` (cada uno exporta `casos`, y opcional `sembrar` y `fotoA`) */
interface ModuloCasos {
  casos: Caso[];
  sembrar?: (ctx: CtxSiembra) => Promise<void>;
  fotoA?: (ctx: CtxSiembra) => Promise<unknown>;
}
async function cargarModulos(): Promise<ModuloCasos[]> {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "aislamiento");
  const nombres = (await fs.readdir(dir).catch(() => [] as string[])).filter((n) => /^casos-.+\.ts$/.test(n)).sort();
  const mods: ModuloCasos[] = [];
  for (const n of nombres) mods.push((await import(/* @vite-ignore */ pathToFileURL(path.join(dir, n)).href)) as ModuloCasos);
  return mods;
}

// ───────────── pack y siembra ─────────────
let tplPath: string;

function packPrueba(): Pack {
  return {
    id: "aislamiento",
    name: "Pack de aislamiento",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [{ key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] }],
    catalogs: [
      {
        id: "proyectos",
        name: "Proyectos",
        singular: "Proyecto",
        titleField: "nombre",
        fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }],
        seed: [{ nombre: "Proyecto semilla" }],
      },
    ],
    templates: [
      {
        id: "escritura",
        name: "Escritura de prueba",
        description: "Plantilla fija",
        category: "Escrituras",
        mode: "fixed",
        review: "none",
        fields: ["cliente.nombre"],
        requires: [{ catalog: "proyectos", label: "Proyecto" }],
        get docxPath() {
          return tplPath;
        },
        fileName: () => "Escritura de prueba",
      },
      {
        id: "con-matriz",
        name: "Documento con matriz",
        description: "Plantilla fija con matrices",
        category: "Escrituras",
        mode: "fixed",
        review: "none",
        fields: ["cliente.nombre"],
        requires: [{ catalog: "proyectos", label: "Proyecto" }],
        matrixBy: { catalog: "proyectos" },
      },
    ],
    ...{ reports: { groupBy: "proyectos", path: "/reportes", columns: [{ header: "Nombre", value: (j: { name: string }) => j.name }] } },
    compare: [{ id: "vb", name: "Visto bueno", fields: ["cliente.nombre"], approvalText: "Se da visto bueno." }],
    ...{ inbound: { compareId: "vb", templates: ["escritura"], senderCatalog: "proyectos", senderField: "nombre", matchFields: ["cliente.nombre"], reviewPath: "/x/{id}" } },
    ...{ equivalences: { exclude: [] } },
  };
}

async function docxCon(texto: string): Promise<Buffer> {
  const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(`${texto} {cliente.nombre}`)] })] }] });
  return Packer.toBuffer(doc);
}

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    if (Date.now() - t0 > 20_000) throw new Error(`timeout esperando ${estados} (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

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

interface Mundo {
  app: Capabase;
  store: Store;
  h: Handlers;
  ctx: Ctx;
  siembra: CtxSiembra;
  cookieA: string;
  cookieB: string;
  modulos: ModuloCasos[];
  casos: Caso[];
  limpiar: () => Promise<void>;
}

async function armarMundo(crearStore: () => Promise<{ store: Store; cerrar: () => Promise<void> }>): Promise<Mundo> {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "aislamiento-"));
  tplPath = path.join(tmp, "plantilla.docx");
  await fs.writeFile(tplPath, await docxCon("COMPRAVENTA"));
  const { store, cerrar } = await crearStore();
  const app = new Capabase({ pack: packPrueba(), dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "secreto-de-prueba" });
  const h = createHandlers(app);
  const cookieName = sessionCookieName("aislamiento");

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: orgName, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
    expect(cookie.startsWith(`${cookieName}=`)).toBe(true);
    const session = (await app.session(decodeURIComponent(cookie.slice(cookieName.length + 1))))!;
    // una cuenta nueva nace sin verificar y sin verificar no puede invitar (RF-06): la matriz parte de admins verificados
    await store.collection<{ id: string; correoVerificado?: boolean }>("users").update(session.user.id, (u) => {
      u.correoVerificado = true;
    });
    return { cookie, session };
  };
  const a = await registrar("Empresa Prueba A", "admin-a@ejemplo.cl");
  const b = await registrar("Empresa Prueba B", "admin-b@ejemplo.cl");

  const sembrar = async (s: Session, etiqueta: string, correoEditor: string): Promise<Datos> => {
    const editorId = `usr_editor_${etiqueta}`;
    await store.collection<{ id: string }>("users").insert({ id: editorId, orgId: s.org.id, email: correoEditor, name: `Editor ${etiqueta}`, role: "editor", passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    const item = (await app.listCatalog(s, "proyectos"))[0];
    let job = await app.createJob(s, { templateId: "escritura", name: `Trabajo ${etiqueta}`, selections: { proyectos: item.id } });
    ({ job } = await app.addFiles(s, job.id, [{ name: `ficha ${etiqueta}.txt`, data: Buffer.from(`Nombre: Persona Inventada ${etiqueta}`) }]));
    await app.process(s, job.id);
    job = await esperar(app, s, job.id, ["generada", "error_extraccion", "error_generacion"]);
    expect(job.status).toBe("generada");
    return {
      orgId: s.org.id,
      orgName: s.org.name,
      adminEmail: s.user.email,
      editorId,
      editorEmail: correoEditor,
      catalogo: "proyectos",
      itemId: item.id,
      plantilla: "escritura",
      jobId: job.id,
      fileId: job.files[0].id,
      outputId: job.outputs[0].id,
      matrizId: "mtz_sin_sembrar",
      cotejoId: (await app.compare(s, job.id, "vb", { name: "borrador.txt", data: Buffer.from(`Nombre: Persona Inventada ${etiqueta}`) })).id,
      correoId: "cin_sin_sembrar",
      enlaceId: "enl_sin_sembrar",
      propuestaId: `eqv_propuesta_${etiqueta}`,
      equivalenciaId: `eqv_aceptada_${etiqueta}`,
    };
  };
  const A = await sembrar(a.session, "A", "editor-a@ejemplo.cl");
  const B = await sembrar(b.session, "B", "editor-b@ejemplo.cl");
  // copia Word propia de A para la plantilla fija (B no tiene)
  await app.setTemplateDocx(a.session, "escritura", await docxCon("MARCA-WORD-DE-A"));

  // matriz de A (RF-58); si la ruta no la crea, «C7 · la matriz de A está sembrada» lo dice sin romper el resto
  const matriz = formArchivo("file", "matriz.docx", new Uint8Array(await docxCon("MARCA-MATRIZ-DE-A")), { proyectos: A.itemId })();
  const alta = await llamar(h, "POST", "templates/con-matriz/matrices", { cookie: a.cookie, form: matriz });
  if (alta.status === 201) A.matrizId = ((await alta.json()) as { id: string }).id;

  // correo «Por asociar» de A: lo reenvía su admin (verificado) sin adjunto, por la ruta pública; si no existe aún,
  // «C22 · el correo de A está sembrado» lo dice sin romper el resto
  const deA = await llamar(h, "GET", "inbox", { cookie: a.cookie });
  if (deA.status === 200) {
    const { address } = (await deA.json()) as { address: string };
    const aviso = { items: [{ MessageId: "<intruso-1@ejemplo.cl>", From: { Address: "admin-a@ejemplo.cl" }, Recipients: [address], Subject: "Asunto reservado de A" }] };
    await llamar(h, "POST", `entrada/correo/${"s".repeat(40)}`, { body: aviso });
    const items = ((await (await llamar(h, "GET", "inbox", { cookie: a.cookie })).json()) as { items: Array<{ id: string }> }).items;
    if (items[0]) A.correoId = items[0].id;
  }

  // enlace de seguimiento de A (#66 RF-73); si la ruta no existe aún, «C12 · el enlace de A está sembrado» lo dice
  const enlace = await llamar(h, "POST", `jobs/${A.jobId}/seguimiento`, { cookie: a.cookie, body: {} });
  if (enlace.status === 201) A.enlaceId = ((await enlace.json()) as { id: string }).id;

  // conexión de carpeta de A (#67 RF-77), sembrada en el almacén: B no tiene
  await store.paraEmpresa(A.orgId).collection<{ id: string }>("conexiones_carpeta").insert({ id: "cnx_prueba_a", orgId: A.orgId, proveedor: "onedrive", estado: "conectada", carpeta: "MARCA-CARPETA-DE-A", conectadaPor: A.adminEmail, conectadaEn: new Date().toISOString() } as never);

  // #67 RF-82: una propuesta y una equivalencia aceptada de A, sembradas en el almacén: B no tiene
  const ahora = new Date().toISOString();
  for (const [id, status] of [[A.propuestaId, "propuesta"], [A.equivalenciaId, "aceptada"]] as const) {
    await store
      .paraEmpresa(A.orgId)
      .collection<{ id: string }>("equivalencias")
      .insert({ id, orgId: A.orgId, userId: a.session.user.id, field: "cliente.nombre", from: `MARCA-LEIDO-DE-A ${status}`, to: `MARCA-NUEVO-DE-A ${status}`, jobIds: [A.jobId], status, createdAt: ahora, updatedAt: ahora } as never);
  }

  const ctx: Ctx = { A, B, docx: await docxCon("COMPRAVENTA B") };
  const siembra: CtxSiembra = { ...ctx, app, store, sA: a.session, sB: b.session };
  const modulos = await cargarModulos();
  for (const m of modulos) await m.sembrar?.(siembra);
  const delModulo = modulos.flatMap((m) => m.casos ?? []).filter((c) => !casosBase.some((x) => x.clave === c.clave));
  return { app, store, h, ctx, siembra, cookieA: a.cookie, cookieB: b.cookie, modulos, casos: [...casosBase, ...delModulo], limpiar: async () => { await cerrar(); await fs.rm(tmp, { recursive: true, force: true }); } };
}

function marcadoresDeA(A: Datos): string[] {
  return [A.orgId, A.orgName, A.adminEmail, A.editorEmail, A.editorId, A.jobId, A.itemId, A.fileId, A.outputId, A.matrizId, A.cotejoId, A.correoId, A.enlaceId, "Asunto reservado de A", "MARCA-WORD-DE-A", "MARCA-MATRIZ-DE-A", "MARCA-CARPETA-DE-A", "Persona Inventada A", A.propuestaId, A.equivalenciaId, "MARCA-LEIDO-DE-A", "MARCA-NUEVO-DE-A"];
}

/** Texto completo de una respuesta; un zip se lee entrada por entrada (y los .docx de adentro) con pizzip */
async function textoDe(res: Response): Promise<string> {
  const buf = Buffer.from(await res.arrayBuffer());
  const tipo = res.headers.get("content-type") ?? "";
  // un .xlsx también es un zip: se abre para que las marcas de A se puedan ver
  if (!tipo.includes("zip") && !tipo.includes("spreadsheetml")) return buf.toString("utf8");
  const partes: string[] = [];
  const zip = new PizZip(buf);
  for (const nombre of Object.keys(zip.files)) {
    if (zip.files[nombre].dir) continue;
    const data = zip.file(nombre)!.asNodeBuffer();
    partes.push(nombre);
    if (nombre.endsWith(".docx")) partes.push(new PizZip(data).file("word/document.xml")?.asText() ?? "");
    else partes.push(data.toString("utf8"));
  }
  return partes.join("\n");
}

async function fotoDeA(m: Mundo): Promise<unknown> {
  const A = m.ctx.A;
  const col = <T extends { id: string }>(n: string) => m.store.collection<T>(n);
  const word = await m.app.templateDocx(m.siembra.sA, "escritura");
  const extras = [];
  for (const mod of m.modulos) extras.push(await mod.fotoA?.(m.siembra));
  return {
    org: await col("orgs").get(A.orgId),
    users: await col<{ id: string; orgId: string }>("users").find((u) => u.orgId === A.orgId),
    jobs: await col<{ id: string; orgId: string }>("jobs").find((j) => j.orgId === A.orgId),
    items: await col<{ id: string; orgId: string }>("catalog_items").find((i) => i.orgId === A.orgId),
    bitacora: await col<{ id: string; orgId: string }>("org_audit").find((e) => e.orgId === A.orgId),
    matrices: await m.store.paraEmpresa(A.orgId).collection<{ id: string }>("matrices").find(),
    correos: await m.store.paraEmpresa(A.orgId).collection<{ id: string }>("correos_entrada").find(),
    enlaces: await m.store.paraEmpresa(A.orgId).collection<{ id: string }>("enlaces_seguimiento").find(),
    carpeta: await m.store.paraEmpresa(A.orgId).collection<{ id: string }>("conexiones_carpeta").find(),
    equivalencias: await m.store.paraEmpresa(A.orgId).collection<{ id: string }>("equivalencias").find(),
    word: { custom: word.custom, base64: word.data.toString("base64") },
    extras,
  };
}

// ───────────── la matriz, con los dos stores ─────────────
const PUBLICAS_PERMITIDAS = [
  "GET health", "GET pack", "POST auth/login", "POST auth/register", "POST auth/logout",
  "POST auth/verify", "POST auth/forgot", "POST auth/reset", "GET auth/invitation/:token", "POST auth/invitation/:token/accept",
  "GET plans",
  "POST cobro/:proveedor/notificacion", "GET cobro/:proveedor/vuelta", "POST cobro/:proveedor/vuelta",
  // segundo factor (RF-51) e ingreso con Google (RF-50)
  "POST auth/login/totp", "GET auth/google", "GET auth/google/vuelta", "POST auth/google/cuenta",
  // contacto (RF-54)
  "POST contacto",
  // #66 RF-69: aviso del proveedor de correo, con su secreto en la ruta
  "POST entrada/correo/:secreto",
  // #66 RF-73: vista pública de un enlace de seguimiento (solo lee)
  "GET seguimiento/:token",
];

const CON_SESION = [
  "GET auth/me", "PATCH auth/profile", "GET stats", "GET team", "POST team", "POST team/:id/reset-link", "POST team/invitations/:id/resend", "DELETE team/invitations/:id", "POST auth/verify/resend", "PATCH team/:id", "DELETE team/:id",
  "GET org/export", "DELETE org", "GET audit", "GET settings", "PATCH settings", "GET templates", "GET templates/:id/docx", "PUT templates/:id/docx",
  "POST templates/:id/docx", "DELETE templates/:id/docx", "GET folder", "GET catalogs/:catalogo", "POST catalogs/:catalogo", "PATCH catalogs/:catalogo/:id",
  "PUT catalogs/:catalogo/:id", "DELETE catalogs/:catalogo/:id", "GET jobs", "POST jobs", "GET jobs/:id", "PATCH jobs/:id", "DELETE jobs/:id",
  "POST jobs/:id/files", "GET jobs/:id/files/:archivo", "GET jobs/:id/files/:archivo/text", "DELETE jobs/:id/files/:archivo", "PATCH jobs/:id/files/:archivo", "GET jobs/:id/folder",
  "POST jobs/:id/folder/import", "POST jobs/:id/process", "PATCH jobs/:id/fields", "POST jobs/:id/approve", "POST jobs/:id/regenerate",
  "POST jobs/:id/cancel", "POST jobs/:id/feedback", "POST jobs/:id/compare", "GET jobs/:id/outputs/:salida",
  "POST auth/totp/setup", "POST auth/totp/enable", "POST auth/totp/disable", "POST auth/totp/backup-codes", "DELETE team/:id/totp",
  "GET templates/:id/matrices", "POST templates/:id/matrices", "PATCH templates/:id/matrices/:matriz",
  "POST jobs/:id/closing/files", "POST jobs/:id/closing/process", "POST jobs/:id/closing/approve",
  "GET jobs/:id/compare/:cotejo/reply", "POST jobs/:id/compare/:cotejo/reply", "GET inbox", "POST inbox/:id/associate", "DELETE inbox/:id",
  "GET jobs/:id/plazos", "PUT jobs/:id/plazos", "GET plazos/proximos",
  "GET jobs/:id/seguimiento", "POST jobs/:id/seguimiento", "DELETE jobs/:id/seguimiento/:enlace",
  "GET jobs/export", "GET reports/monthly",
  "POST jobs/:id/outputs/:salida/folder", "GET carpeta", "POST carpeta/conectar", "GET carpeta/vuelta", "DELETE carpeta",
  "GET jobs/:id/send", "POST jobs/:id/send",
  "GET equivalences", "POST equivalences/:id/accept", "POST equivalences/:id/dismiss", "GET equivalences/accepted", "DELETE equivalences/:id",
];

async function cargarRutas(): Promise<RutaT[]> {
  const mod = (await import("../src/api/rutas")) as { RUTAS: RutaT[] };
  return mod.RUTAS;
}

const stores: Array<{ nombre: string; crear: () => Promise<{ store: Store; cerrar: () => Promise<void> }> }> = [
  {
    nombre: "FileStore",
    crear: async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "aislamiento-db-"));
      return { store: new FileStore(dir), cerrar: async () => void (await fs.rm(dir, { recursive: true, force: true })) };
    },
  },
  {
    nombre: "PostgresStore",
    crear: async () => {
      const db = await PGlite.create();
      return { store: new PostgresStore(db), cerrar: () => db.close() };
    },
  },
];

describe.each(stores)("aislamiento · $nombre", ({ crear }) => {
  let m: Mundo;
  beforeAll(async () => {
    vi.stubEnv("CORREO_ENTRADA_DOMINIO", "entrada.prueba");
    vi.stubEnv("CORREO_ENTRADA_SECRETO", "s".repeat(40));
    m = await armarMundo(crear);
  }, 120_000);
  afterAll(async () => {
    await m?.limpiar();
    vi.unstubAllEnvs();
  });

  it("C22 · el correo de A está sembrado y solo A lo lista", async () => {
    expect(m.ctx.A.correoId).not.toBe("cin_sin_sembrar");
    const deA = await llamar(m.h, "GET", "inbox", { cookie: m.cookieA });
    expect(await deA.text()).toContain(m.ctx.A.correoId);
    const deB = await llamar(m.h, "GET", "inbox", { cookie: m.cookieB });
    expect(deB.status).toBe(200);
    expect(await deB.text()).not.toContain(m.ctx.A.correoId);
  });

  it("C12 · el enlace de A está sembrado y solo A lo lista", async () => {
    expect(m.ctx.A.enlaceId).not.toBe("enl_sin_sembrar");
    const deA = await llamar(m.h, "GET", `jobs/${m.ctx.A.jobId}/seguimiento`, { cookie: m.cookieA });
    expect(deA.status).toBe(200);
    expect(await deA.text()).toContain(m.ctx.A.enlaceId);
  });

  it("RF-82 · C11 · A ve su equivalencia aceptada y B no", async () => {
    const deA = await llamar(m.h, "GET", "equivalences/accepted", { cookie: m.cookieA });
    expect(deA.status).toBe(200);
    expect(await deA.text()).toContain(m.ctx.A.equivalenciaId);
    const deB = await llamar(m.h, "GET", "equivalences/accepted", { cookie: m.cookieB });
    expect(deB.status).toBe(200);
    expect(await deB.text()).not.toContain(m.ctx.A.equivalenciaId);
  });

  it("C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista", async () => {
    const rutas = await cargarRutas();
    for (const r of rutas) {
      expect(["GET", "POST", "PATCH", "PUT", "DELETE"]).toContain(r.metodo);
      expect(typeof r.patron).toBe("string");
      expect(r.patron.startsWith("/")).toBe(false);
      expect(typeof r.sesion).toBe("boolean");
    }
    const claves = rutas.map(clave);
    expect(new Set(claves).size).toBe(claves.length);
    const publicas = rutas.filter((r) => !r.sesion).map(clave);
    for (const p of PUBLICAS_PERMITIDAS) expect(publicas).toContain(p);
    for (const k of CON_SESION) expect(rutas.find((r) => clave(r) === k)?.sesion, k).toBe(true);
    expect(publicasFueraDeLista(rutas, PUBLICAS_PERMITIDAS)).toEqual([]);
    expect(publicasFueraDeLista([...rutas, { metodo: "POST", patron: "nueva-publica", sesion: false }], PUBLICAS_PERMITIDAS)).toEqual(["POST nueva-publica"]);
    expect(publicasFueraDeLista([...rutas, { metodo: "GET", patron: "plataforma/x", sesion: false, operador: true }], PUBLICAS_PERMITIDAS)).toEqual([]);
  });

  it("C23 · rutas del segundo factor en la matriz", async () => {
    const rutas = await cargarRutas();
    const de = (k: string) => rutas.find((r) => clave(r) === k);
    expect(de("POST auth/login/totp")?.sesion).toBe(false);
    for (const k of ["POST auth/totp/setup", "POST auth/totp/enable", "POST auth/totp/disable", "POST auth/totp/backup-codes", "DELETE team/:id/totp"]) expect(de(k)?.sesion, k).toBe(true);
    const res = await llamar(m.h, "DELETE", `team/${m.ctx.A.editorId}/totp`, { cookie: m.cookieB });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "La persona no existe" });
  });

  it("C7 · la matriz de A está sembrada y solo A la lista", async () => {
    expect(m.ctx.A.matrizId).not.toBe("mtz_sin_sembrar");
    const deA = await llamar(m.h, "GET", "templates/con-matriz/matrices", { cookie: m.cookieA });
    expect(deA.status).toBe(200);
    expect(await deA.text()).toContain(m.ctx.A.matrizId);
  });

  it("C3 · una ruta fuera de RUTAS responde 404 Ruta no encontrada", async () => {
    for (const [metodo, ruta] of [
      ["POST", "stats"],
      ["GET", "settings/otra"],
      ["GET", `jobs/${m.ctx.B.jobId}/desconocido`],
    ]) {
      const res = await llamar(m.h, metodo, ruta, { cookie: m.cookieB });
      expect(res.status, `${metodo} ${ruta}`).toBe(404);
      expect(await res.text()).toBe('{"error":"Ruta no encontrada"}');
    }
  });

  it("C4 · una ruta con sesión sin caso hace fallar la matriz", async () => {
    const rutas = await cargarRutas();
    expect(rutasSinCaso(rutas, m.casos)).toEqual([]);
    expect(rutasSinCaso([...rutas, { metodo: "GET", patron: "nueva/:id", sesion: true }], m.casos)).toEqual(["GET nueva/:id"]);
    expect(rutasSinCaso([...rutas, { metodo: "GET", patron: "plataforma/x", sesion: true, operador: true }], m.casos)).toEqual([]);
  });

  it("C5 · toda ruta con sesión pide sesión", async () => {
    const rutas = (await cargarRutas()).filter((r) => r.sesion && !r.operador);
    expect(rutas.length).toBeGreaterThanOrEqual(CON_SESION.length);
    for (const r of rutas) {
      const res = await llamar(m.h, r.metodo, r.patron.replace(/:\w+/g, "x"));
      expect(res.status, clave(r)).toBe(401);
      expect(await res.text(), clave(r)).toBe('{"error":"Tu sesión terminó. Vuelve a entrar."}');
    }
  });

  it("C6 · B recibe 404 con cada id de A", async () => {
    const marcas = marcadoresDeA(m.ctx.A);
    const ajenos = m.casos.filter((c) => c.tipo === "ajeno");
    expect(ajenos.length).toBeGreaterThan(0);
    for (const c of ajenos) {
      const p = c.peticion(m.ctx);
      const [metodo] = c.clave.split(" ");
      const res = await llamar(m.h, metodo, p.path, { cookie: m.cookieB, body: p.body, form: p.form?.() });
      const texto = await textoDe(res);
      expect(res.status, `${c.clave}: ${texto}`).toBe(404);
      for (const marca of marcas) expect(texto.includes(marca), `${c.clave} deja ver «${marca}»`).toBe(false);
    }
  });

  it("C7 · ningún listado de B contiene datos de A", async () => {
    const marcas = marcadoresDeA(m.ctx.A);
    const lecturas = m.casos.filter((c) => c.lectura);
    expect(lecturas.length).toBeGreaterThan(0);
    for (const c of lecturas) {
      const p = c.peticion(m.ctx);
      const [metodo] = c.clave.split(" ");
      const res = await llamar(m.h, metodo, p.path, { cookie: m.cookieB });
      const texto = await textoDe(res);
      expect(res.status, `${c.clave}: ${texto.slice(0, 200)}`).toBeLessThan(400);
      for (const marca of marcas) expect(texto.includes(marca), `${c.clave} deja ver «${marca}»`).toBe(false);
      if (c.clave === "GET templates/:id/docx") expect(res.headers.get("X-Template-Custom")).toBe("false");
      if (c.clave === "GET stats") expect((JSON.parse(texto) as { total: number }).total).toBe((await m.app.listJobs(m.siembra.sB)).total);
    }
    // gemelo de presencia: los datos propios de B sí aparecen
    const jobs = await (await llamar(m.h, "GET", "jobs", { cookie: m.cookieB })).text();
    expect(jobs).toContain(m.ctx.B.jobId);
  });

  it("C8 · A queda igual después de la matriz", async () => {
    const antes = await fotoDeA(m);
    expect(JSON.stringify(antes)).toContain(m.ctx.A.jobId); // la foto no está vacía
    const orden = [...m.casos.filter((c) => !c.ultimo), ...m.casos.filter((c) => c.ultimo)];
    for (const c of orden) {
      const p = c.peticion(m.ctx);
      const [metodo] = c.clave.split(" ");
      const res = await llamar(m.h, metodo, p.path, { cookie: m.cookieB, body: p.body, form: p.form?.() });
      await res.arrayBuffer();
      if (c.tipo === "ajeno") expect(res.status, c.clave).toBe(404);
    }
    expect(await fotoDeA(m)).toEqual(antes);
  });

  it("C9 · la lista blanca detecta store.collection fuera de datos", () => {
    const v = (ruta: string, texto: string) => aperturasFueraDeDatos([{ ruta, texto }]);
    expect(v("capabase_core/src/engine/x.ts", 'this.store.collection<Job>("jobs")')).toEqual(["capabase_core/src/engine/x.ts:1"]);
    expect(v("capabase_core/src/datos/x.ts", 'this.store.collection<Job>("jobs")')).toEqual([]);
    expect(v("capabase_core/src/engine/x.ts", 'this.store.paraEmpresa(s.org.id).collection<Job>("jobs")')).toEqual([]);
    expect(v("capabase_core/src/avisos/x.ts", 'this.store\n      .paraEmpresa(orgId)\n      .collection("avisos")')).toEqual([]);
    expect(v("capabase_core/src/engine/x.ts", 'const c = this.store.paraEmpresa(orgId);\nc.collection("jobs")')).toEqual(["capabase_core/src/engine/x.ts:2"]);
    expect(v("capabase_core/src/engine/x.ts", 'this.store.collection<Org>("orgs")')).toEqual([]);
    expect(v("capabase_core/src/cuentas/x.ts", 'this.store.collection("tokens")')).toEqual([]);
    expect(v("capabase_core/src/plataforma/x.ts", 'this.store.collection("cobros")')).toEqual(["capabase_core/src/plataforma/x.ts:1"]);
    expect(v("capabase_core/src/datos/cobros.ts", 'this.store.collection("cobros")')).toEqual([]);
    expect(v("capabase_core/src/engine/x.ts", "this.store.collection(nombre)")).toEqual(["capabase_core/src/engine/x.ts:1"]);
  });

  it("C10 · ninguna colección por empresa se abre fuera de datos", async () => {
    const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
    const src = path.join(raiz, "capabase_core", "src");
    const archivos: Array<{ ruta: string; texto: string }> = [];
    for (const rel of await fs.readdir(src, { recursive: true })) {
      if (!rel.endsWith(".ts")) continue;
      archivos.push({ ruta: `capabase_core/src/${rel.split(path.sep).join("/")}`, texto: await fs.readFile(path.join(src, rel), "utf8") });
    }
    expect(archivos.length).toBeGreaterThan(5);
    expect(aperturasFueraDeDatos(archivos)).toEqual([]);
  });
});
