import { describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import PizZip from "pizzip";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { AuditEntry, CatalogItem, Job, OrgAuditEvent, Pack, PublicUser, Session, User } from "../src/types";
import { textoAviso } from "../src/avisos/textos";
import { correoCon } from "./ayudantes/correos";

/** Funciones de privacidad del núcleo (Ley 21.719): exportar, dar de baja y bitácora de la organización */

const pack: Pack = {
  id: "priv",
  name: "Pack de privacidad",
  branding: { productName: "Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  catalogs: [
    {
      id: "clientes",
      name: "Clientes",
      singular: "Cliente",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Nombre", type: "text", required: true },
        { key: "giro", label: "Giro", type: "text" },
      ],
      seed: [{ nombre: "Cliente Semilla", giro: "Comercio" }],
    },
  ],
  templates: [
    {
      id: "resumen",
      name: "Resumen",
      description: "Resumen de prueba",
      category: "Resúmenes",
      mode: "dynamic",
      review: "optional",
      sections: ["Contexto", "Resultados"],
      deliveryPath: (_d, ctx) => `Entregas/${ctx.job.name}`,
    },
  ],
};

async function newApp() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "priv-"));
  const storage = new LocalStorage(path.join(tmp, "f"));
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage, gateway: new LocalGateway(), secret: "s-priv" });
  await app.whenReady();
  return { app, storage, tmp };
}

async function waitFor(app: Capabase, s: Session, id: string, statuses: string[], ms = 15000): Promise<Job> {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (statuses.includes(j.status)) return j;
    if (Date.now() - t0 > ms) throw new Error(`timeout esperando ${statuses} (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

const TEXTO = "Informe de la reunión de directorio.\nSe acordó revisar los contratos vigentes y el presupuesto anual.";

async function processedJob(app: Capabase, s: Session, name: string) {
  const job = await app.createJob(s, { templateId: "resumen", name });
  await app.addFiles(s, job.id, [{ name: "acta.txt", data: Buffer.from(TEXTO) }]);
  await app.process(s, job.id);
  return waitFor(app, s, job.id, ["generada", "error_generacion", "error_extraccion"]);
}

const ENLACE_INVITACION = /\/acceso\/invitacion\?t=([A-Za-z0-9_-]{43})/;

/**
 * El admin confirma su correo (sin eso no puede invitar), invita con `app.invite` y la persona acepta con el enlace
 * del correo (que se lee de un espía de `Correo.enviar`). Devuelve la sesión nueva del admin, la invitación y el token.
 */
async function invitarYAceptar(app: Capabase, adminEmail: string, adminPassword: string, input: { email: string; name?: string; role: "admin" | "editor" | "lector" }, password: string) {
  const users = app.store.collection<any>("users");
  const [u] = await users.find({ email: adminEmail });
  await users.update(u.id, (x) => {
    x.correoVerificado = true;
  });
  const admin = (await app.login(adminEmail, adminPassword)).session;
  const enviar = vi.spyOn(app.correo, "enviar").mockResolvedValue(undefined);
  try {
    const invitacion = await app.invite(admin, input);
    for (let i = 0; i < 100 && enviar.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
    const asunto = textoAviso("invitacion", { invitador: admin.user.name, empresa: admin.org.name }).asunto;
    const token = correoCon(enviar.mock.calls.map((c) => c[0]), { asunto, para: input.email }).texto.match(ENLACE_INVITACION)![1];
    const res = await createHandlers(app).POST(
      new Request(`http://localhost/api/auth/invitation/${token}/accept`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: input.name ?? "", password }) }),
      { params: Promise.resolve({ path: ["auth", "invitation", token, "accept"] }) },
    );
    expect(res.status).toBe(201);
    return { admin, invitacion, token };
  } finally {
    enviar.mockRestore();
  }
}

/** Organización con admin, un editor (que entró con una invitación aceptada) y un trabajo procesado */
async function seedOrg(app: Capabase, orgName: string, adminEmail: string, editorEmail: string) {
  const { token } = await app.register({ orgName, name: "Admin", email: adminEmail, password: "secreta123" });
  const { admin, token: invitationToken } = await invitarYAceptar(app, adminEmail, "secreta123", { email: editorEmail, role: "editor" }, "secreta456");
  const ed = await app.login(editorEmail, "secreta456");
  const job = await processedJob(app, admin, `Acta ${orgName}`);
  return { admin, token, editor: ed.session, editorToken: ed.token, job, editorPassword: "secreta456", invitationToken };
}

const zipText = (zip: PizZip, name: string) => zip.file(name)?.asText() ?? "";

describe("exportar los datos de la organización", () => {
  it("arma un zip con los JSON, los archivos y sin huellas de contraseña; solo para admin", async () => {
    const { app } = await newApp();
    const o = await seedOrg(app, "Estudio Uno", "admin@uno.cl", "editor@uno.cl");
    expect(o.job.status).toBe("generada");

    const ex = await app.exportOrg(o.admin);
    expect(ex.fileName).toMatch(/^datos Estudio Uno \d{4}-\d{2}-\d{2}\.zip$/);
    const zip = new PizZip(ex.data);
    const names = Object.keys(zip.files);
    for (const n of ["organizacion.json", "personas.json", "mantenedores.json", "trabajos.json", "bitacora.json", "LEEME.txt"]) expect(names).toContain(n);

    const orgJson = JSON.parse(zipText(zip, "organizacion.json"));
    expect(orgJson.organizacion.name).toBe("Estudio Uno");
    expect(orgJson.organizacion.settings.retentionDays).toBe(90);
    expect(orgJson.exportadoPor).toBe("admin@uno.cl");

    const personas = JSON.parse(zipText(zip, "personas.json")) as PublicUser[];
    expect(personas.map((p) => p.email).sort()).toEqual(["admin@uno.cl", "editor@uno.cl"]);
    for (const p of personas) expect(p).not.toHaveProperty("passwordHash");

    const mant = JSON.parse(zipText(zip, "mantenedores.json")) as Array<{ id: string; items: CatalogItem[] }>;
    expect(mant.find((m) => m.id === "clientes")?.items[0].data.nombre).toBe("Cliente Semilla");

    const trabajos = JSON.parse(zipText(zip, "trabajos.json")) as Job[];
    expect(trabajos).toHaveLength(1);
    expect(trabajos[0].id).toBe(o.job.id);
    expect(trabajos[0].audit.map((a) => a.action)).toContain("generado");
    expect(trabajos[0].outputs).toHaveLength(1);

    // Ningún JSON del zip lleva huellas de contraseña ni la contraseña temporal
    for (const n of names.filter((x) => x.endsWith(".json") && !x.startsWith("archivos/"))) {
      const t = zipText(zip, n);
      expect(t).not.toContain("passwordHash");
      expect(t).not.toContain("scrypt$");
      expect(t).not.toContain(o.editorPassword);
      expect(t).not.toContain(o.invitationToken);
    }

    // Archivos del trabajo procesado: fuente, salida y carpeta de entrega
    const fuente = names.find((n) => n.startsWith(`archivos/trabajos/${o.job.id}/fuentes/`) && n.endsWith("acta.txt"));
    expect(fuente).toBeTruthy();
    expect(zipText(zip, fuente!)).toBe(TEXTO);
    expect(names.some((n) => n.startsWith(`archivos/trabajos/${o.job.id}/salidas/`) && !n.endsWith("/"))).toBe(true);
    expect(names.some((n) => n.startsWith(`archivos/carpeta/Entregas/Acta Estudio Uno/`) && n.endsWith(".docx"))).toBe(true);
    expect(zipText(zip, "LEEME.txt")).toContain("No incluye contraseñas");

    // Queda en la bitácora quién exportó
    const audit = await app.audit(o.admin);
    expect(audit.items.find((e) => e.action === "datos exportados")?.by).toBe("admin@uno.cl");

    // Un editor no puede exportar
    await expect(app.exportOrg(o.editor)).rejects.toMatchObject({ status: 403 });
  });
});

describe("baja de la organización", () => {
  it("exige el nombre exacto, borra todo lo de la organización y deja intacta a otra", async () => {
    const { app, storage } = await newApp();
    const a = await seedOrg(app, "Estudio Uno", "admin@uno.cl", "editor@uno.cl");
    const b = await seedOrg(app, "Estudio Dos", "admin@dos.cl", "editor@dos.cl");
    const orgA = a.admin.org.id;
    const orgB = b.admin.org.id;
    await app.createCatalogItem(a.admin, "clientes", { nombre: "Cliente A" });
    expect(await storage.exists(`orgs/${orgA}`)).toBe(true);

    // confirmación incorrecta (incluye la diferencia de mayúsculas)
    await expect(app.deleteOrg(a.admin, "Estudio")).rejects.toMatchObject({ status: 400 });
    await expect(app.deleteOrg(a.admin, "estudio uno")).rejects.toMatchObject({ status: 400 });
    // un editor no puede dar de baja
    await expect(app.deleteOrg(a.editor, "Estudio Uno")).rejects.toMatchObject({ status: 403 });

    // un trabajo en curso al momento de la baja se cancela y no deja archivos
    const enCurso = await app.createJob(a.admin, { templateId: "resumen", name: "En curso" });
    await app.addFiles(a.admin, enCurso.id, [{ name: "otra.txt", data: Buffer.from(TEXTO) }]);
    await app.process(a.admin, enCurso.id);

    expect(await app.deleteOrg(a.admin, "Estudio Uno")).toEqual({ ok: true });
    await new Promise((r) => setTimeout(r, 200));

    const col = <T extends { id: string }>(n: string) => app.store.collection<T>(n);
    expect(await col<Job>("jobs").find((j) => j.orgId === orgA)).toHaveLength(0);
    expect(await col<User>("users").find((u) => u.orgId === orgA)).toHaveLength(0);
    expect(await col<CatalogItem>("catalog_items").find((i) => i.orgId === orgA)).toHaveLength(0);
    expect(await col<OrgAuditEvent>("org_audit").find((e) => e.orgId === orgA)).toHaveLength(0);
    expect(await col<{ id: string }>("orgs").get(orgA)).toBeUndefined();
    expect(await storage.exists(`orgs/${orgA}`)).toBe(false);

    // las sesiones anteriores ya no valen y nadie puede volver a entrar
    expect(await app.session(a.token)).toBeNull();
    expect(await app.session(a.editorToken)).toBeNull();
    await expect(app.login("admin@uno.cl", "secreta123")).rejects.toMatchObject({ status: 401 });

    // la otra organización queda intacta
    expect(await app.session(b.token)).not.toBeNull();
    const jb = await app.getJob(b.admin, b.job.id);
    expect(jb.status).toBe("generada");
    expect(await storage.exists(jb.files[0].path)).toBe(true);
    expect(await storage.exists(jb.outputs[0].path)).toBe(true);
    expect((await app.team(b.admin)).miembros.map((u) => u.email).sort()).toEqual(["admin@dos.cl", "editor@dos.cl"]);
    expect(await app.listCatalog(b.admin, "clientes")).toHaveLength(1);
    expect((await app.audit(b.admin)).total).toBeGreaterThan(0);
    expect(await col<OrgAuditEvent>("org_audit").find((e) => e.orgId === orgB)).not.toHaveLength(0);
  });
});

describe("bitácora de la organización", () => {
  it("registra accesos, equipo, ajustes y mantenedores, filtra por fechas y es solo para admin", async () => {
    const { app } = await newApp();
    await app.register({ orgName: "Estudio Tres", name: "Admin", email: "admin@tres.cl", password: "secreta123" });
    await app.login("admin@tres.cl", "secreta123");
    await expect(app.login("admin@tres.cl", "mala-clave")).rejects.toMatchObject({ status: 401 });
    const { admin, token: invToken } = await invitarYAceptar(app, "admin@tres.cl", "secreta123", { email: "editor@tres.cl", name: "Editora", role: "editor" }, "secreta456");
    const editorId = (await app.login("editor@tres.cl", "secreta456")).session.user.id;
    await app.setRole(admin, editorId, "lector");
    await app.setRole(admin, editorId, "editor");
    // restablecer el acceso envía un enlace (no cambia la contraseña): por la API HTTP
    const h = createHandlers(app);
    const adminCookie = cookieOf(await call(h, "POST", "auth/login", { body: { email: "admin@tres.cl", password: "secreta123" } }));
    const reset = await call(h, "POST", `team/${editorId}/reset-link`, { cookie: adminCookie, body: {} });
    expect(reset.status).toBe(200);
    const ed = await app.login("editor@tres.cl", "secreta456");
    const [item] = await app.listCatalog(admin, "clientes");
    await app.updateCatalogItem(ed.session, "clientes", item.id, { giro: "Servicios" });
    await app.updateSettings(admin, { retentionDays: 30 });
    const job = await app.createJob(admin, { templateId: "resumen", name: "Acta de prueba" });

    const page = await app.audit(admin);
    const actions = page.items.map((e) => e.action);
    for (const a of ["organización creada", "inicio de sesión", "inicio de sesión fallido", "persona invitada", "rol cambiado", "acceso restablecido", "mantenedor: edición", "ajustes cambiados"]) {
      expect(actions).toContain(a);
    }
    expect(page.items.find((e) => e.action === "persona invitada")?.detail).toBe("editor@tres.cl (editor)");
    expect(page.items.filter((e) => e.action === "rol cambiado").map((e) => e.detail)).toEqual(["editor@tres.cl: lector → editor", "editor@tres.cl: editor → lector"]);
    const edicion = page.items.find((e) => e.action === "mantenedor: edición")!;
    expect(edicion.by).toBe("editor@tres.cl");
    expect(edicion.detail).toContain("Cliente Semilla");
    expect(edicion.detail).toContain("Giro");
    expect(page.items.find((e) => e.action === "ajustes cambiados")?.detail).toBe("días de retención: 90 → 30");

    // eventos de los trabajos, con su nombre
    const creado = page.items.find((e) => e.source === "trabajo" && e.action === "creado");
    expect(creado).toMatchObject({ jobId: job.id, jobName: "Acta de prueba", by: "admin@tres.cl" });

    // del más reciente al más antiguo
    const ats = page.items.map((e) => e.at);
    expect([...ats].sort().reverse()).toEqual(ats);
    expect(page.items[0]).toMatchObject({ source: "trabajo", action: "creado" });

    // sin contraseñas, huellas ni tokens
    const raw = JSON.stringify(page);
    expect(raw).not.toContain(invToken);
    expect(raw).not.toContain("secreta456");
    expect(raw).not.toContain("secreta123");
    expect(raw).not.toContain("mala-clave");
    expect(raw).not.toContain("scrypt$");
    expect(raw).not.toContain(ed.token);

    // filtro por fechas, con un evento antiguo
    await app.store.collection<OrgAuditEvent>("org_audit").insert({ id: "aud_antiguo", orgId: admin.org.id, at: "2025-01-15T10:00:00.000Z", by: "admin@tres.cl", action: "evento antiguo" });
    const enero = await app.audit(admin, { from: "2025-01-01", to: "2025-01-31" });
    expect(enero.items.map((e: AuditEntry) => e.action)).toEqual(["evento antiguo"]);
    expect((await app.audit(admin, { to: "2025-01-15" })).total).toBe(1);
    expect((await app.audit(admin, { to: "2024-12-31" })).total).toBe(0);
    const hoy = new Date().toISOString().slice(0, 10);
    const desdeHoy = await app.audit(admin, { from: hoy });
    expect(desdeHoy.items.some((e) => e.action === "evento antiguo")).toBe(false);
    expect(desdeHoy.total).toBe(page.total);
    expect((await app.audit(admin, { from: "2025-01-15T10:00:00.001Z", to: "2025-12-31" })).total).toBe(0);

    // paginación
    const p1 = await app.audit(admin, { limit: 3, page: 1 });
    const p2 = await app.audit(admin, { limit: 3, page: 2 });
    expect(p1.items).toHaveLength(3);
    expect(p1.total).toBe(page.total + 1);
    expect(p2.items[0]).toEqual((await app.audit(admin, { limit: 500 })).items[3]);

    // un editor no puede leerla
    await expect(app.audit(ed.session)).rejects.toMatchObject({ status: 403 });
  });

  it("registra alta y baja de mantenedores, plantillas Word y retiro de personas", async () => {
    const { app } = await newApp();
    await app.register({ orgName: "Estudio Cuatro", name: "Admin", email: "admin@cuatro.cl", password: "secreta123" });
    const { admin } = await invitarYAceptar(app, "admin@cuatro.cl", "secreta123", { email: "lector@cuatro.cl", role: "lector" }, "secreta456");
    const lectorId = (await app.login("lector@cuatro.cl", "secreta456")).session.user.id;
    const nuevo = await app.createCatalogItem(admin, "clientes", { nombre: "Cliente Nuevo" });
    await app.deleteCatalogItem(admin, "clientes", nuevo.id);
    await app.removeMember(admin, lectorId);
    const actions = (await app.audit(admin)).items.map((e) => `${e.action} | ${e.detail ?? ""}`);
    expect(actions).toContain("mantenedor: alta | Cliente: Cliente Nuevo");
    expect(actions).toContain("mantenedor: baja | Cliente: Cliente Nuevo");
    expect(actions).toContain("persona quitada | lector@cuatro.cl");
  });
});

// ───────────── HTTP ─────────────
type H = ReturnType<typeof createHandlers>;
const call = (h: H, method: "GET" | "POST" | "DELETE", p: string, init: { body?: unknown; cookie?: string } = {}) => {
  const [pathname] = p.split("?");
  const req = new Request(`http://localhost/api/${p}`, {
    method,
    headers: { "Content-Type": "application/json", ...(init.cookie ? { cookie: init.cookie } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  return h[method](req, { params: Promise.resolve({ path: pathname.split("/") }) });
};
const cookieOf = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

describe("API HTTP de privacidad", () => {
  it("GET /api/org/export, GET /api/audit y DELETE /api/org", async () => {
    const { app } = await newApp();
    const h = createHandlers(app);
    const reg = await call(h, "POST", "auth/register", { body: { orgName: "Estudio HTTP", name: "Admin", email: "admin@http.cl", password: "secreta123" } });
    expect(reg.status).toBe(201);
    const login = await call(h, "POST", "auth/login", { body: { email: "admin@http.cl", password: "secreta123" } });
    const admin = cookieOf(login);
    // el admin confirma su correo, invita por la API y la persona entra con la invitación aceptada
    const yo = await (await call(h, "GET", "auth/me", { cookie: admin })).json();
    await app.store.collection<any>("users").update(yo.user.id, (x) => {
      x.correoVerificado = true;
    });
    const enviar = vi.spyOn(app.correo, "enviar").mockResolvedValue(undefined);
    const inv = await call(h, "POST", "team", { cookie: admin, body: { email: "editor@http.cl", role: "editor" } });
    expect(inv.status).toBe(201);
    expect(Object.keys(await inv.json()).sort()).toEqual(["email", "enviada", "id", "rol", "vence"]);
    for (let i = 0; i < 100 && enviar.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
    const asunto = textoAviso("invitacion", { invitador: "Admin", empresa: "Estudio HTTP" }).asunto;
    const invToken = correoCon(enviar.mock.calls.map((c) => c[0]), { asunto, para: "editor@http.cl" }).texto.match(ENLACE_INVITACION)![1];
    enviar.mockRestore();
    const aceptada = await call(h, "POST", `auth/invitation/${invToken}/accept`, { body: { name: "Editor", password: "secreta456" } });
    expect(aceptada.status).toBe(201);
    const editor = cookieOf(await call(h, "POST", "auth/login", { body: { email: "editor@http.cl", password: "secreta456" } }));

    // exportación como descarga
    const ex = await call(h, "GET", "org/export", { cookie: admin });
    expect(ex.status).toBe(200);
    expect(ex.headers.get("content-type")).toBe("application/zip");
    expect(ex.headers.get("content-disposition")).toMatch(/^attachment; filename="datos Estudio HTTP \d{4}-\d{2}-\d{2}\.zip"/);
    const zip = new PizZip(Buffer.from(await ex.arrayBuffer()));
    expect(JSON.parse(zipText(zip, "personas.json"))).toHaveLength(2);
    expect((await call(h, "GET", "org/export", { cookie: editor })).status).toBe(403);

    // bitácora paginada
    const au = await call(h, "GET", "audit?limit=2&page=1", { cookie: admin });
    expect(au.status).toBe(200);
    const body = await au.json();
    expect(body.items).toHaveLength(2);
    expect(body.limit).toBe(2);
    expect(body.items[0].action).toBe("datos exportados");
    const all = await (await call(h, "GET", "audit", { cookie: admin })).json();
    expect(all.items.map((e: AuditEntry) => e.action)).toEqual(expect.arrayContaining(["inicio de sesión", "persona invitada", "datos exportados"]));
    expect(JSON.stringify(all)).not.toContain(invToken);
    expect(JSON.stringify(all)).not.toContain("secreta456");
    const filtrada = await (await call(h, "GET", "audit?from=2000-01-01&to=2000-12-31", { cookie: admin })).json();
    expect(filtrada.total).toBe(0);
    expect((await call(h, "GET", "audit", { cookie: editor })).status).toBe(403);
    expect((await call(h, "GET", "audit")).status).toBe(401);

    // baja
    const mal = await call(h, "DELETE", "org", { cookie: admin, body: { confirmacion: "Otro nombre" } });
    expect(mal.status).toBe(400);
    expect((await mal.json()).error).toContain("Estudio HTTP");
    expect((await call(h, "DELETE", "org", { cookie: editor, body: { confirmacion: "Estudio HTTP" } })).status).toBe(403);
    const ok = await call(h, "DELETE", "org", { cookie: admin, body: { confirmacion: "Estudio HTTP" } });
    expect(ok.status).toBe(200);
    expect(ok.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await call(h, "GET", "auth/me", { cookie: admin })).status).toBe(401);
    expect((await call(h, "GET", "auth/me", { cookie: editor })).status).toBe(401);
    expect((await call(h, "POST", "auth/login", { body: { email: "admin@http.cl", password: "secreta123" } })).status).toBe(401);
  });
});
