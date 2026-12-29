/**
 * Tarea 65 · RF-66 · propuesta de una operación desde un documento, en el núcleo (C1 a C6 y C8 a C10). Datos
 * inventados (RN-12); base MemoryStore, archivos en una carpeta temporal, `LocalGateway` (o un gateway simulado) y
 * `fetch` simulado: nunca red ni base real. C7 va en `solo-lectura.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { existsSync, promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { api } from "../src/client";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

// ───────────── lo que RF-66 agrega (forma fijada por la spec) ─────────────
type Intake = { titleField: string; groupField: string };
type Plantilla = Pack["templates"][number] & { intake?: Intake };
type Reg = Record<string, any>;
type Ent = { id: string } & Reg;

// ───────────── pack de prueba de la spec (sin términos de un rubro) ─────────────
const plantilla = (id: string, extra: Partial<Plantilla> = {}): Plantilla => ({
  id,
  name: id,
  description: "Plantilla fija",
  category: "Pruebas",
  mode: "fixed",
  review: "none",
  fields: ["cliente.nombre", "cliente.rut"],
  renderBlocks: () => [{ type: "paragraph", runs: [{ text: "Documento de prueba" }] }],
  fileName: () => "Documento de prueba",
  ...extra,
});

const pack: Pack = {
  id: "ingreso",
  name: "Pack de ingreso",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [
    { key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] },
    { key: "cliente.rut", label: "RUT del cliente", type: "rut", aliases: ["RUT"] },
  ],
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
      seed: [
        { nombre: "Emisor Uno", rut: "76.543.210-3" },
        { nombre: "Emisor Dos", rut: "96.555.555-2" },
      ],
    },
    {
      id: "lugares",
      name: "Lugares",
      singular: "Lugar",
      titleField: "nombre",
      fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }],
      seed: [{ nombre: "Lugar Uno" }, { nombre: "Lugar Dos" }],
    },
  ],
  templates: [
    plantilla("doc", {
      requires: [
        { catalog: "emisores", label: "Emisor" },
        { catalog: "lugares", label: "Lugar" },
      ],
      intake: { titleField: "cliente.nombre", groupField: "cliente.rut" },
    }),
    plantilla("informe"),
  ],
};

const ORDEN = "Nombre: Persona Prueba Uno\nRUT: 12.345.678-5\nEmisor: EMISOR UNO\nLugar: lugar dos";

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
  headers?: Record<string, string>;
}

async function mundo(gateway: unknown = new LocalGateway()) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "ingreso-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway, secret: "s", correo, demo: false } as never);
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = async (metodo: string, ruta: string, init: Pedido = {}) => {
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: {
        origin: "http://localhost",
        ...(init.cookie ? { cookie: init.cookie } : {}),
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
      body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    });
    return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
  };

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar("POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    const { session } = await app.login(email, "secreta123");
    return { oid: j.org.id as string, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0], session };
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

  /** `POST templates/<plantilla>/intake` con un archivo en el campo `file` */
  const subir = async (cookie: string, nombre: string, contenido: string | Uint8Array, plantillaId = "doc") => {
    const form = new FormData();
    form.append("file", new File([contenido as BlobPart], nombre));
    const res = await llamar("POST", `templates/${plantillaId}/intake`, { cookie, form });
    return { status: res.status, cuerpo: (await res.json()) as Reg };
  };
  const idDe = async (s: typeof A.session, catalogo: string, nombre: string): Promise<string> => {
    const item = (await app.listCatalog(s, catalogo)).find((i) => (i as unknown as { data: Reg }).data.nombre === nombre);
    expect(item, `${catalogo} › ${nombre}`).toBeDefined();
    return item!.id;
  };
  const trabajos = async (oid: string) => (await store.paraEmpresa(oid).collection<Ent>("jobs").find()).length;

  return { app, store, tmp, llamar, registrar, persona, subir, idDe, trabajos, A, editor, lector };
}

type Mundo = Awaited<ReturnType<typeof mundo>>;

const gatewaySimulado = () => {
  const chat = vi.fn(async () => "{}");
  return { gateway: { provider: "prueba", configured: true, chat }, chat };
};

/** Los cinco archivos de C4, en su orden */
const INASOCIABLES: Array<[string, string | Uint8Array, string]> = [
  ["sin-rut.txt", "Nombre: Persona Prueba Cuatro", "missing"],
  ["rut-malo.txt", "RUT: 11.111.111-2", "missing"],
  ["dos-rut.txt", "RUT: 11.111.111-1\nRUT: 22.222.222-2", "ambiguous"],
  ["falso.pdf", "<html>inventado</html>", "unreadable"],
  ["foto.png", new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), "unreadable"],
];

/** Las llamadas de C1 a C4, todas con respuesta 200 */
async function proponerTodo(m: Mundo) {
  const archivos: Array<[string, string | Uint8Array]> = [
    ["orden.txt", ORDEN],
    ["orden2.txt", "Nombre: Persona Prueba Dos\nRUT: 12345678-5\nEmisor 96555555-2"],
    ["orden3.txt", "Nombre: Persona Prueba Tres\nRUT: 22.222.222-2\nLugar Uno y Lugar Dos"],
    ...INASOCIABLES.map(([n, c]) => [n, c] as [string, string | Uint8Array]),
  ];
  const estados: number[] = [];
  for (const [nombre, contenido] of archivos) estados.push((await m.subir(m.editor, nombre, contenido)).status);
  expect(estados).toEqual(archivos.map(() => 200));
}

describe("RF-66 · proponer una operación desde un documento", () => {
  it("C1 · propone nombre, RUT y los ítems que aparecen en el texto", async () => {
    const m = await mundo();
    const r = await m.subir(m.editor, "orden.txt", ORDEN);
    expect(r.status, JSON.stringify(r.cuerpo)).toBe(200);
    expect(r.cuerpo).toEqual({
      fileName: "orden.txt",
      group: "12.345.678-5",
      title: "Persona Prueba Uno",
      selections: { emisores: await m.idDe(m.A.session, "emisores", "Emisor Uno"), lugares: await m.idDe(m.A.session, "lugares", "Lugar Dos") },
    });
    expect(Object.keys(r.cuerpo)).not.toContain("unmatched");
  }, 30_000);

  it("C2 · el ítem se reconoce por su RUT y el RUT se normaliza", async () => {
    const m = await mundo();
    const r = await m.subir(m.editor, "orden2.txt", "Nombre: Persona Prueba Dos\nRUT: 12345678-5\nEmisor 96555555-2");
    expect(r.status, JSON.stringify(r.cuerpo)).toBe(200);
    expect(r.cuerpo.group).toBe("12.345.678-5");
    expect(r.cuerpo.title).toBe("Persona Prueba Dos");
    expect(r.cuerpo.selections).toEqual({ emisores: await m.idDe(m.A.session, "emisores", "Emisor Dos") });
  }, 30_000);

  it("C3 · con ninguno o con varios ítems no se propone nada", async () => {
    const m = await mundo();
    const r = await m.subir(m.editor, "orden3.txt", "Nombre: Persona Prueba Tres\nRUT: 22.222.222-2\nLugar Uno y Lugar Dos");
    expect(r.status, JSON.stringify(r.cuerpo)).toBe(200);
    expect(r.cuerpo.group).toBe("22.222.222-2");
    expect(r.cuerpo.selections).toEqual({});
  }, 30_000);

  it("C4 · lo que no se puede asociar sale con su motivo, sin adivinar ni usar la IA", async () => {
    const { gateway, chat } = gatewaySimulado();
    const m = await mundo(gateway);
    const vistas: Reg[] = [];
    for (const [nombre, contenido] of INASOCIABLES) {
      const r = await m.subir(m.editor, nombre, contenido);
      vistas.push({ nombre, status: r.status, group: r.cuerpo.group, selections: r.cuerpo.selections, unmatched: r.cuerpo.unmatched });
      if (nombre === "sin-rut.txt") expect(r.cuerpo.title).toBe("Persona Prueba Cuatro");
    }
    expect(vistas).toEqual(INASOCIABLES.map(([nombre, , motivo]) => ({ nombre, status: 200, group: null, selections: {}, unmatched: motivo })));
    expect(chat).toHaveBeenCalledTimes(0);
  }, 60_000);

  it("C5 · proponer no escribe nada", async () => {
    const m = await mundo();
    const archivos = async () => (await fs.readdir(m.tmp, { recursive: true })).map(String).sort();
    const antes = { archivos: await archivos(), bitacora: await m.app.audit(m.A.session) };
    expect(await m.trabajos(m.A.oid)).toBe(0);
    await proponerTodo(m);
    expect(await m.trabajos(m.A.oid)).toBe(0);
    expect(await archivos()).toEqual(antes.archivos);
    expect(await m.app.audit(m.A.session)).toEqual(antes.bitacora);
  }, 60_000);

  it("C6 · rol, archivo, formato, plantilla y tope", async () => {
    const m = await mundo();
    const sinArchivo = new FormData();
    sinArchivo.append("otro", "texto inventado");
    const conArchivo = () => {
      const f = new FormData();
      f.append("file", new File(["texto inventado"], "orden.txt"));
      return f;
    };
    const cuerpoDe = async (res: Response) => ({ status: res.status, cuerpo: await res.json().catch(() => null) });

    expect(await m.subir(m.lector, "orden.txt", ORDEN), "(a) lector").toEqual({ status: 403, cuerpo: { error: "Tu rol no permite esta acción" } });
    expect(await cuerpoDe(await m.llamar("POST", "templates/doc/intake", { cookie: m.editor, form: sinArchivo })), "(b) sin file").toEqual({ status: 400, cuerpo: { error: "No llegó ningún archivo" } });
    expect(await m.subir(m.editor, "datos.zip", "texto inventado"), "(c) formato").toEqual({ status: 400, cuerpo: { error: "Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto." } });
    expect(await m.subir(m.editor, "orden.txt", ORDEN, "otra"), "(d) plantilla que no existe").toEqual({ status: 404, cuerpo: { error: "La plantilla no existe" } });
    expect(await m.subir(m.editor, "orden.txt", ORDEN, "informe"), "(e) plantilla sin intake").toEqual({ status: 400, cuerpo: { error: "Esta plantilla no admite crear desde un documento." } });
    const grande = await m.llamar("POST", "templates/doc/intake", { cookie: m.editor, form: conArchivo(), headers: { "content-length": String(m.app.maxFileBytes + 1024 * 1024) } });
    expect(grande.status, "(f) tope").toBe(413);
    expect(await m.trabajos(m.A.oid)).toBe(0);
  }, 30_000);

  it("C8 · la propuesta solo usa ítems de la propia empresa", async () => {
    const m = await mundo();
    const exclusivo = (await m.app.createCatalogItem(m.A.session, "emisores", { nombre: "Emisor Exclusivo A" })).id;
    const B = await m.registrar("Empresa Ajena", "admin@ajena.test");
    const editorB = await m.persona(B.oid, "editor@ajena.test", "editor");
    const texto = "Nombre: Persona Prueba\nRUT: 12.345.678-5\nEmisor: Emisor Exclusivo A";

    const propia = await m.subir(m.editor, "orden.txt", texto);
    expect(propia.status, JSON.stringify(propia.cuerpo)).toBe(200);
    expect(propia.cuerpo.selections).toEqual({ emisores: exclusivo }); // gemelo de presencia: en A sí se propone
    const ajena = await m.subir(editorB, "orden.txt", texto);
    expect(ajena.status, JSON.stringify(ajena.cuerpo)).toBe(200);
    expect(ajena.cuerpo.selections).toEqual({});

    expect(RUTAS).toContainEqual(expect.objectContaining({ metodo: "POST", patron: "templates/:id/intake", sesion: true }));
    const CASOS: string = "./aislamiento/casos-ingreso";
    const { casos } = (await import(/* @vite-ignore */ CASOS)) as { casos: Array<{ clave: string; tipo: string }> };
    expect(casos.filter((c) => c.clave === "POST templates/:id/intake").map((c) => c.tipo)).toEqual(["propio"]);
  }, 30_000);

  it("C9 · packInfo y SDK", async () => {
    const m = await mundo();
    const res = await m.llamar("GET", "pack", { cookie: m.editor });
    expect(res.status).toBe(200);
    const { templates } = (await res.json()) as { templates: Array<{ id: string; intake?: Intake }> };
    expect(templates.find((t) => t.id === "doc")?.intake).toEqual({ titleField: "cliente.nombre", groupField: "cliente.rut" });
    const informe = templates.find((t) => t.id === "informe");
    expect(informe).toBeDefined();
    expect(Object.keys(informe!)).not.toContain("intake");

    const propuesta = { fileName: "orden.txt", group: "12.345.678-5", title: "Persona Prueba", selections: { emisores: "e1" } };
    const falso = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(propuesta), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", falso);
    const sdk = api as unknown as { proposeFromFile?: (templateId: string, file: File) => Promise<unknown> };
    expect(sdk.proposeFromFile, "api.proposeFromFile").toBeTypeOf("function");
    const resultado = await sdk.proposeFromFile!("doc", new File(["texto inventado"], "orden.txt"));
    expect(resultado).toEqual(propuesta);
    expect(falso).toHaveBeenCalledTimes(1);
    const [url, init] = falso.mock.calls[0];
    expect(url.endsWith("/templates/doc/intake"), url).toBe(true);
    expect(init?.method).toBe("POST");
    const enviado = (init?.body as FormData).get("file") as File;
    expect(enviado.name).toBe("orden.txt");
    expect(await enviado.text()).toBe("texto inventado");
  }, 30_000);

  it("C10 · sin términos del rubro en lo común", async () => {
    const ruta = fileURLToPath(new URL("../src/ingreso/propuesta.ts", import.meta.url));
    expect(existsSync(ruta), "src/ingreso/propuesta.ts").toBe(true);
    const fuente = await fs.readFile(ruta, "utf8");
    expect(fuente).toContain("export ");
    expect(fuente.match(/mutuari|proyecto|comprador|escritura|notar[ií]a|\bode\b/i)).toBeNull();
  });
});
