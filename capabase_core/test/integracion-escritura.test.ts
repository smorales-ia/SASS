/**
 * Tarea 65 · INT-1 · integración de la tanda «escritura con matrices por mutuaria» en el núcleo (C1 a C5). Pack de prueba
 * sin términos de un rubro y datos inventados (RO-86); base MemoryStore, archivos en una carpeta temporal y
 * `LocalGateway` (sin IA): nunca red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { hashPassword } from "../src/auth/auth";
import type { FieldDef, Job, Pack, Session } from "../src/types";

// ───────────── pack de prueba (el de RF-64 §5 más dos mantenedores y una plantilla con matrices) ─────────────
const ESTADOS = ["Soltero(a)", "Casado(a)"];
const conSegundo = { key: "cliente2.tiene", equals: "true" };
const campos: FieldDef[] = [
  { key: "cliente.nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
  { key: "cliente.rut", label: "RUT", type: "rut", aliases: ["RUT"] },
  { key: "fiador.rut", label: "RUT fiador", type: "rut", aliases: ["RUT fiador"] },
  { key: "precio", label: "Precio", type: "money", unit: "UF", decimals: 2, aliases: ["Precio"] },
  { key: "tasa", label: "Tasa", type: "percent", aliases: ["Tasa"] },
  { key: "estadoCivil", label: "Estado civil", type: "enum", options: ESTADOS, aliases: ["Estado civil"] },
  { key: "cliente2.tiene", label: "¿Hay segundo cliente?", type: "boolean", defaultValue: "false" },
  { key: "cliente2.nombre", label: "Nombre del segundo cliente", type: "text", showIf: conSegundo },
  { key: "cliente2.rut", label: "RUT del segundo cliente", type: "rut", showIf: conSegundo },
  { key: "cliente2.estadoCivil", label: "Estado civil del segundo cliente", type: "enum", options: ESTADOS, showIf: conSegundo },
];
const DOS = ["orden", "resumen"];
const NOMBRES: Record<string, string> = { orden: "Orden de prueba", resumen: "Resumen de prueba", certificado: "Certificado de prueba", otro: "Otro de prueba" };

const pack: Pack = {
  id: "integracion",
  name: "Pack de integración",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: Object.entries(NOMBRES).map(([id, name]) => ({ id, name, keywords: [id] })),
  fields: campos,
  crossCheck: {
    fields: [
      { key: "cliente.nombre", documentTypes: DOS },
      { key: "cliente.rut", documentTypes: DOS },
      { key: "precio", documentTypes: DOS },
      { key: "tasa", documentTypes: DOS },
      { key: "estadoCivil", documentTypes: ["orden", "certificado"] },
    ],
    identityField: "cliente.rut",
    people: [{ identityField: "cliente2.rut", fields: { "cliente.rut": "cliente2.rut", "cliente.nombre": "cliente2.nombre", estadoCivil: "cliente2.estadoCivil" } }],
  },
  catalogs: [
    {
      id: "emisores",
      name: "Emisores",
      singular: "Emisor",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Nombre", type: "text", required: true },
        { key: "rut", label: "RUT", type: "rut" },
      ],
      seed: [{ nombre: "Emisor Uno", rut: "76.543.210-3" }],
    },
    { id: "lugares", name: "Lugares", singular: "Lugar", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }], seed: [{ nombre: "Lugar Uno" }] },
  ],
  templates: [
    {
      id: "doc",
      name: "Documento de prueba",
      description: "Plantilla fija",
      category: "Documentos",
      mode: "fixed",
      review: "required",
      fields: campos.map((f) => f.key),
      requires: [
        { catalog: "emisores", label: "Emisor" },
        { catalog: "lugares", label: "Lugar" },
      ],
      matrixBy: { catalog: "emisores", optionalCatalog: "lugares" },
      intake: { titleField: "cliente.nombre", groupField: "cliente.rut" },
      renderBlocks: () => [{ type: "paragraph", text: "Documento de prueba" }] as never,
      fileName: () => "Documento de prueba",
    },
  ],
};

// ───────────── mundo ─────────────
const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

type Handlers = ReturnType<typeof createHandlers>;
const ORIGEN = "http://localhost";

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData } = {}) {
  const req = new Request(`${ORIGEN}/api/${ruta}`, {
    method: metodo,
    headers: { origin: ORIGEN, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "integracion-escritura-"));
  carpetas.push(tmp);
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);

  const entrar = async (email: string) => {
    const { token, session } = await app.login(email, "secreta123");
    return { session: session as Session, cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` };
  };
  const empresa = async (orgName: string, adminEmail: string, otros: Array<[string, "editor" | "lector"]>) => {
    await app.register({ orgName, name: "Admin Prueba", email: adminEmail, password: "secreta123" });
    const [admin] = await store.collection<any>("users").find({ email: adminEmail });
    await store.collection<any>("users").update(admin.id, (u) => void (u.correoVerificado = true));
    for (const [email, role] of otros) {
      await store.collection<any>("users").insert({ id: `usr_${email}`, orgId: admin.orgId, email, name: "Persona Prueba", role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    }
    return admin.orgId as string;
  };
  await empresa("Empresa Prueba", "admin@prueba.test", [["editor@prueba.test", "editor"], ["lector@prueba.test", "lector"]]);
  await empresa("Otra Prueba", "admin-b@prueba.test", [["editor-b@prueba.test", "editor"]]);
  const admin = await entrar("admin@prueba.test");
  const editor = await entrar("editor@prueba.test");
  const lector = await entrar("lector@prueba.test");
  const adminB = await entrar("admin-b@prueba.test");
  const editorB = await entrar("editor-b@prueba.test");
  const [emisor] = await app.listCatalog(admin.session, "emisores");
  const [lugar] = await app.listCatalog(admin.session, "lugares");

  const crear = (nombre: string) => app.createJob(editor.session, { templateId: "doc", name: nombre, selections: { emisores: emisor.id, lugares: lugar.id } });
  const conArchivos = async (archivos: Array<[string, string]>, nombre = "Trabajo de prueba") => {
    const job = await crear(nombre);
    const r = await app.addFiles(editor.session, job.id, archivos.map(([name, texto]) => ({ name, data: Buffer.from(texto) })));
    expect(r.rejected).toEqual([]);
    return r.job;
  };
  return { app, h, admin, editor, lector, adminB, editorB, emisor, crear, conArchivos };
}

async function esperar(app: Capabase, s: Session, id: string, estados: string[] = ["pendiente_revision", "error_extraccion"]) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    if (Date.now() - t0 > 20_000) throw new Error(`timeout (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 30));
  }
}
async function leer(app: Capabase, s: Session, id: string): Promise<Job> {
  await app.process(s, id);
  const j = await esperar(app, s, id);
  expect(j.status, j.error).toBe("pendiente_revision");
  return j;
}
const porNombre = (job: Job, nombre: string) => {
  const f = job.files.find((x) => x.name === nombre);
  expect(f, nombre).toBeDefined();
  return f!;
};
const cruces = (job: Job) => job.issues.filter((i) => i.code === "cruce");

async function wordCon(texto: string): Promise<Buffer> {
  return Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(texto)] })] }] }));
}

/** PDF de tres páginas; la segunda sin texto */
function pdfTresPaginas(): Promise<Buffer> {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ autoFirstPage: false });
    const trozos: Buffer[] = [];
    doc.on("data", (c: Buffer) => trozos.push(c));
    doc.on("end", () => resolve(Buffer.concat(trozos)));
    const pagina = (primera: string) => {
      doc.addPage();
      doc.text(primera);
      for (let i = 0; i < 3; i++) doc.text("Texto de relleno inventado para esta prueba.");
    };
    pagina("Nombre: Ana Prueba");
    doc.addPage();
    pagina("Precio: 2.400,00 UF");
    doc.end();
  });
}

describe("INT-1 · escritura con matrices · núcleo", () => {
  it("C1 · el tipo corregido a mano entra al cruce de documentos", async () => {
    const m = await mundo();
    const job = await m.conArchivos([
      ["orden.txt", "Orden\nPrecio: 2.400,00 UF"],
      ["notas.txt", "Precio: 2.450,00 UF"],
    ]);
    const antes = await leer(m.app, m.editor.session, job.id);
    expect(antes.crossChecks).toEqual([]);
    expect(cruces(antes)).toEqual([]);

    const notas = porNombre(antes, "notas.txt");
    const patch = await llamar(m.h, "PATCH", `jobs/${job.id}/files/${notas.id}`, { cookie: m.editor.cookie, body: { documentType: "resumen" } });
    expect(patch.status).toBe(200);
    const relee = await llamar(m.h, "POST", `jobs/${job.id}/process`, { cookie: m.editor.cookie, body: {} });
    expect(relee.status).toBeLessThan(300);
    const despues = await esperar(m.app, m.editor.session, job.id);

    expect(porNombre(despues, "notas.txt")).toMatchObject({ documentType: "resumen", documentTypeManual: true });
    expect(despues.crossChecks).toHaveLength(1);
    expect(despues.crossChecks![0].field).toBe("precio");
    expect(despues.crossChecks![0].values.map((v) => [v.fileName, v.value])).toEqual([
      ["orden.txt", "2400"],
      ["notas.txt", "2450"],
    ]);
    expect(cruces(despues)).toEqual([expect.objectContaining({ level: "error", code: "cruce", field: "precio" })]);
    const corregido = despues.audit.findIndex((e) => e.action === "tipo de archivo corregido");
    expect(despues.audit[corregido]?.detail).toBe("notas.txt: Resumen de prueba");
    expect(despues.audit.slice(corregido + 1).map((e) => e.action)).toContain("proceso iniciado");
  }, 60_000);

  it("C2 · cruce y nivel usan la misma igualdad", async () => {
    const m = await mundo();
    const orden: [string, string] = ["orden.txt", "Precio: 2.400 UF\nNombre: MARÍA PÉREZ SOTO\nRUT: 12.345.678-5\nTasa: 4,5%"];
    const resumen = (precio: string): [string, string] => ["resumen.txt", `Precio: ${precio} UF\nNombre: María  Pérez Soto\nRUT: 12345678-5\nTasa: 4,50%`];

    const a = await leer(m.app, m.editor.session, (await m.conArchivos([orden, resumen("2.400,00")], "Iguales")).id);
    expect(a.crossChecks).toEqual([]);
    for (const k of ["precio", "cliente.nombre", "cliente.rut", "tasa"]) expect(a.fields[k]?.level, k).toBe("alto");

    const b = await leer(m.app, m.editor.session, (await m.conArchivos([orden, resumen("2.450,00")], "Distintos")).id);
    expect(b.crossChecks?.map((c) => c.field)).toEqual(["precio"]);
    expect(b.fields.precio.level).toBe("medio");
    expect(b.fields["cliente.rut"].level).toBe("alto");
    expect(cruces(b)).toHaveLength(1);

    const res = await llamar(m.h, "PATCH", `jobs/${b.id}/fields`, { cookie: m.editor.cookie, body: { changes: { precio: { value: "2450" } } } });
    expect(res.status).toBe(200);
    const elegido = await m.app.getJob(m.editor.session, b.id);
    expect(elegido.fields.precio).toMatchObject({ value: "2450", origin: "user" });
    expect(elegido.crossChecks?.find((c) => c.field === "precio")?.chosen).toMatchObject({ value: "2450", by: "editor@prueba.test" });
    expect(cruces(elegido)).toEqual([]);
  }, 60_000);

  it("C3 · la página sin leer y la página del dato salen del mismo PDF", async () => {
    const m = await mundo();
    const job = await m.crear("Informe en PDF");
    const form = new FormData();
    form.append("files", new File([new Uint8Array(await pdfTresPaginas())], "informe.pdf"));
    const subida = await llamar(m.h, "POST", `jobs/${job.id}/files`, { cookie: m.editor.cookie, form });
    expect(subida.status).toBe(200);
    expect((await subida.json()).rejected).toEqual([]);

    const leido = await leer(m.app, m.editor.session, job.id);
    expect(porNombre(leido, "informe.pdf")).toMatchObject({ readStatus: "leido", unreadablePages: [2] });
    expect(leido.fields.precio).toMatchObject({ value: "2400", sourceName: "informe.pdf", page: 3, level: "alto" });
    expect(leido.fields["cliente.nombre"].page).toBe(1);
  }, 60_000);

  it("C4 · roles y empresa en las rutas nuevas de la tanda", async () => {
    const m = await mundo();
    const word = await wordCon("Matriz de prueba {cliente.nombre}");
    const formMatriz = () => {
      const f = new FormData();
      f.append("file", new File([new Uint8Array(word)], "matriz.docx"));
      f.append("emisores", m.emisor.id);
      return f;
    };
    const formIntake = () => {
      const f = new FormData();
      f.append("file", new File(["RUT: 12.345.678-5"], "orden.txt"));
      return f;
    };
    const alta = await llamar(m.h, "POST", "templates/doc/matrices", { cookie: m.admin.cookie, form: formMatriz() });
    expect(alta.status).toBe(201);
    const m1 = (await alta.json()).id as string;

    const creado = await m.conArchivos([
      ["orden.txt", "RUT: 12.345.678-5"],
      ["certificado.txt", "RUT: 11.111.111-1"],
    ]);
    const j = await leer(m.app, m.editor.session, creado.id);
    const orden = porNombre(j, "orden.txt").id;
    const certificado = porNombre(j, "certificado.txt").id;
    expect(j.issues.filter((i) => i.code === "otra-persona")).toHaveLength(1);

    const listar = (cookie?: string) => llamar(m.h, "GET", "templates/doc/matrices", { cookie });
    const lista = async (cookie: string) => {
      const res = await listar(cookie);
      expect(res.status).toBe(200);
      return (await res.json()) as Array<{ id: string; status: string }>;
    };

    // GET de las matrices
    const deA = await lista(m.lector.cookie);
    expect(deA.map((x) => x.id)).toEqual([m1]);
    expect((await lista(m.editor.cookie)).map((x) => x.id)).toEqual([m1]);
    expect(await lista(m.adminB.cookie)).toEqual([]);
    expect((await listar()).status).toBe(401);

    const antes = await m.app.getJob(m.editor.session, j.id);
    const rechazar = async (nombre: string, status: number, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData }) => {
      const res = await llamar(m.h, metodo, ruta, init);
      expect(res.status, nombre).toBe(status);
      if (status === 403) expect(await res.json(), nombre).toEqual({ error: "Tu rol no permite esta acción" });
      if (status === 401) expect(await res.json(), nombre).toEqual({ error: "Tu sesión terminó. Vuelve a entrar." });
    };

    await rechazar("subir · lector", 403, "POST", "templates/doc/matrices", { cookie: m.lector.cookie, form: formMatriz() });
    await rechazar("subir · editor", 403, "POST", "templates/doc/matrices", { cookie: m.editor.cookie, form: formMatriz() });
    await rechazar("subir · sin cookie", 401, "POST", "templates/doc/matrices", { form: formMatriz() });

    const estado = `templates/doc/matrices/${m1}`;
    const vigente = { status: "vigente" };
    await rechazar("vigente · lector", 403, "PATCH", estado, { cookie: m.lector.cookie, body: vigente });
    await rechazar("vigente · editor", 403, "PATCH", estado, { cookie: m.editor.cookie, body: vigente });
    await rechazar("vigente · admin B", 404, "PATCH", estado, { cookie: m.adminB.cookie, body: vigente });
    await rechazar("vigente · sin cookie", 401, "PATCH", estado, { body: vigente });

    const tipo = `jobs/${j.id}/files/${orden}`;
    const confirmar = `jobs/${j.id}/files/${certificado}/confirm-identity`;
    const escrituras: Array<[string, string, string, unknown]> = [
      ["tipo", "PATCH", tipo, { documentType: "orden" }],
      ["confirmar", "POST", confirmar, { reason: "Motivo de prueba" }],
      ["archivar", "PATCH", `jobs/${j.id}`, { archived: true }],
    ];
    for (const [nombre, metodo, ruta, body] of escrituras) {
      await rechazar(`${nombre} · lector`, 403, metodo, ruta, { cookie: m.lector.cookie, body });
      await rechazar(`${nombre} · editor B`, 404, metodo, ruta, { cookie: m.editorB.cookie, body });
      await rechazar(`${nombre} · sin cookie`, 401, metodo, ruta, { body });
    }
    await rechazar("intake · lector", 403, "POST", "templates/doc/intake", { cookie: m.lector.cookie, form: formIntake() });
    await rechazar("intake · sin cookie", 401, "POST", "templates/doc/intake", { form: formIntake() });

    // nada de lo rechazado cambió algo
    const matrices = await lista(m.admin.cookie);
    expect(matrices).toHaveLength(1);
    expect(matrices).toEqual([expect.objectContaining({ id: m1, status: "borrador" })]);
    const igual = await m.app.getJob(m.editor.session, j.id);
    expect(igual.archivedAt).toBeUndefined();
    expect(porNombre(igual, "certificado.txt").identityConfirmed).toBeUndefined();
    expect(porNombre(igual, "orden.txt").documentTypeManual).toBeUndefined();
    expect(igual.audit).toHaveLength(antes.audit.length);

    // las permitidas
    const permitir = async (nombre: string, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData }) => {
      const res = await llamar(m.h, metodo, ruta, init);
      expect(res.status, nombre).toBeGreaterThanOrEqual(200);
      expect(res.status, nombre).toBeLessThan(300);
    };
    await permitir("vigente · admin A", "PATCH", estado, { cookie: m.admin.cookie, body: vigente });
    for (const [nombre, metodo, ruta, body] of escrituras) await permitir(`${nombre} · editor A`, metodo, ruta, { cookie: m.editor.cookie, body });
    await permitir("intake · editor A", "POST", "templates/doc/intake", { cookie: m.editor.cookie, form: formIntake() });

    expect(await lista(m.admin.cookie)).toEqual([expect.objectContaining({ id: m1, status: "vigente" })]);
    const final = await m.app.getJob(m.editor.session, j.id);
    expect(porNombre(final, "certificado.txt").identityConfirmed?.by).toBe("editor@prueba.test");
    expect(porNombre(final, "orden.txt").documentTypeManual).toBe(true);
    expect(final.archivedAt).toBeTruthy();
  }, 60_000);

  it("C5 · RUTAS final de la tanda", () => {
    const claves = RUTAS.filter((r) => r.sesion && !r.operador).map((r) => `${r.metodo} ${r.patron}`);
    expect(claves).toEqual(
      expect.arrayContaining([
        "GET templates/:id/matrices",
        "POST templates/:id/matrices",
        "PATCH templates/:id/matrices/:matriz",
        "PATCH jobs/:id/files/:archivo",
        "POST jobs/:id/files/:archivo/confirm-identity",
        "POST templates/:id/intake",
      ]),
    );
  });
});
