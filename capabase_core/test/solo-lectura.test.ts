/**
 * RF-13 · solo lectura en cuenta suspendida (402 `cuenta_suspendida`). Datos inventados; el correo es un doble de
 * `Correo.enviar`, nunca red ni orquestador (`LocalGateway`). C8, C9 y C10 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { hashPassword } from "../src/auth/auth";
import type { Pack, Session } from "../src/types";

const TEXTO = "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.";
const CUERPO_402 = { error: TEXTO, code: "cuenta_suspendida" };
const ORG = "Empresa Prueba";
const ARCHIVO = "Nombre: Persona Inventada";

let tplPath = "";

function packPrueba(): Pack {
  // #66 RF-69: `inbound` enciende las rutas de `inbox` (con las dos variables, ver `armarE`)
  return {
    id: "solo-lectura",
    name: "Pack de solo lectura",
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
        get docxPath() {
          return tplPath;
        },
        fileName: () => "Escritura de prueba",
      },
    ],
    compare: [{ id: "vb", name: "Visto bueno", fields: ["cliente.nombre"], approvalText: "Se da visto bueno." }],
    ...{ inbound: { compareId: "vb", templates: ["escritura"], senderCatalog: "proyectos", senderField: "nombre", matchFields: ["cliente.nombre"], reviewPath: "/x/{id}" } },
  };
}

async function docxCon(texto: string): Promise<Buffer> {
  const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(`${texto} {cliente.nombre}`)] })] }] });
  return Packer.toBuffer(doc);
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
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));
const form = (campo: string, nombre: string, contenido: string | Uint8Array, extra: Record<string, string> = {}) => () => {
  const f = new FormData();
  f.append(campo, new File([contenido as BlobPart], nombre));
  for (const [k, v] of Object.entries(extra)) f.append(k, v);
  return f;
};

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    if (Date.now() - t0 > 20_000) throw new Error(`timeout esperando ${estados} (estado ${j.status}, error ${j.error})`);
    await esperaReal(50);
  }
}

const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllEnvs();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

/** Partida común «E» de la spec */
async function armarE() {
  vi.stubEnv("CORREO_ENTRADA_DOMINIO", "entrada.prueba");
  vi.stubEnv("CORREO_ENTRADA_SECRETO", "s".repeat(40));
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "solo-lectura-"));
  carpetas.push(tmp);
  tplPath = path.join(tmp, "plantilla.docx");
  await fs.writeFile(tplPath, await docxCon("COMPRAVENTA"));
  const llamadas: unknown[] = [];
  const correo = {
    proveedor: "consola" as const,
    enviar: async (m: unknown) => {
      llamadas.push(m);
    },
  };
  const store = new MemoryStore();
  const app = new Capabase({ pack: packPrueba(), dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);

  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: ORG, name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const cuerpoReg = await reg.json();
  const oid = cuerpoReg.org.id as string;
  const adminId = cuerpoReg.user.id as string;
  const cookie = cookieDe(reg);
  await store.collection<any>("users").update(adminId, (u) => {
    u.correoVerificado = true;
  });
  await store.collection<any>("users").insert({ id: "usr_editor", orgId: oid, email: "editor@prueba.test", name: "Editor Prueba", role: "editor", passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() } as never);

  const inv = await llamar(h, "POST", "team", { cookie, body: { email: "pendiente@prueba.test", role: "lector" } });
  expect(inv.status).toBe(201);
  const { invitaciones } = await (await llamar(h, "GET", "team", { cookie })).json();
  const invId = invitaciones.find((i: { email: string }) => i.email === "pendiente@prueba.test").id as string;

  const { session } = await app.login("admin@prueba.test", "secreta123");
  const item = (await app.listCatalog(session, "proyectos"))[0];
  let job = await app.createJob(session, { templateId: "escritura", name: "Trabajo E" });
  ({ job } = await app.addFiles(session, job.id, [{ name: "ficha.txt", data: Buffer.from(ARCHIVO) }]));
  await app.process(session, job.id);
  job = await esperar(app, session, job.id, ["generada", "error_extraccion", "error_generacion"]);
  expect(job.status).toBe("generada");
  await app.setTemplateDocx(session, "escritura", await docxCon("MARCA-WORD-PROPIA"));
  await esperaReal(100); // los correos de verificación e invitación del armado no son de esta prueba
  llamadas.length = 0;

  const ids = { oid, jobId: job.id, fileId: job.files[0].id, outputId: job.outputs[0].id, itemId: item.id, editorId: "usr_editor", invId };
  const subs = store.paraEmpresa(oid).collection<any>("suscripciones");
  const fijar = async (estado: string, suspendidaPor?: string) => {
    const lista = await subs.find();
    expect(lista, "la suscripción de la empresa").toHaveLength(1);
    await subs.update(lista[0].id, (x) => {
      x.estado = estado;
      if (suspendidaPor) x.suspendidaPor = suspendidaPor;
      else delete x.suspendidaPor;
    });
  };
  const suspender = () => fijar("suspendida", "operador");
  const entrar = async (email: string, password: string) => {
    const res = await llamar(h, "POST", "auth/login", { body: { email, password } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  };
  const foto = async () => ({
    users: await store.collection<any>("users").find({ orgId: oid }),
    jobs: await store.paraEmpresa(oid).collection<any>("jobs").find(),
    items: await store.paraEmpresa(oid).collection<any>("catalog_items").find(),
    invitaciones: (await (await llamar(h, "GET", "team", { cookie })).json()).invitaciones,
    word: Buffer.from(await (await llamar(h, "GET", "templates/escritura/docx", { cookie })).arrayBuffer()).toString("base64"),
  });
  const contar = async () => ({ jobs: (await store.paraEmpresa(oid).collection<any>("jobs").find()).length, items: (await store.paraEmpresa(oid).collection<any>("catalog_items").find()).length });
  return { app, store, h, cookie, session, ids, llamadas, suspender, fijar, entrar, foto, contar };
}

type MundoE = Awaited<ReturnType<typeof armarE>>;

/** Mutaciones de los cuatro grupos, con los ids de E y un cuerpo válido (o el formulario con un `.docx`) */
function peticiones(m: MundoE, docx: Buffer): Record<string, { ruta: string; body?: unknown; form?: () => FormData }> {
  const { jobId, fileId, itemId, editorId, invId } = m.ids;
  return {
    "POST jobs": { ruta: "jobs", body: { templateId: "escritura", name: "Trabajo nuevo" } },
    "PATCH jobs/:id": { ruta: `jobs/${jobId}`, body: { name: "Tomado" } },
    "DELETE jobs/:id": { ruta: `jobs/${jobId}` },
    "POST jobs/:id/files": { ruta: `jobs/${jobId}/files`, form: form("files", "otro.txt", "texto inventado") },
    "DELETE jobs/:id/files/:archivo": { ruta: `jobs/${jobId}/files/${fileId}` },
    "PATCH jobs/:id/files/:archivo": { ruta: `jobs/${jobId}/files/${fileId}`, body: { documentType: "ode" } },
    "POST jobs/:id/files/:archivo/confirm-identity": { ruta: `jobs/${jobId}/files/${fileId}/confirm-identity`, body: { reason: "Motivo de prueba" } },
    "POST jobs/:id/folder/import": { ruta: `jobs/${jobId}/folder/import`, body: { paths: ["ficha.txt"] } },
    "POST jobs/:id/process": { ruta: `jobs/${jobId}/process`, body: {} },
    "PATCH jobs/:id/fields": { ruta: `jobs/${jobId}/fields`, body: { changes: { "cliente.nombre": { value: "Tomado" } } } },
    "POST jobs/:id/approve": { ruta: `jobs/${jobId}/approve`, body: {} },
    "POST jobs/:id/regenerate": { ruta: `jobs/${jobId}/regenerate`, body: {} },
    "POST jobs/:id/cancel": { ruta: `jobs/${jobId}/cancel`, body: {} },
    "POST jobs/:id/feedback": { ruta: `jobs/${jobId}/feedback`, body: { rating: "down", comment: "intruso" } },
    "POST jobs/:id/closing/files": { ruta: `jobs/${jobId}/closing/files`, form: form("files", "registro.txt", "texto inventado") },
    "POST jobs/:id/closing/process": { ruta: `jobs/${jobId}/closing/process`, body: {} },
    "POST jobs/:id/closing/approve": { ruta: `jobs/${jobId}/closing/approve`, body: {} },
    "POST jobs/:id/compare": { ruta: `jobs/${jobId}/compare`, form: form("file", "borrador.txt", ARCHIVO, { configId: "vb" }) },
    "POST catalogs/:catalogo": { ruta: "catalogs/proyectos", body: { nombre: "Proyecto nuevo" } },
    "PATCH catalogs/:catalogo/:id": { ruta: `catalogs/proyectos/${itemId}`, body: { nombre: "Tomado" } },
    "PUT catalogs/:catalogo/:id": { ruta: `catalogs/proyectos/${itemId}`, body: { nombre: "Tomado" } },
    "DELETE catalogs/:catalogo/:id": { ruta: `catalogs/proyectos/${itemId}` },
    "PUT templates/:id/docx": { ruta: "templates/escritura/docx", form: form("file", "plantilla.docx", new Uint8Array(docx)) },
    "POST templates/:id/docx": { ruta: "templates/escritura/docx", form: form("file", "plantilla.docx", new Uint8Array(docx)) },
    "DELETE templates/:id/docx": { ruta: "templates/escritura/docx" },
    "POST templates/:id/matrices": { ruta: "templates/escritura/matrices", form: form("file", "matriz.docx", new Uint8Array(docx), { proyectos: itemId }) },
    "PATCH templates/:id/matrices/:matriz": { ruta: "templates/escritura/matrices/mtz_inventada", body: { status: "vigente" } },
    "POST templates/:id/intake": { ruta: "templates/escritura/intake", form: form("file", "orden.txt", ARCHIVO) },
    "POST team": { ruta: "team", body: { email: "nuevo@prueba.test", role: "lector" } },
    "PATCH team/:id": { ruta: `team/${editorId}`, body: { role: "lector" } },
    "POST team/:id/reset-link": { ruta: `team/${editorId}/reset-link`, body: {} },
    "POST team/invitations/:id/resend": { ruta: `team/invitations/${invId}/resend`, body: {} },
    // #66 RF-72 · C5
    "PUT jobs/:id/plazos": { ruta: `jobs/${jobId}/plazos`, body: { plazos: [] } },
    // #66 RF-69 · C23 y RF-70 · C22: la cuenta suspendida se mira antes de buscar el correo o el cotejo
    "POST inbox/:id/associate": { ruta: "inbox/cin_inventado/associate", body: { jobId } },
    "DELETE inbox/:id": { ruta: "inbox/cin_inventado" },
    "POST jobs/:id/compare/:cotejo/reply": { ruta: `jobs/${jobId}/compare/cmp_inventado/reply`, body: { texto: "Texto inventado.", tipo: "conforme" } },
    // #66 RF-73 · C22: crear y anular un enlace de seguimiento
    "POST jobs/:id/seguimiento": { ruta: `jobs/${jobId}/seguimiento`, body: {} },
    "DELETE jobs/:id/seguimiento/:enlace": { ruta: `jobs/${jobId}/seguimiento/enl_inventado` },
    // #67 RF-76 · C8: volver a guardar en la carpeta
    "POST jobs/:id/outputs/:salida/folder": { ruta: `jobs/${jobId}/outputs/${m.ids.outputId}/folder`, body: {} },
    // #67 RF-81 · C19: enviar el documento generado
    "POST jobs/:id/send": { ruta: `jobs/${jobId}/send`, body: { destinoId: itemId, texto: "Texto inventado." } },
    // #67 RF-82 · C12: aceptar, descartar y quitar una equivalencia
    "POST equivalences/:id/accept": { ruta: "equivalences/eqv_inventada/accept" },
    "POST equivalences/:id/dismiss": { ruta: "equivalences/eqv_inventada/dismiss" },
    "DELETE equivalences/:id": { ruta: "equivalences/eqv_inventada" },
  };
}

// #64 RF-51 · S5: quitar el segundo factor de otra persona sigue con la cuenta suspendida, como quitar personas
const EXCEPTUADAS = ["DELETE team/:id", "DELETE team/invitations/:id", "DELETE team/:id/totp"];
const GRUPOS = ["jobs", "catalogs", "templates", "team", "inbox", "equivalences"];

describe("RF-13 · solo lectura en cuenta suspendida", () => {
  it("C1 · C8 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402", async () => {
    const m = await armarE();
    await m.suspender();
    const docx = await docxCon("COMPRAVENTA B");
    const lista = RUTAS.filter((r) => r.sesion && !r.operador && r.metodo !== "GET" && GRUPOS.includes(r.patron.split("/")[0]) && !EXCEPTUADAS.includes(`${r.metodo} ${r.patron}`));
    const claves = lista.map((r) => `${r.metodo} ${r.patron}`);
    const tabla = peticiones(m, docx);
    // la lista llamada incluye las 43 rutas (1 de #67 RF-81 · C19, 3 de #67 RF-82 · C12, 1 de #67 RF-76 · C8, 2 de #66 RF-73 · C22, 1 de #66 RF-72 · C5, 2 de #66 RF-69 · C23, 1 de #66 RF-70 · C22, 3 del cierre de #66 RF-71, 24 de RF-13, 2 de RF-58 · C8, 1 de RF-63 · C11, 1 de RF-64 y 1 de RF-66 · C7); una sin ids ni cuerpo hace fallar la prueba
    expect(claves.sort()).toEqual(Object.keys(tabla).sort());
    expect(claves).toHaveLength(43);

    const antes = await m.foto();
    const fallas: string[] = [];
    for (const r of lista) {
      const clave = `${r.metodo} ${r.patron}`;
      const p = tabla[clave];
      const res = await llamar(m.h, r.metodo, p.ruta, { cookie: m.cookie, body: p.body, form: p.form?.() });
      const cuerpo = await res.json().catch(() => null);
      if (res.status !== 402 || JSON.stringify(cuerpo) !== JSON.stringify(CUERPO_402)) fallas.push(`${clave} → ${res.status} ${JSON.stringify(cuerpo).slice(0, 60)}`);
    }
    expect(fallas).toEqual([]);
    expect(await m.foto()).toEqual(antes);
    expect(antes.jobs).toHaveLength(1); // gemelo de presencia: la foto no es de una empresa vacía
    await esperaReal(100);
    expect(m.llamadas).toHaveLength(0);
  }, 60_000);

  it("RF-81 · C19 · RF-82 · C12 · las mutaciones nuevas están entre las de solo lectura", () => {
    const claves = RUTAS.filter((r) => r.sesion && !r.operador && r.metodo !== "GET" && GRUPOS.includes(r.patron.split("/")[0]!)).map((r) => `${r.metodo} ${r.patron}`);
    expect(claves).toEqual(expect.arrayContaining(["POST jobs/:id/send", "POST equivalences/:id/accept", "POST equivalences/:id/dismiss", "DELETE equivalences/:id"]));
  });

  it("C2 · el editor también recibe 402", async () => {
    const m = await armarE();
    await m.suspender();
    const cookie = await m.entrar("editor@prueba.test", "secreta456");
    const trabajo = await llamar(m.h, "POST", "jobs", { cookie, body: { templateId: "escritura" } });
    const item = await llamar(m.h, "POST", "catalogs/proyectos", { cookie, body: { nombre: "Proyecto del editor" } });
    expect(trabajo.status).toBe(402);
    expect(await trabajo.json()).toEqual(CUERPO_402);
    expect(item.status).toBe(402);
    expect(await item.json()).toEqual(CUERPO_402);
    expect(await m.contar()).toEqual({ jobs: 1, items: 1 });
  }, 30_000);

  it("C3 · cuenta suspendida: ver, descargar y exportar siguen", async () => {
    const m = await armarE();
    await m.suspender();
    const { jobId, fileId, outputId } = m.ids;
    const rutas = [
      "jobs",
      `jobs/${jobId}`,
      `jobs/${jobId}/files/${fileId}?download=1`,
      `jobs/${jobId}/outputs/${outputId}?format=docx&download=1`,
      "org/export",
      "catalogs/proyectos",
      "templates",
      "templates/escritura/docx",
      "team",
      "settings",
      "account",
      "plans",
    ];
    const respuestas: Record<string, Response> = {};
    const fallas: string[] = [];
    for (const r of rutas) {
      const res = await llamar(m.h, "GET", r, { cookie: m.cookie });
      respuestas[r] = res;
      if (res.status !== 200) fallas.push(`GET ${r} → ${res.status}`);
    }
    expect(fallas).toEqual([]);
    expect(Buffer.from(await respuestas[`jobs/${jobId}/files/${fileId}?download=1`].arrayBuffer()).toString("utf8")).toBe(ARCHIVO);
    expect((await respuestas[`jobs/${jobId}/outputs/${outputId}?format=docx&download=1`].arrayBuffer()).byteLength).toBeGreaterThan(0);
    expect(respuestas["org/export"].headers.get("content-type")).toContain("application/zip");
    expect((await respuestas.account.json()).estado).toBe("suspendida");
  }, 30_000);

  it("C4 · ajustes, perfil, avisos y quitar personas siguen", async () => {
    const m = await armarE();
    await m.suspender();
    const { invId, editorId } = m.ids;
    const llamadas: Array<[string, string, unknown?]> = [
      ["PATCH", "settings", { orgName: "Empresa Prueba Dos" }],
      ["PATCH", "auth/profile", { name: "Admin Prueba" }],
      ["PUT", "notifications/preferences", { correo: { trabajo_listo: false } }],
      ["DELETE", `team/invitations/${invId}`],
      ["DELETE", `team/${editorId}`],
    ];
    for (const [metodo, ruta, body] of llamadas) {
      const res = await llamar(m.h, metodo, ruta, { cookie: m.cookie, body });
      const cuerpo = await res.json();
      expect(res.status, `${metodo} ${ruta}`).toBe(200);
      expect(cuerpo.code, `${metodo} ${ruta}`).not.toBe("cuenta_suspendida");
    }
    const ajustes = await (await llamar(m.h, "GET", "settings", { cookie: m.cookie })).json();
    expect(ajustes.name).toBe("Empresa Prueba Dos");
    const equipo = await (await llamar(m.h, "GET", "team", { cookie: m.cookie })).json();
    expect(equipo.miembros.some((p: { email: string }) => p.email === "editor@prueba.test")).toBe(false);
    expect(equipo.miembros.some((p: { email: string }) => p.email === "admin@prueba.test")).toBe(true);
    expect(equipo.invitaciones.some((i: { email: string }) => i.email === "pendiente@prueba.test")).toBe(false);
  }, 30_000);

  it("C5 · dar de baja la empresa sigue disponible", async () => {
    const m = await armarE();
    await m.suspender();
    expect(await m.store.collection<any>("orgs").get(m.ids.oid)).toBeDefined();
    const res = await llamar(m.h, "DELETE", "org", { cookie: m.cookie, body: { confirmacion: ORG } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(await m.store.collection<any>("orgs").get(m.ids.oid)).toBeUndefined();
  }, 30_000);

  it("C6 · solo el estado suspendida bloquea y se lee en cada mutación", async () => {
    const m = await armarE();
    for (const estado of ["prueba", "activa", "pago_pendiente"]) {
      await m.fijar(estado);
      const trabajo = await llamar(m.h, "POST", "jobs", { cookie: m.cookie, body: { templateId: "escritura" } });
      const item = await llamar(m.h, "POST", "catalogs/proyectos", { cookie: m.cookie, body: { nombre: `Proyecto ${estado}` } });
      expect(trabajo.status, estado).toBe(201);
      expect(item.status, estado).toBe(201);
    }
    await m.suspender();
    const bloqueado = await llamar(m.h, "POST", "jobs", { cookie: m.cookie, body: { templateId: "escritura" } });
    expect(bloqueado.status).toBe(402);
    expect(await bloqueado.json()).toEqual(CUERPO_402);
    await m.fijar("activa");
    const libre = await llamar(m.h, "POST", "jobs", { cookie: m.cookie, body: { templateId: "escritura" } });
    expect(libre.status).toBe(201);
  }, 30_000);

  it("C7 · la regla está en el motor, no en el handler", async () => {
    const m = await armarE();
    await m.suspender();
    const { session } = await m.app.login("admin@prueba.test", "secreta123");
    const motor = { status: 402, code: "cuenta_suspendida", message: TEXTO };
    await expect(m.app.createJob(session, { templateId: "escritura" })).rejects.toMatchObject(motor);
    await expect(m.app.createCatalogItem(session, "proyectos", { nombre: "Proyecto directo" })).rejects.toMatchObject(motor);
    expect(await m.contar()).toEqual({ jobs: 1, items: 1 });
  }, 30_000);
});
