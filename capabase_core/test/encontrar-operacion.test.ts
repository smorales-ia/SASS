/**
 * Tarea 65 · RF-62 · encontrar una operación en el núcleo (C1 a C13): resumen de la lista, filtros y búsqueda, archivar
 * y recuperar, carpetas de entrega distintas y archivos que no se pisan. Datos inventados (RN-12); base MemoryStore,
 * archivos en una carpeta temporal, `LocalGateway` (sin IA) y `fetch` simulado: nunca red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, folderPath } from "../src/server";
import { api } from "../src/client";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { Job, JobSummary, Pack } from "../src/types";

// ───────────── lo que RF-62 agrega (forma fijada por la spec) ─────────────
type Trabajo = Job & { archivedAt?: string; folderSuffix?: string };
type Resumen = JobSummary & { code?: string; selectionTitles?: Record<string, string>; listValues?: Record<string, string>; archivedAt?: string };

type Reg = Record<string, any>;
type Ent = { id: string } & Reg;

// ───────────── pack de prueba de la spec ─────────────
const mantenedor = (id: string, singular: string) => ({
  id,
  name: id,
  singular,
  titleField: "nombre",
  fields: [{ key: "nombre", label: "Nombre", type: "text" as const, required: true }],
});

const campos = ["persona.nombre", "persona.rut", "bien.rol", "registro.fojas", "bien.direccion"];

const pack: Pack & { searchFields?: string[]; listFields?: string[] } = {
  id: "encontrar",
  name: "Pack para encontrar",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: campos.map((key) => ({ key, label: key, type: "text" as const })),
  catalogs: [mantenedor("entidades", "Entidad"), mantenedor("proyectos", "Proyecto")],
  searchFields: ["persona.nombre", "persona.rut", "bien.rol", "registro.fojas"],
  listFields: ["persona.nombre"],
  templates: [
    {
      id: "t",
      name: "Plantilla de prueba",
      description: "Plantilla fija",
      category: "Pruebas",
      mode: "fixed",
      review: "none",
      fields: campos,
      requires: [
        { catalog: "entidades", label: "Entidad" },
        { catalog: "proyectos", label: "Proyecto" },
      ],
      renderBlocks: () => [{ type: "paragraph", runs: [{ text: "Documento de prueba" }] }],
      fileName: (_data, ctx) => `Documento ${ctx.job.name}`,
      deliveryPath: (_data, ctx) => folderPath(ctx.catalogs.entidades?.nombre, ctx.catalogs.proyectos?.nombre, ctx.job.name),
    },
  ],
};

// ───────────── mundo ─────────────
const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

interface Pedido {
  cookie?: string;
  body?: unknown;
  form?: FormData;
}

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "encontrar-operacion-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(tmp, "files"));
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: tmp, store, storage, gateway: new LocalGateway(), secret: "s", correo, demo: false } as never);
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = async (metodo: string, ruta: string, init: Pedido = {}) => {
    const [soloRuta] = ruta.split("?");
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    });
    return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: soloRuta.split("/") }) });
  };
  const ok = async (metodo: string, ruta: string, init: Pedido = {}, status = 200): Promise<any> => {
    const res = await llamar(metodo, ruta, init);
    const texto = await res.text();
    expect(res.status, `${metodo} ${ruta}: ${texto}`).toBe(status);
    return JSON.parse(texto);
  };

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar("POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { oid: j.org.id as string, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const persona = async (oid: string, email: string, role: "editor" | "lector") => {
    await store.collection<Ent>("users").insert({ id: `usr_${email}`, orgId: oid, email, name: `Persona ${role}`, role, correoVerificado: true, passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() });
    const res = await llamar("POST", "auth/login", { body: { email, password: "secreta456" } });
    expect(res.status).toBe(200);
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  };

  const A = await registrar("Empresa Prueba", "admin@prueba.test");
  const editor = await persona(A.oid, "editor@prueba.test", "editor");
  const lector = await persona(A.oid, "lector@prueba.test", "lector");

  const item = async (catalogo: string, nombre: string): Promise<string> => (await ok("POST", `catalogs/${catalogo}`, { cookie: editor, body: { nombre } }, 201)).id;
  const uno = await item("entidades", "Entidad Uno");
  const dos = await item("entidades", "Entidad Dos");
  const norte = await item("proyectos", "Proyecto Norte");
  const sur = await item("proyectos", "Proyecto Sur");

  const jobs = store.paraEmpresa(A.oid).collection<Ent>("jobs");
  const crear = (name: string, entidades: string, proyectos: string): Promise<Trabajo> =>
    ok("POST", "jobs", { cookie: editor, body: { templateId: "t", name, selections: { entidades, proyectos } } }, 201);
  const registro = async (id: string) => (await jobs.get(id)) as unknown as Trabajo;
  /** El registro del trabajo cambiado directo en el almacén, sin pasar por el motor */
  const escribir = (id: string, cambio: (j: Ent) => void) => jobs.update(id, cambio);
  const campo = (id: string, valores: Record<string, string>) =>
    escribir(id, (j) => {
      for (const [k, value] of Object.entries(valores)) j.fields[k] = { value, origin: "user", confirmed: true, requiresConfirmation: false };
    });
  const lista = async (query = "", cookie = editor) => (await ok("GET", `jobs${query}`, { cookie })) as { items: Resumen[]; total: number };
  const ids = async (query: string) => {
    const r = await lista(query);
    return { ids: r.items.map((j) => j.id).sort(), total: r.total };
  };
  const archivar = (id: string, archived: boolean, cookie = editor) => llamar("PATCH", `jobs/${id}`, { cookie, body: { archived } });
  const carpeta = async (id: string): Promise<string> => (await ok("GET", `jobs/${id}/folder`, { cookie: editor })).folder;
  const raiz = app.orgFolderRoot(A.oid);
  const texto = async (rel: string) => ((await storage.exists(`${raiz}/${rel}`)) ? (await storage.get(`${raiz}/${rel}`)).toString("utf8") : null);
  const subir = async (id: string, nombre: string, contenido: string): Promise<Trabajo> => {
    const form = new FormData();
    form.append("files", new File([contenido], nombre, { type: "text/plain" }));
    const r = await ok("POST", `jobs/${id}/files`, { cookie: editor, form });
    expect(r.rejected).toEqual([]);
    return r.job;
  };

  return { app, store, storage, llamar, ok, registrar, persona, A, editor, lector, uno, dos, norte, sur, jobs, crear, registro, escribir, campo, lista, ids, archivar, carpeta, raiz, texto, subir };
}

type Mundo = Awaited<ReturnType<typeof mundo>>;

const code = (id: string) => id.slice(-8).toUpperCase();
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/** Dos operaciones guardadas antes del cambio: mismo nombre e ítems y sin sufijo, así que comparten carpeta */
async function legado(m: Mundo) {
  const out: string[] = [];
  for (const temporal of ["Temporal Seis", "Temporal Siete"]) {
    const j = await m.crear(temporal, m.dos, m.sur);
    await m.escribir(j.id, (x) => {
      x.name = "Cliente Legado";
      delete x.folderSuffix;
    });
    out.push(j.id);
  }
  return out as [string, string];
}

const CARPETA_LEGADO = "Entidad Dos/Proyecto Sur/Cliente Legado";

describe("RF-62 · lista y búsqueda", () => {
  it("C1 · el resumen trae identificador, mantenedores y datos de la lista", async () => {
    const m = await mundo();
    const j1 = await m.crear("Cliente Prueba", m.uno, m.norte);
    await m.campo(j1.id, { "persona.nombre": "ANA PRUEBA SOTO" });
    const res = await m.lista("", m.lector);
    const item = res.items.find((j) => j.id === j1.id)!;
    expect(item).toMatchObject({ name: "Cliente Prueba", status: "borrador" });
    expect(item.code).toBe(code(j1.id));
    expect(item.selectionTitles).toEqual({ entidades: "Entidad Uno", proyectos: "Proyecto Norte" });
    expect(item.listValues).toEqual({ "persona.nombre": "ANA PRUEBA SOTO" });
    expect(item).not.toHaveProperty("archivedAt");
  });

  it("C2 · el título sale de la versión usada y falta si el ítem ya no existe", async () => {
    const m = await mundo();
    const j1 = await m.crear("Cliente Prueba", m.uno, m.norte);
    await m.escribir(j1.id, (x) => void (x.selectionSnapshots = { entidades: { nombre: "Entidad Antigua" } }));
    const j2 = await m.crear("Otra Persona", m.dos, m.sur);
    await m.ok("DELETE", `catalogs/proyectos/${m.sur}`, { cookie: m.editor });
    const res = await m.lista();
    const uno = res.items.find((j) => j.id === j1.id)!;
    const dos = res.items.find((j) => j.id === j2.id)!;
    expect(uno.selectionTitles?.entidades).toBe("Entidad Antigua");
    expect(dos.selectionTitles).toBeDefined();
    expect(dos.selectionTitles?.entidades).toBe("Entidad Dos");
    expect(dos.selectionTitles).not.toHaveProperty("proyectos");
    expect(dos.listValues).toEqual({});
  });

  it("C3 · filtra por el ítem de cada mantenedor", async () => {
    const m = await mundo();
    const j1 = (await m.crear("Cliente Uno", m.uno, m.norte)).id;
    const j2 = (await m.crear("Cliente Dos", m.uno, m.sur)).id;
    const j3 = (await m.crear("Cliente Tres", m.dos, m.norte)).id;
    expect(await m.ids(`?sel.entidades=${m.uno}`)).toEqual({ ids: [j1, j2].sort(), total: 2 });
    expect(await m.ids(`?sel.entidades=${m.uno}&sel.proyectos=${m.norte}`)).toEqual({ ids: [j1], total: 1 });
    expect(await m.ids(`?sel.proyectos=${m.norte}&status=borrador`)).toEqual({ ids: [j1, j3].sort(), total: 2 });
    expect(await m.ids("?sel.entidades=item_inexistente")).toEqual({ ids: [], total: 0 });
  });

  it("C4 · busca por identificador, nombre, RUT, mantenedores, rol y fojas", async () => {
    const m = await mundo();
    const j1 = (await m.crear("Cliente Prueba", m.uno, m.norte)).id;
    await m.campo(j1, { "persona.nombre": "ANA PRUEBA SOTO", "persona.rut": "11.111.111-1", "bien.rol": "123-456", "registro.fojas": "456789", "bien.direccion": "Calle Buscada 1" });
    await m.crear("Otra Persona", m.dos, m.sur);
    const buscar = (q: string) => m.ids(`?q=${encodeURIComponent(q)}`);
    for (const q of [code(j1).toLowerCase(), j1, "ana prueba", "Ána Prueba", "111111111", "11.111.111-1", "123456", "123-456", "456789", "entidad uno", "NORTE", "cliente prueba"]) {
      expect(await buscar(q), `q=${q}`).toEqual({ ids: [j1], total: 1 });
    }
    for (const q of ["calle buscada", "zzz"]) expect(await buscar(q), `q=${q}`).toEqual({ ids: [], total: 0 });
  });
});

describe("RF-62 · archivar y recuperar", () => {
  it("C5 · archivar saca la operación de la lista y del resumen, no del cupo", async () => {
    const m = await mundo();
    const j1 = (await m.crear("Cliente Prueba", m.uno, m.norte)).id;
    const j2 = (await m.crear("Otra Persona", m.dos, m.sur)).id;
    const cupo = (await m.ok("GET", "account", { cookie: m.editor })).uso.trabajosMes;
    const antes = (await m.registro(j1)).audit.length;

    const res = await m.archivar(j1, true);
    expect(res.status).toBe(200);
    const job = (await res.json()) as Trabajo;
    expect(job.id).toBe(j1);
    expect(job.archivedAt).toMatch(ISO);
    const audit = (await m.registro(j1)).audit;
    expect(audit).toHaveLength(antes + 1);
    expect(audit.at(-1)).toMatchObject({ action: "archivada", by: "editor@prueba.test" });

    expect(await m.ids("")).toEqual({ ids: [j2], total: 1 });
    const archivadas = await m.lista("?archived=1");
    expect(archivadas.total).toBe(1);
    expect(archivadas.items.map((j) => j.id)).toEqual([j1]);
    expect(archivadas.items[0].archivedAt).toMatch(ISO);
    expect((await m.ok("GET", "stats", { cookie: m.editor })).total).toBe(1);
    expect((await m.ok("GET", "account", { cookie: m.editor })).uso.trabajosMes).toBe(cupo);
  });

  it("C6 · recuperar devuelve la operación y repetir no cambia nada", async () => {
    const m = await mundo();
    const j1 = (await m.crear("Cliente Prueba", m.uno, m.norte)).id;
    await m.crear("Otra Persona", m.dos, m.sur);
    expect((await m.archivar(j1, true)).status).toBe(200);
    expect((await m.registro(j1)).archivedAt).toMatch(ISO);
    const antes = (await m.registro(j1)).audit.length;

    const primera = await m.archivar(j1, false);
    expect(primera.status).toBe(200);
    expect(await primera.json()).not.toHaveProperty("archivedAt");
    const audit = (await m.registro(j1)).audit;
    expect(audit).toHaveLength(antes + 1);
    expect(audit.at(-1)).toMatchObject({ action: "recuperada", by: "editor@prueba.test" });
    expect((await m.lista()).total).toBe(2);

    expect((await m.archivar(j1, false)).status).toBe(200);
    expect((await m.registro(j1)).audit).toHaveLength(antes + 1);

    expect((await m.archivar(j1, true)).status).toBe(200);
    const marcada = await m.registro(j1);
    expect(marcada.archivedAt).toMatch(ISO);
    const { archivedAt } = marcada;
    const largo = marcada.audit.length;
    await new Promise((r) => setTimeout(r, 5));
    expect((await m.archivar(j1, true)).status).toBe(200);
    expect((await m.registro(j1)).archivedAt).toBe(archivedAt);
    expect((await m.registro(j1)).audit).toHaveLength(largo);
  });

  it("C7 · lector, empresa ajena y cuenta suspendida no archivan", async () => {
    const m = await mundo();
    const j1 = (await m.crear("Cliente Prueba", m.uno, m.norte)).id;
    const antes = (await m.registro(j1)).audit;
    const intacto = async () => {
      const j = await m.registro(j1);
      expect(j.archivedAt).toBeUndefined();
      expect(j.audit).toEqual(antes);
    };

    const delLector = await m.archivar(j1, true, m.lector);
    expect(delLector.status).toBe(403);
    expect((await delLector.json()).error).toBe("Tu rol no permite esta acción");
    await intacto();

    const B = await m.registrar("Empresa B", "admin-b@prueba.test");
    const editorB = await m.persona(B.oid, "editor-b@prueba.test", "editor");
    const ajeno = await m.archivar(j1, true, editorB);
    expect(ajeno.status).toBe(404);
    expect((await ajeno.json()).error).toBe("No encontramos este documento");
    await intacto();

    const subs = m.store.paraEmpresa(m.A.oid).collection<Ent>("suscripciones");
    const [sub] = await subs.find();
    const { estado } = sub;
    await subs.update(sub.id, (x) => {
      x.estado = "suspendida";
      x.suspendidaPor = "operador";
    });
    expect((await m.archivar(j1, true)).status).toBe(402);
    await intacto();

    // gemelo: con la cuenta al día, el editor sí archiva
    await subs.update(sub.id, (x) => {
      x.estado = estado;
      delete x.suspendidaPor;
    });
    expect((await m.archivar(j1, true)).status).toBe(200);
    expect((await m.registro(j1)).archivedAt).toMatch(ISO);
  });
});

describe("RF-62 · carpetas distintas y archivos que no se pisan", () => {
  it("C8 · el mismo comprador y proyecto usan carpetas distintas", async () => {
    const m = await mundo();
    const j1 = await m.crear("Cliente Prueba", m.uno, m.norte);
    const j2 = await m.crear("Cliente Prueba", m.uno, m.norte);
    const j3 = await m.crear("Cliente Prueba", m.uno, m.sur);
    expect(await m.carpeta(j1.id)).toBe("Entidad Uno/Proyecto Norte/Cliente Prueba");
    expect(await m.carpeta(j2.id)).toBe(`Entidad Uno/Proyecto Norte/Cliente Prueba (${code(j2.id)})`);
    expect(await m.carpeta(j3.id)).toBe("Entidad Uno/Proyecto Sur/Cliente Prueba");
    await m.ok("DELETE", `jobs/${j1.id}`, { cookie: m.editor });
    const j4 = await m.crear("Cliente Prueba", m.uno, m.norte);
    expect(await m.carpeta(j4.id)).toBe(`Entidad Uno/Proyecto Norte/Cliente Prueba (${code(j4.id)})`);
    expect((await m.registro(j2.id)).folderSuffix).toBe(code(j2.id));
    expect((await m.registro(j4.id)).folderSuffix).toBe(code(j4.id));
    expect(j1.folderSuffix).toBeUndefined();
    expect((await m.registro(j3.id)).folderSuffix).toBeUndefined();
  });

  it("C9 · cambiar el nombre hacia una carpeta ocupada también separa", async () => {
    const m = await mundo();
    const j1 = (await m.crear("Cliente Prueba", m.uno, m.norte)).id;
    const j5 = (await m.crear("Otro Cliente", m.uno, m.norte)).id;
    await m.ok("PATCH", `jobs/${j5}`, { cookie: m.editor, body: { name: "Cliente Prueba" } });
    expect((await m.registro(j5)).folderSuffix).toBe(code(j5));
    expect(await m.carpeta(j5)).toBe(`Entidad Uno/Proyecto Norte/Cliente Prueba (${code(j5)})`);
    expect((await m.archivar(j1, true)).status).toBe(200);
    const archivada = await m.registro(j1);
    expect(archivada.archivedAt).toMatch(ISO);
    expect(archivada.folderSuffix).toBeUndefined();
  });

  it("C10 · subir un insumo con un nombre que ya está no pisa la carpeta", async () => {
    const m = await mundo();
    const j1 = (await m.crear("Cliente Prueba", m.uno, m.norte)).id;
    const j2 = (await m.crear("Cliente Prueba", m.uno, m.norte)).id;
    await m.subir(j1, "ficha.txt", "texto uno");
    await m.subir(j2, "ficha.txt", "texto dos");
    const job = await m.subir(j1, "ficha.txt", "texto tres");
    const de1 = "Entidad Uno/Proyecto Norte/Cliente Prueba";
    const de2 = `${de1} (${code(j2)})`;
    expect(await m.texto(`${de1}/ficha.txt`)).toBe("texto uno");
    expect(await m.texto(`${de1}/ficha (2).txt`)).toBe("texto tres");
    expect(await m.texto(`${de2}/ficha.txt`)).toBe("texto dos");
    expect(job.files).toHaveLength(2);
    const internas: string[] = [];
    for (const f of job.files) {
      const res = await m.llamar("GET", `jobs/${j1}/files/${f.id}`, { cookie: m.editor });
      expect(res.status).toBe(200);
      internas.push(await res.text());
    }
    expect(internas).toEqual(["texto uno", "texto tres"]);
  });

  it("C11 · lo guardado antes abre igual y tampoco se pisa", async () => {
    const m = await mundo();
    const [j6, j7] = await legado(m);
    await m.subir(j6, "ficha.txt", "texto seis");
    await m.subir(j7, "ficha.txt", "texto siete");
    for (const id of [j6, j7]) expect(await m.ok("GET", `jobs/${id}`, { cookie: m.editor })).not.toHaveProperty("folderSuffix");
    expect(await m.texto(`${CARPETA_LEGADO}/ficha.txt`)).toBe("texto seis");
    expect(await m.texto(`${CARPETA_LEGADO}/ficha (2).txt`)).toBe("texto siete");
  });

  it("C12 · el documento generado no pisa uno anterior", async () => {
    const m = await mundo();
    const [j6] = await legado(m);
    await m.subir(j6, "ficha.txt", "texto seis");
    const previos = ["Documento Cliente Legado.docx", "Documento Cliente Legado (v1).docx"];
    for (const n of previos) await m.storage.put(`${m.raiz}/${CARPETA_LEGADO}/${n}`, Buffer.from("previo"));
    await m.ok("POST", `jobs/${j6}/process`, { cookie: m.editor });
    await vi.waitFor(async () => expect(["generada", "error_extraccion", "error_generacion"]).toContain((await m.registro(j6)).status), { timeout: 20_000, interval: 25 });
    const job = await m.registro(j6);
    expect(job.status, job.error).toBe("generada");
    expect(job.outputs[0].deliveredTo).toMatch(/Cliente Legado\/Documento Cliente Legado \(v1\) \(2\)\.docx$/);
    for (const n of previos) expect(await m.texto(`${CARPETA_LEGADO}/${n}`), n).toBe("previo");
  }, 30_000);
});

describe("RF-62 · SDK", () => {
  it("C13 · el SDK manda filtros, archivo y recuperación", async () => {
    const llamadas: Array<{ url: string; init: RequestInit }> = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      llamadas.push({ url: String(url), init });
      return new Response(JSON.stringify({ items: [], total: 0, page: 1, pageSize: 20 }), { status: 200 });
    });
    const listar = api.listJobs as unknown as (q: Record<string, unknown>) => Promise<unknown>;
    const editar = api.updateJob as unknown as (id: string, patch: Record<string, unknown>) => Promise<unknown>;
    await listar({ q: "ana", selections: { mutuarias: "cat_1", proyectos: "cat_2" }, archived: true });
    await listar({ archived: false });
    await editar("job_1", { archived: true });

    expect(llamadas).toHaveLength(3);
    const [primera, segunda, tercera] = llamadas;
    expect(primera.url).toContain("/jobs?");
    const p = new URL(primera.url, "http://localhost").searchParams;
    expect(Object.fromEntries(p)).toEqual({ q: "ana", "sel.mutuarias": "cat_1", "sel.proyectos": "cat_2", archived: "1" });
    expect(primera.url).not.toContain("selections");
    expect(primera.url).not.toContain("object");
    expect(segunda.url).toContain("/jobs?");
    expect(new URL(segunda.url, "http://localhost").searchParams.has("archived")).toBe(false);
    expect(tercera.init.method).toBe("PATCH");
    expect(tercera.url).toMatch(/\/jobs\/job_1$/);
    expect(tercera.init.body).toBe('{"archived":true}');
  });
});
