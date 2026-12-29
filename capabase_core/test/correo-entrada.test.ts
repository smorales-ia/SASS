/**
 * Tarea 66 · bloque 3 · RF-69 · correo de visto bueno (C1 a C21). Pack de prueba sin términos de rubro, `MemoryStore`
 * (C7 también `FileStore` y `PostgresStore` con PGlite), `LocalStorage` temporal, `LocalGateway` y `fetch` doble: ninguna
 * llamada a la red. Datos inventados (RN-12).
 *
 * Los registros de `correos_entrada` se miran solo por lo que la spec fija (`id`, `jobId`, `messageId`, `deMiembro`,
 * `attachmentPath`); el estado se busca entre sus valores, sin suponer el nombre del campo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers, type Store } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { leerAviso } from "../src/entrada/brevo";
import type { Job, Pack, Session } from "../src/types";

const DIA = 86_400_000;
const SECRETO = "s".repeat(40);
const CLAVE = "k".repeat(20);
const NO_HAY_RUTA = { error: "Ruta no encontrada" };
const TEXTO_ADJUNTO = "Comprador Persona Prueba Uno, RUT 12.345.678-5";

type JobE = Job & { stage?: string; stageHistory?: Array<{ stage: string; by: string }>; assignee?: string };
type Cotejo = { id: string; configId: string; fileName: string; mailId?: string; correo?: Record<string, unknown> };
type Registro = { id: string; jobId?: string; messageId?: string; deMiembro?: boolean; attachmentPath?: string } & Record<string, unknown>;
type Item = { id: string; from: string; subject: string; receivedAt: string; attachmentName: string | null; reason: string };

function packPrueba(conEntrada = true): Pack {
  const plantilla = (id: string) => ({
    id,
    name: `Plantilla ${id}`,
    description: "Plantilla fija de prueba",
    category: "Pruebas",
    mode: "fixed" as const,
    review: "required" as const,
    fields: ["cliente.nombre", "cliente.rut"],
    renderBlocks: () => [{ type: "paragraph" as const, runs: [{ text: `Documento de prueba ${id}` }] }],
    fileName: () => `Documento ${id}`,
  });
  return {
    id: "entrada",
    name: "Pack de entrada",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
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
          { key: "correo", label: "Correo", type: "email" },
        ],
      },
    ],
    templates: [plantilla("doc"), plantilla("otra")],
    compare: [{ id: "rev", name: "Revisión", fields: ["cliente.nombre", "cliente.rut"], approvalText: "Se aprueba." }],
    stages: [
      { id: "inicio", label: "Inicio" },
      { id: "en_rev", label: "En revisión", enters: [{ on: "compare-inbound:rev", from: ["con_obs"] }] },
      { id: "con_obs", label: "Con observaciones" },
      { id: "cerrado", label: "Cerrado" },
    ],
    ...(conEntrada
      ? {
          inbound: {
            compareId: "rev",
            templates: ["doc"],
            senderCatalog: "emisores",
            senderField: "correo",
            matchFields: ["cliente.rut", "cliente.nombre"],
            reviewPath: "/x/{id}/rev",
          },
        }
      : {}),
  } as Pack;
}

// ───────────── utilidades ─────────────
type Handlers = ReturnType<typeof createHandlers>;
type Init = { cookie?: string; body?: unknown; crudo?: BodyInit; headers?: Record<string, string>; form?: FormData };

async function llamar(h: Handlers, metodo: string, ruta: string, init: Init = {}) {
  const [p] = ruta.split("?");
  const body = init.form ?? init.crudo ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined);
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.cookie ? { cookie: init.cookie, origin: "http://localhost" } : {}),
      ...(init.body !== undefined || init.crudo !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
    body,
    ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
  } as RequestInit);
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: p.split("/") }) });
}

/** Cada token de adjunto responde con su texto; `estado` distinto de 200 simula la caída de la descarga */
const adjuntos = new Map<string, { texto: string; estado: number }>();
let descargas: Array<{ url: string; init: RequestInit }> = [];

beforeEach(() => {
  adjuntos.clear();
  adjuntos.set("tok-1", { texto: TEXTO_ADJUNTO, estado: 200 });
  descargas = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: unknown, init: RequestInit = {}) => {
      descargas.push({ url: String(url), init });
      const a = adjuntos.get(String(url).split("/").pop() ?? "");
      return a ? new Response(a.texto, { status: a.estado }) : new Response("", { status: 404 });
    }),
  );
  vi.stubEnv("CORREO_ENTRADA_DOMINIO", "entrada.prueba");
  vi.stubEnv("CORREO_ENTRADA_SECRETO", SECRETO);
  vi.stubEnv("BREVO_API_KEY", CLAVE);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba");
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

const cierres: Array<() => Promise<unknown>> = [];
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const c of cierres.splice(0).reverse()) await c();
});

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    if (Date.now() - t0 > 20_000) throw new Error(`timeout esperando ${estados} (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 30));
  }
}

async function armar(opts: { store?: Store; conEntrada?: boolean; reportarError?: (e: unknown, c: unknown) => void } = {}) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "correo-entrada-"));
  cierres.push(() => fs.rm(tmp, { recursive: true, force: true }));
  const store = opts.store ?? new MemoryStore();
  const storage = new LocalStorage(path.join(tmp, "files"));
  const app = new Capabase({
    pack: packPrueba(opts.conEntrada ?? true),
    dataDir: tmp,
    store,
    storage,
    gateway: new LocalGateway(),
    secret: "secreto-de-prueba",
    ...(opts.reportarError ? { reportarError: opts.reportarError } : {}),
  });
  await app.whenReady();
  const h = createHandlers(app);

  const entrar = async (email: string) => {
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  };
  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cuerpo = (await res.json()) as { org: { id: string }; user: { id: string } };
    // persona anterior a la verificación de correo: sin `correoVerificado`
    await store.collection<{ id: string; correoVerificado?: boolean }>("users").update(cuerpo.user.id, (u) => {
      delete u.correoVerificado;
    });
    return { oid: cuerpo.org.id, userId: cuerpo.user.id, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  };
  const admin = await registrar("Empresa Prueba", "admin@prueba.test");
  const otra = await registrar("Otra Prueba", "admin-b@prueba.test");
  const alta = async (id: string, email: string, role: string, extra: Record<string, unknown> = {}) => {
    await store.collection<{ id: string }>("users").insert({ id, orgId: admin.oid, email, name: id, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString(), ...extra } as never);
    return { userId: id, cookie: await entrar(email) };
  };
  const editor = await alta("usr_editor", "editor@prueba.test", "editor", { correoVerificado: true });
  const lector = await alta("usr_lector", "lector@prueba.test", "lector");
  await alta("usr_nuevo", "nuevo@prueba.test", "editor", { correoVerificado: false });
  const { session: sAdmin } = await app.login("admin@prueba.test", "secreta123");
  const { session: sEditor } = await app.login("editor@prueba.test", "secreta123");
  await app.createCatalogItem(sAdmin, "emisores", { nombre: "Emisor Uno", correo: "vb@emisor.prueba" });

  /** Operación creada por el editor, leída, corregida y aprobada (datos aprobados), en la etapa de partida */
  const operacion = async (o: { nombre?: string; cliente?: string; rut?: string; templateId?: string } = {}) => {
    let j = await app.createJob(sEditor, { templateId: o.templateId ?? "doc", name: o.nombre ?? "Operación Prueba" });
    ({ job: j } = await app.addFiles(sEditor, j.id, [{ name: "ficha.txt", data: Buffer.from("Ficha inventada") }]));
    await app.process(sEditor, j.id);
    await esperar(app, sEditor, j.id, ["pendiente_revision"]);
    await app.reviewFields(sEditor, j.id, {
      "cliente.nombre": { value: o.cliente ?? "Persona Prueba Uno", confirmed: true },
      "cliente.rut": { value: o.rut ?? "12.345.678-5", confirmed: true },
    });
    await app.approve(sEditor, j.id);
    const lista = await esperar(app, sEditor, j.id, ["generada", "error_generacion"]);
    expect(lista.status).toBe("generada");
    return lista.id;
  };
  const leer = async (id: string) => (await app.getJob(sEditor, id)) as JobE;
  const cotejos = async (id: string) => (await leer(id)).comparisons as unknown as Cotejo[];
  const registros = (oid = admin.oid) => store.paraEmpresa(oid).collection<Registro>("correos_entrada").find();
  const bandeja = async (cookie = lector.cookie) => {
    const res = await llamar(h, "GET", "inbox", { cookie });
    expect(res.status).toBe(200);
    return (await res.json()) as { address: string; items: Item[] };
  };
  const direccion = async () => (await bandeja()).address;
  const aviso = (dir: string, extra: Record<string, unknown> = {}) => ({
    items: [
      {
        MessageId: "<m1@emisor.prueba>",
        From: { Address: "vb@emisor.prueba", Name: "Emisor Uno" },
        Recipients: [dir],
        Subject: "Borrador",
        RawTextBody: "Adjunto borrador",
        Attachments: [{ Name: "borrador.txt", ContentType: "text/plain", ContentLength: 80, DownloadToken: "tok-1" }],
        ...extra,
      },
    ],
  });
  const enviar = (body: unknown, secreto = SECRETO) => llamar(h, "POST", `entrada/correo/${secreto}`, { body });
  /** Envía un correo con su propio `MessageId` y, si `adjunto` viene, su propio texto de adjunto; exige 200 */
  let n = 0;
  const correo = async (extra: Record<string, unknown> = {}, adjunto?: string) => {
    n += 1;
    const cambios: Record<string, unknown> = { MessageId: `<c${n}@emisor.prueba>`, ...extra };
    if (adjunto !== undefined) {
      adjuntos.set(`tok-c${n}`, { texto: adjunto, estado: 200 });
      cambios.Attachments = [{ Name: "borrador.txt", ContentType: "text/plain", ContentLength: 80, DownloadToken: `tok-c${n}` }];
    }
    const res = await enviar(aviso(await direccion(), cambios));
    expect(res.status).toBe(200);
  };
  const avisosDe = async (uid: string) => (await app.avisos.listar(admin.oid, uid)).items.filter((a) => a.evento === "trabajo_listo");
  const asociar = (id: string, jobId: string, cookie = editor.cookie) => llamar(h, "POST", `inbox/${id}/associate`, { cookie, body: { jobId } });

  return { app, store, storage, h, admin, otra, editor, lector, sEditor, operacion, leer, cotejos, registros, bandeja, direccion, aviso, enviar, correo, avisosDe, asociar };
}

type Mundo = Awaited<ReturnType<typeof armar>>;

/** Los seis correos de C14 (a–f) sobre dos operaciones iguales, una archivada y otra de plantilla `otra` */
async function porAsociar(m: Mundo) {
  const uno = await m.operacion();
  const dos = await m.operacion({ nombre: "Operación Prueba Dos" });
  const archivada = await m.operacion({ nombre: "Archivada", rut: "22.222.222-2" });
  expect((await llamar(m.h, "PATCH", `jobs/${archivada}`, { cookie: m.editor.cookie, body: { archived: true } })).status).toBe(200);
  const otraPlantilla = await m.operacion({ nombre: "Otra plantilla", rut: "22.222.222-2", templateId: "otra" });
  const esperaUnInstante = () => new Promise((r) => setTimeout(r, 5));
  const uno_adjunto = (Name: string, ContentLength: number) => ({ Attachments: [{ Name, ContentType: "application/octet-stream", ContentLength, DownloadToken: `tok-${Name}` }] });

  await m.correo({ Attachments: [] }); // a
  await esperaUnInstante();
  await m.correo({}, "RUT 99.999.999-9"); // b
  await esperaUnInstante();
  await m.correo({}, "RUT 12.345.678-5"); // c
  await esperaUnInstante();
  await m.correo({}, "RUT 22.222.222-2"); // d
  await esperaUnInstante();
  await m.correo(uno_adjunto("datos.zip", 80)); // e
  await esperaUnInstante();
  await m.correo(uno_adjunto("grande.txt", m.app.maxFileBytes + 1)); // f

  const items = (await m.bandeja()).items;
  expect(items).toHaveLength(6);
  const [f, e, d, c, b, a] = items;
  return { uno, dos, archivada, otraPlantilla, items, a, b, c, d, e, f };
}

describe("RF-69 · dirección y apagado", () => {
  it("C1 · cada empresa tiene una dirección propia y estable", async () => {
    const m = await armar();
    const primera = await m.bandeja();
    const segunda = await m.bandeja();
    const deB = await m.bandeja(m.otra.cookie);
    expect(primera.address).toMatch(/^[a-z0-9]{26,}@entrada\.prueba$/);
    expect(segunda.address).toBe(primera.address);
    expect(primera.items).toEqual([]);
    expect(segunda.items).toEqual([]);
    expect(deB.address).toMatch(/^[a-z0-9]{26,}@entrada\.prueba$/);
    expect(deB.address).not.toBe(primera.address);
  });

  it("C2 · sin las variables o sin inbound no existe y el cotejo a mano sigue", async () => {
    // gemelo de presencia: con todo configurado las dos rutas existen
    const con = await armar();
    expect((await llamar(con.h, "GET", "inbox", { cookie: con.editor.cookie })).status).toBe(200);
    expect((await con.enviar(con.aviso("nadie@entrada.prueba"))).status).toBe(200);

    for (const caso of ["sin dominio", "sin secreto", "sin inbound"]) {
      vi.stubEnv("CORREO_ENTRADA_DOMINIO", caso === "sin dominio" ? "" : "entrada.prueba");
      vi.stubEnv("CORREO_ENTRADA_SECRETO", caso === "sin secreto" ? "" : SECRETO);
      const m = await armar({ conEntrada: caso !== "sin inbound" });
      const lista = await llamar(m.h, "GET", "inbox", { cookie: m.editor.cookie });
      expect(lista.status, caso).toBe(404);
      expect(await lista.json(), caso).toEqual(NO_HAY_RUTA);
      const post = await m.enviar(m.aviso("nadie@entrada.prueba"));
      expect(post.status, caso).toBe(404);
      expect(await post.json(), caso).toEqual(NO_HAY_RUTA);
      const jobId = await m.operacion();
      const form = new FormData();
      form.append("file", new File([TEXTO_ADJUNTO], "borrador.txt"));
      form.append("configId", "rev");
      const cotejo = await llamar(m.h, "POST", `jobs/${jobId}/compare`, { cookie: m.editor.cookie, form });
      expect(cotejo.status, caso).toBe(200);
      expect(((await cotejo.json()) as Cotejo).configId, caso).toBe("rev");
    }
    expect(descargas).toEqual([]);
  }, 60_000);
});

describe("RF-69 · la ruta pública, en su orden", () => {
  it("C3 · secreto, tope y JSON antes de escribir", async () => {
    const m = await armar();
    await m.operacion();
    const dir = await m.direccion();

    const ajeno = await m.enviar(m.aviso(dir), "otro-secreto");
    expect(ajeno.status).toBe(404);
    expect(await ajeno.json()).toEqual(NO_HAY_RUTA);

    const declarado = await llamar(m.h, "POST", `entrada/correo/${SECRETO}`, { crudo: JSON.stringify(m.aviso(dir)), headers: { "content-length": "1048577" } });
    expect(declarado.status).toBe(413);
    expect(await declarado.json()).toEqual({ error: "La notificación es demasiado grande" });

    let resto = 1_100_000;
    const trozos = new ReadableStream<Uint8Array>({
      pull(c) {
        if (resto <= 0) return c.close();
        const n = Math.min(resto, 65_536);
        resto -= n;
        c.enqueue(new Uint8Array(n).fill(32));
      },
    });
    const largo = await llamar(m.h, "POST", `entrada/correo/${SECRETO}`, { crudo: trozos });
    expect(largo.status).toBe(413);
    expect(await largo.json()).toEqual({ error: "La notificación es demasiado grande" });

    const roto = await llamar(m.h, "POST", `entrada/correo/${SECRETO}`, { crudo: "no es json" });
    expect(roto.status).toBe(400);
    expect(await roto.json()).toEqual({ error: "Algo no salió bien. Inténtalo de nuevo." });

    expect(descargas).toEqual([]);
    expect(await m.registros()).toEqual([]);
  }, 30_000);

  it("C4 · destinatario desconocido, remitente no autorizado o sin MessageId: no se escribe nada", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    const dir = await m.direccion();
    const uno = (id: string | undefined, extra: Record<string, unknown>) => ({ ...m.aviso(dir).items[0], MessageId: id, ...extra });
    const res = await m.enviar({
      items: [
        uno("<a@emisor.prueba>", { Recipients: ["nadie@entrada.prueba"] }),
        uno("<b@emisor.prueba>", { From: { Address: "otro@ajeno.prueba" } }),
        uno(undefined, {}),
        uno("<d@emisor.prueba>", { From: { Address: "lector@prueba.test" } }),
        uno("<e@emisor.prueba>", { From: { Address: "nuevo@prueba.test" } }),
        uno("<f@emisor.prueba>", { From: { Address: "admin-b@prueba.test" } }),
      ],
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(descargas).toEqual([]);
    expect(await m.registros()).toEqual([]);
    expect(await m.cotejos(jobId)).toEqual([]);
  }, 30_000);

  it("C5 · mayúsculas y dirección en To", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    const dir = await m.direccion();
    const res = await m.enviar(m.aviso(dir, { From: { Address: "VB@Emisor.Prueba" }, Recipients: [], To: [{ Address: dir.toUpperCase() }] }));
    expect(res.status).toBe(200);
    expect(await m.cotejos(jobId)).toHaveLength(1);
  }, 30_000);

  it("C6 · cuenta suspendida: se ignora", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    const dir = await m.direccion();
    const subs = m.store.paraEmpresa(m.admin.oid).collection<{ id: string; estado: string; suspendidaPor?: string }>("suscripciones");
    const lista = await subs.find();
    expect(lista).toHaveLength(1);
    await subs.update(lista[0].id, (x) => {
      x.estado = "suspendida";
      x.suspendidaPor = "operador";
    });
    const res = await m.enviar(m.aviso(dir));
    expect(res.status).toBe(200);
    expect(descargas).toEqual([]);
    expect(await m.registros()).toEqual([]);
    expect(await m.cotejos(jobId)).toEqual([]);
  }, 30_000);
});

const almacenes: Array<{ nombre: string; crear: () => Promise<Store> }> = [
  { nombre: "MemoryStore", crear: async () => new MemoryStore() },
  {
    nombre: "FileStore",
    crear: async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "correo-db-"));
      cierres.push(() => fs.rm(dir, { recursive: true, force: true }));
      return new FileStore(dir);
    },
  },
  {
    nombre: "PostgresStore",
    crear: async () => {
      const db = await PGlite.create();
      cierres.push(() => db.close());
      return new PostgresStore(db);
    },
  },
];

describe("RF-69 · una sola coincidencia", () => {
  it.each(almacenes)("C7 · coincidencia única: coteja, asocia y avisa una sola vez ($nombre)", async ({ crear }) => {
    const m = await armar({ store: await crear() });
    const jobId = await m.operacion();
    const cuerpo = m.aviso(await m.direccion());

    const primero = await m.enviar(cuerpo);
    expect(primero.status).toBe(200);
    // todo ya está al volver el primer POST
    const lista = await m.registros();
    expect(lista).toHaveLength(1);
    const job = await m.leer(jobId);
    const cots = job.comparisons as unknown as Cotejo[];
    expect(cots).toHaveLength(1);
    expect(cots[0]).toMatchObject({ configId: "rev", fileName: "borrador.txt", mailId: lista[0].id });
    expect(cots[0].correo).toStrictEqual({ messageId: "<m1@emisor.prueba>", asunto: "Borrador", de: "vb@emisor.prueba" });
    expect(lista[0]).toMatchObject({ jobId, deMiembro: false, messageId: "<m1@emisor.prueba>" });
    expect(Object.values(lista[0])).toContain("asociado");
    expect(JSON.stringify(lista[0])).not.toContain("Adjunto borrador");
    expect(job.audit.filter((a) => a.action === "cotejo").map((a) => a.by)).toEqual(["correo de entrada"]);
    const avisos = await m.avisosDe(m.editor.userId);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({
      asunto: "Un documento espera tu revisión",
      cuerpo: `El trabajo «Operación Prueba» está listo para revisar en https://app.prueba/x/${jobId}/rev.`,
    });

    const repetido = await m.enviar(cuerpo);
    expect(repetido.status).toBe(200);
    expect(descargas).toHaveLength(1);
    expect(descargas[0].url).toBe("https://api.brevo.com/v3/inbound/attachments/tok-1");
    expect(new Headers(descargas[0].init.headers).get("api-key")).toBe(CLAVE);
    expect(await m.registros()).toHaveLength(1);
    expect(await m.cotejos(jobId)).toHaveLength(1);
    expect(await m.avisosDe(m.editor.userId)).toHaveLength(1);
  }, 60_000);

  it("C8 · se asocia por RUT, por nombre o por identificador", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    await m.correo({}, "RUT 12345678-5");
    await m.correo({}, "persona prueba uno");
    await m.correo({ Subject: `Borrador ${jobId.slice(-8).toUpperCase()}` }, "sin datos");
    expect(await m.cotejos(jobId)).toHaveLength(3);
    const lista = await m.registros();
    expect(lista).toHaveLength(3);
    for (const r of lista) {
      expect(r.jobId).toBe(jobId);
      expect(Object.values(r)).toContain("asociado");
    }
  }, 30_000);

  it("C9 · descarga fallida: 500 sin escribir y sin el secreto en el log", async () => {
    const reportarError = vi.fn();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const m = await armar({ reportarError });
    const jobId = await m.operacion();
    const dir = await m.direccion();
    adjuntos.set("tok-1", { texto: "", estado: 500 });
    const res = await m.enviar(m.aviso(dir));
    expect(res.status).toBe(500);
    expect(descargas).toHaveLength(1);
    expect(await m.registros()).toEqual([]);
    expect(await m.cotejos(jobId)).toEqual([]);
    expect((await m.leer(jobId)).stage).toBe("inicio");
    const plano = (llamadas: unknown[][]) => llamadas.flat().map((x) => (x instanceof Error ? `${x.message}\n${x.stack}` : JSON.stringify(x) ?? String(x))).join("\n");
    expect(plano(error.mock.calls)).not.toContain(SECRETO);
    expect(plano(info.mock.calls)).not.toContain(SECRETO);
    expect(plano(reportarError.mock.calls)).not.toContain(SECRETO);
    for (const [, contexto] of reportarError.mock.calls) expect(contexto).toMatchObject({ ruta: "entrada/correo/:secreto" });
  }, 30_000);

  it("C10 · el cotejo lleva ReplyTo y References del correo", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    await m.correo({ ReplyTo: { Address: "respuestas@emisor.prueba" }, Headers: { References: "<hilo-0@emisor.prueba> <hilo-1@emisor.prueba>" } });
    await m.correo({ Headers: [{ Name: "References", Value: "<hilo-0@emisor.prueba>" }] });
    const [uno, dos] = await m.cotejos(jobId);
    expect(uno.correo?.responderA).toBe("respuestas@emisor.prueba");
    expect(uno.correo?.referencias).toEqual(["<hilo-0@emisor.prueba>", "<hilo-1@emisor.prueba>"]);
    expect(dos.correo?.referencias).toEqual(["<hilo-0@emisor.prueba>"]);
  }, 30_000);

  it("C11 · un editor o admin verificado puede reenviar", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    await m.correo({ From: { Address: "Editor@Prueba.test" }, ReplyTo: { Address: "editor@prueba.test" } });
    await m.correo({ From: { Address: "admin@prueba.test" } });
    const cots = await m.cotejos(jobId);
    expect(cots).toHaveLength(2);
    expect(cots.map((c) => c.correo?.de)).toEqual(["Editor@Prueba.test", "admin@prueba.test"]);
    for (const c of cots) {
      expect(c.correo?.deMiembro).toBe(true);
      expect(c.correo).not.toHaveProperty("responderA");
    }
    const lista = await m.registros();
    expect(lista).toHaveLength(2);
    for (const r of lista) {
      expect(r.deMiembro).toBe(true);
      expect(Object.values(r)).toContain("asociado");
    }
  }, 30_000);
});

/** RUT inventado y válido a partir de su número */
function rutDe(numero: number): string {
  let suma = 0;
  let factor = 2;
  for (let n = numero; n > 0; n = Math.floor(n / 10)) {
    suma += (n % 10) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const dv = 11 - (suma % 11);
  return `${numero}-${dv === 11 ? "0" : dv === 10 ? "K" : dv}`;
}

describe("RF-69 · etapa y aviso", () => {
  it("C12 · un correo cotejado lleva a la etapa de revisión y vuelve desde observaciones", async () => {
    const m = await armar();
    const partidas = ["inicio", "con_obs", "cerrado", "en_rev", "inicio"];
    const ids: string[] = [];
    for (const [i, etapa] of partidas.entries()) {
      const rut = rutDe(30_000_001 + i);
      const id = await m.operacion({ nombre: `Operación ${i}`, cliente: `Persona Ficticia ${"ABCDE"[i]}`, rut });
      if (etapa !== "inicio") expect((await llamar(m.h, "PATCH", `jobs/${id}`, { cookie: m.editor.cookie, body: { stage: etapa } })).status).toBe(200);
      ids.push(id);
    }
    const antes = await Promise.all(ids.map((id) => m.leer(id)));
    for (let i = 0; i < 4; i++) await m.correo({}, `RUT ${rutDe(30_000_001 + i)}`);
    const form = new FormData();
    form.append("file", new File([`RUT ${rutDe(30_000_005)}`], "borrador.txt"));
    form.append("configId", "rev");
    expect((await llamar(m.h, "POST", `jobs/${ids[4]}/compare`, { cookie: m.editor.cookie, form })).status).toBe(200);

    const despues = await Promise.all(ids.map((id) => m.leer(id)));
    for (const j of despues) expect(j.comparisons).toHaveLength(1);
    const nuevas = (i: number) => (despues[i].stageHistory ?? []).slice((antes[i].stageHistory ?? []).length).map(({ stage, by }) => ({ stage, by }));
    const eventos = (i: number) =>
      despues[i].audit.slice(antes[i].audit.length).filter((a) => a.action === "etapa").map(({ by, detail }) => ({ by, detail }));
    for (const [i, detail] of [[0, "Inicio → En revisión"], [1, "Con observaciones → En revisión"]] as const) {
      expect(despues[i].stage).toBe("en_rev");
      expect(nuevas(i)).toEqual([{ stage: "en_rev", by: "sistema" }]);
      expect(eventos(i)).toEqual([{ by: "sistema", detail }]);
    }
    for (const [i, etapa] of [[2, "cerrado"], [3, "en_rev"], [4, "inicio"]] as const) {
      expect(despues[i].stage).toBe(etapa);
      expect(nuevas(i)).toEqual([]);
      expect(eventos(i)).toEqual([]);
    }
  }, 90_000);

  it("C13 · el aviso va al responsable o, sin él, a quien creó la operación", async () => {
    const m = await armar();
    const conResponsable = await m.operacion({ nombre: "Con responsable" });
    expect((await llamar(m.h, "PATCH", `jobs/${conResponsable}`, { cookie: m.editor.cookie, body: { assignee: m.admin.userId } })).status).toBe(200);
    const base = await m.operacion({ nombre: "Sin responsable", cliente: "Persona Ficticia Dos", rut: "22.222.222-2" });
    const jobs = m.store.paraEmpresa(m.admin.oid).collection<JobE>("jobs");
    await jobs.update(base, (j) => {
      delete j.assignee;
    });
    expect((await jobs.get(base))?.assignee).toBeUndefined();

    await m.correo({}, "RUT 12.345.678-5");
    await m.correo({}, "RUT 22.222.222-2");

    const delAdmin = await m.avisosDe(m.admin.userId);
    const delEditor = await m.avisosDe(m.editor.userId);
    expect(delAdmin.map((a) => a.cuerpo)).toEqual([expect.stringContaining("«Con responsable»")]);
    expect(delEditor.map((a) => a.cuerpo)).toEqual([expect.stringContaining("«Sin responsable»")]);
  }, 30_000);
});

describe("RF-69 · Por asociar", () => {
  it("C14 · sin adjunto, sin coincidencia o con varias: Por asociar", async () => {
    const m = await armar();
    const p = await porAsociar(m);
    expect(p.items.map((i) => [i.reason, i.attachmentName])).toEqual([
      ["sin_adjunto", null],
      ["sin_adjunto", null],
      ["sin_coincidencia", "borrador.txt"],
      ["varias", "borrador.txt"],
      ["sin_coincidencia", "borrador.txt"],
      ["sin_adjunto", null],
    ]);
    for (const item of p.items) {
      expect(typeof item.id).toBe("string");
      expect(item.from).toBe("vb@emisor.prueba");
      expect(item.subject).toBe("Borrador");
      expect(Number.isNaN(Date.parse(item.receivedAt))).toBe(false);
    }
    for (const id of [p.uno, p.dos, p.archivada, p.otraPlantilla]) {
      const j = await m.leer(id);
      expect(j.comparisons).toEqual([]);
      expect(j.stage).toBe("inicio");
    }
    expect(await m.avisosDe(m.editor.userId)).toEqual([]);
    expect(descargas).toHaveLength(3); // solo b, c y d
    expect(descargas.map((d) => d.url).filter((u) => /datos\.zip|grande\.txt/.test(u))).toEqual([]);
  }, 60_000);

  it("C15 · sin clave del proveedor no se baja el adjunto", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    const m = await armar();
    await m.operacion();
    const res = await m.enviar(m.aviso(await m.direccion(), { MessageId: "<m9@emisor.prueba>" }));
    expect(res.status).toBe(200);
    expect(descargas).toEqual([]);
    expect((await m.bandeja()).items.map((i) => i.reason)).toEqual(["sin_adjunto"]);
  }, 30_000);

  it("C16 · asociar a mano coteja como la persona", async () => {
    const m = await armar();
    const p = await porAsociar(m);
    const antes = await m.leer(p.uno);
    const res = await m.asociar(p.c.id, p.uno);
    expect(res.status).toBe(200);
    const cuerpo = (await res.json()) as { jobId: string; comparison: Cotejo };
    expect(cuerpo.jobId).toBe(p.uno);
    expect(cuerpo.comparison).toMatchObject({ mailId: p.c.id, fileName: "borrador.txt" });
    const registro = (await m.registros()).find((r) => r.id === p.c.id)!;
    expect(cuerpo.comparison.correo?.messageId).toBe(registro.messageId);
    expect(registro.jobId).toBe(p.uno);
    const j = await m.leer(p.uno);
    expect(j.comparisons).toHaveLength(1);
    expect(j.audit.filter((a) => a.action === "cotejo").map((a) => a.by)).toEqual(["editor@prueba.test"]);
    expect(j.stage).toBe("en_rev");
    expect((j.stageHistory ?? []).slice((antes.stageHistory ?? []).length).map(({ stage, by }) => ({ stage, by }))).toEqual([{ stage: "en_rev", by: "sistema" }]);
    expect(await m.avisosDe(m.editor.userId)).toEqual([]);
    expect((await m.bandeja()).items.map((i) => i.id)).not.toContain(p.c.id);
    expect((await m.bandeja()).items).toHaveLength(5);
  }, 60_000);

  it("C17 · asociar sin adjunto solo vincula", async () => {
    const m = await armar();
    const p = await porAsociar(m);
    const res = await m.asociar(p.a.id, p.uno);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ jobId: p.uno, comparison: null });
    const j = await m.leer(p.uno);
    expect(j.comparisons).toEqual([]);
    expect(j.stage).toBe("inicio");
    const registro = (await m.registros()).find((r) => r.id === p.a.id)!;
    expect(registro.jobId).toBe(p.uno);
    expect(Object.values(registro)).toContain("asociado");
  }, 60_000);

  it("C18 · rol, operación inexistente, ya asociado y sin datos", async () => {
    const m = await armar();
    const p = await porAsociar(m);
    const sinDatos = (await m.app.createJob(m.sEditor, { templateId: "doc", name: "Sin datos" })).id;
    const prohibido = { error: "Tu rol no permite esta acción" };

    const a = await m.asociar(p.c.id, p.uno, m.lector.cookie);
    expect(a.status).toBe(403);
    expect(await a.json()).toMatchObject(prohibido);
    const b = await llamar(m.h, "DELETE", `inbox/${p.c.id}`, { cookie: m.lector.cookie });
    expect(b.status).toBe(403);
    expect(await b.json()).toMatchObject(prohibido);
    expect((await m.asociar(p.c.id, "job_inexistente")).status).toBe(404);
    expect((await m.asociar(p.c.id, p.uno)).status).toBe(200);
    expect((await m.asociar(p.c.id, p.uno)).status).toBe(404);
    const e = await m.asociar(p.b.id, sinDatos);
    expect(e.status).toBe(409);
    expect(await e.json()).toMatchObject({ error: "Este trabajo todavía no tiene datos aprobados para cotejar" });
    expect((await m.bandeja()).items.map((i) => i.id)).toContain(p.b.id);
    expect(await m.cotejos(p.uno)).toHaveLength(1);
  }, 60_000);

  it("C19 · descartar borra el correo y su adjunto", async () => {
    const m = await armar();
    const p = await porAsociar(m);
    const registro = (await m.registros()).find((r) => r.id === p.b.id)!;
    expect(await m.storage.exists(registro.attachmentPath!)).toBe(true);
    const res = await llamar(m.h, "DELETE", `inbox/${p.b.id}`, { cookie: m.editor.cookie });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const quedan = await m.registros();
    expect(quedan).toHaveLength(5);
    expect(quedan.map((r) => r.id)).not.toContain(p.b.id);
    expect(await m.storage.exists(registro.attachmentPath!)).toBe(false);
  }, 60_000);

  it("C20 · los no asociados se borran a los 30 días y con la baja de la empresa", async () => {
    const m = await armar();
    await m.operacion();
    const dir = await m.direccion();
    const ahora = new Date(Date.now() + DIA);
    const haceDias = async (dias: number, extra: Record<string, unknown>, adjunto: string) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(ahora.getTime() - dias * DIA));
      adjuntos.set(`tok-d${dias}`, { texto: adjunto, estado: 200 });
      const res = await m.enviar(
        m.aviso(dir, { MessageId: `<d${dias}@emisor.prueba>`, Attachments: [{ Name: "borrador.txt", ContentLength: 80, DownloadToken: `tok-d${dias}` }], ...extra }),
      );
      vi.useRealTimers();
      expect(res.status).toBe(200);
    };
    await haceDias(31, {}, "RUT 99.999.999-9");
    await haceDias(29, {}, "RUT 99.999.999-9");
    await haceDias(40, {}, TEXTO_ADJUNTO);
    const antes = await m.registros();
    expect(antes).toHaveLength(3);
    const viejo = antes.find((r) => r.messageId === "<d31@emisor.prueba>")!;
    expect(await m.storage.exists(viejo.attachmentPath!)).toBe(true);

    const corrida = await m.app.tareas.correr(ahora);
    expect(corrida.tareas.find((t) => t.tarea === "limpieza")?.estado).toBe("corrida");
    expect((await m.registros()).map((r) => r.messageId).sort()).toEqual(["<d29@emisor.prueba>", "<d40@emisor.prueba>"]);
    expect(await m.storage.exists(viejo.attachmentPath!)).toBe(false);

    const baja = await llamar(m.h, "DELETE", "org", { cookie: m.admin.cookie, body: { confirmacion: "Empresa Prueba" } });
    expect(baja.status).toBe(200);
    expect(await m.registros()).toEqual([]);
    const despues = await m.enviar(m.aviso(dir, { MessageId: "<tarde@emisor.prueba>" }));
    expect(despues.status).toBe(200);
    expect(await m.registros()).toEqual([]);
  }, 60_000);

  it("C21 · sin términos del rubro en lo común", async () => {
    const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "entrada");
    const archivos = (await fs.readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith(".ts"));
    expect(archivos).toEqual(expect.arrayContaining(["brevo.ts", "correo-entrada.ts"]));
    for (const nombre of ["brevo.ts", "correo-entrada.ts"]) {
      const fuente = await fs.readFile(path.join(dir, nombre), "utf8");
      expect(fuente, nombre).not.toMatch(/mutuari|comprador|escritura|notar[ií]a|visto bueno|abogad|\bode\b/i);
    }
  });
});

describe("#84 · nombre del adjunto", () => {
  const CODIFICADO = "Borrador+versi%C3%B3n+-+Pe%C3%B1a+Prueba.txt";
  const LEGIBLE = "Borrador versión - Peña Prueba.txt";

  /** Los nombres que entrega `leerAviso` para un aviso con un adjunto por cada `Name` */
  const nombres = (...names: string[]) =>
    leerAviso({
      items: [
        {
          MessageId: "<m1@emisor.prueba>",
          From: { Address: "vb@emisor.prueba" },
          Recipients: ["nadie@entrada.prueba"],
          Attachments: names.map((Name, i) => ({ Name, ContentLength: 80, DownloadToken: `tok-${i}` })),
        },
      ],
    })![0].adjuntos.map((a) => a.nombre);

  const con = (Name: string, token = "tok-1") => ({ Attachments: [{ Name, ContentType: "text/plain", ContentLength: 80, DownloadToken: token }] });

  it("C1 · leerAviso decodifica el nombre codificado", () => {
    expect(nombres("Borrador+versi%C3%B3n+con+diferencia+-+Pe%C3%B1a+Prueba.pdf")).toEqual(["Borrador versión con diferencia - Peña Prueba.pdf"]);
  });

  it("C2 · Por asociar muestra el nombre decodificado", async () => {
    const m = await armar();
    await m.operacion();
    adjuntos.set("tok-1", { texto: "RUT 99.999.999-9", estado: 200 });
    const res = await m.enviar(m.aviso(await m.direccion(), con(CODIFICADO)));
    expect(res.status).toBe(200);
    expect((await m.bandeja()).items.map((i) => [i.reason, i.attachmentName])).toEqual([["sin_coincidencia", LEGIBLE]]);
    const lista = await m.registros();
    expect(lista).toHaveLength(1);
    expect(lista[0].attachmentName).toBe(LEGIBLE);
    expect(lista[0].attachmentPath).toBe(`orgs/${m.admin.oid}/correos/${lista[0].id}/${LEGIBLE}`);
    expect(await m.storage.exists(lista[0].attachmentPath!)).toBe(true);
  }, 30_000);

  it("C3 · el cotejo usa el nombre decodificado", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    const res = await m.enviar(m.aviso(await m.direccion(), con(CODIFICADO)));
    expect(res.status).toBe(200);
    expect((await m.cotejos(jobId)).map((c) => c.fileName)).toEqual([LEGIBLE]);
  }, 30_000);

  it("C4 · un nombre legible queda igual", () => {
    const legibles = ["Informe final Peña.pdf", "Acción ñandú.docx", "Plan A+B final.txt"];
    expect(nombres(...legibles)).toEqual(legibles);
  });

  it("C5 · un + sin %XX es espacio y %2B es +", () => {
    expect(nombres("Informe+final.txt", "C%2B%2B+notas.txt")).toEqual(["Informe final.txt", "C++ notas.txt"]);
  });

  it("C6 · un % que no se decodifica deja el nombre como llegó", () => {
    const rotos = ["Informe%ZZ+final.txt", "Avance+100%.txt"];
    expect(nombres(...rotos)).toEqual(rotos);
  });

  it("C7 · el correo con un % inválido se procesa", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    const res = await m.enviar(m.aviso(await m.direccion(), con("Informe%ZZ+final.txt")));
    expect(res.status).toBe(200);
    const lista = await m.registros();
    expect(lista).toHaveLength(1);
    expect(lista[0].jobId).toBe(jobId);
    expect((await m.cotejos(jobId)).map((c) => [c.fileName, c.mailId])).toEqual([["Informe%ZZ+final.txt", lista[0].id]]);
  }, 30_000);

  it("C8 · %2F decodificado no saca el adjunto de su carpeta", async () => {
    const m = await armar();
    await m.operacion();
    adjuntos.set("tok-1", { texto: "RUT 99.999.999-9", estado: 200 });
    const res = await m.enviar(m.aviso(await m.direccion(), con("..%2F..%2Fotra%2Fborrador.txt")));
    expect(res.status).toBe(200);
    const seguro = ".._.._otra_borrador.txt";
    expect((await m.bandeja()).items.map((i) => i.attachmentName)).toEqual([seguro]);
    const lista = await m.registros();
    expect(lista).toHaveLength(1);
    expect(lista[0].attachmentPath).toBe(`orgs/${m.admin.oid}/correos/${lista[0].id}/${seguro}`);
    expect((await m.storage.get(lista[0].attachmentPath as string)).toString()).toBe("RUT 99.999.999-9");
  }, 30_000);

  it("C9 · el tipo se detecta con el nombre decodificado", async () => {
    const m = await armar();
    const jobId = await m.operacion();
    const res = await m.enviar(m.aviso(await m.direccion(), con("Borrador+versi%C3%B3n%2Etxt")));
    expect(res.status).toBe(200);
    expect(descargas.map((d) => d.url)).toEqual(["https://api.brevo.com/v3/inbound/attachments/tok-1"]);
    expect((await m.cotejos(jobId)).map((c) => c.fileName)).toEqual(["Borrador versión.txt"]);
  }, 30_000);

  it("C10 · un tipo no admitido tras decodificar sigue sin adjunto", async () => {
    const m = await armar();
    await m.operacion();
    adjuntos.set("tok-datos", { texto: TEXTO_ADJUNTO, estado: 200 });
    const res = await m.enviar(m.aviso(await m.direccion(), con("datos%2Ezip", "tok-datos")));
    expect(res.status).toBe(200);
    expect(descargas).toEqual([]);
    expect((await m.bandeja()).items.map((i) => [i.reason, i.attachmentName])).toEqual([["sin_adjunto", null]]);
    // gemelo de presencia: un tipo admitido sí se baja
    await m.correo();
    expect(descargas.map((d) => d.url)).toEqual(["https://api.brevo.com/v3/inbound/attachments/tok-1"]);
  }, 30_000);
});
