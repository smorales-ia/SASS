/**
 * Tarea 67 · bloque 1 · RF-79 · el motor lee y genera por la cola persistente (C8 a C18). `MemoryStore`, `LocalStorage`
 * temporal y `LocalGateway` (sin IA ni red). Datos inventados (RO-86). Las esperas usan `node:timers/promises`, que los
 * temporizadores simulados no tocan.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { setTimeout as esperaReal } from "node:timers/promises";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Job, Pack, Session } from "../src/types";

const PROCESO_INTERRUMPIDO = "El proceso se interrumpió. Tus archivos están a salvo; puedes reintentar.";
const NO_LEIDOS = "No pudimos leer los datos de tus archivos. Tus archivos están a salvo.";
const NINGUN_ARCHIVO_LEIDO = "No pudimos leer ninguno de los archivos. Revisa que no estén dañados o protegidos.";
/** S4 de la spec; `cola.test.ts` › C5 comprueba que la constante exportada vale lo mismo */
const PLAZO_TOMA_MS = 15 * 60_000;
const T0 = new Date("2026-12-26T15:00:00.000Z").getTime();

// ───────────── forma que la spec agrega (RF-79 §3) ─────────────
type Trabajo = { id: string; tipo: string; orgId: string; jobId: string; por: string; estado: string; intentos: number; servidor?: string; vence?: string; creado: string };
type ColaDelMotor = { encolar(...a: unknown[]): Promise<unknown>; soltar(...a: unknown[]): Promise<unknown> };
const colaDe = (app: Capabase) => (app as unknown as { cola: ColaDelMotor }).cola;

const pack: Pack = {
  id: "cola",
  name: "Pack de cola",
  branding: { productName: "Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [{ key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] }],
  catalogs: [],
  templates: [
    {
      id: "doc", name: "Documento", description: "Plantilla de prueba", category: "Pruebas", mode: "fixed", review: "required",
      fields: ["cliente.nombre"],
      renderBlocks: (d: Record<string, unknown>) => [{ type: "paragraph" as const, runs: [{ text: `Documento ${String((d.cliente as { nombre?: string } | undefined)?.nombre ?? "")}` }] }],
      fileName: () => "Documento",
    },
  ],
} as unknown as Pack;

// ───────────── almacenamientos de prueba ─────────────
/** `get` de los archivos subidos (`vigilados`) pasa por `alLeer`; todo lo demás va al disco */
class StorageDePrueba extends LocalStorage {
  readonly vigilados = new Set<string>();
  leidas: string[] = [];
  alLeer: (rel: string, veces: number) => Promise<void> = async () => undefined;
  override async get(rel: string): ReturnType<LocalStorage["get"]> {
    if (this.vigilados.has(rel)) {
      this.leidas.push(rel);
      await this.alLeer(rel, this.leidas.length);
    }
    return super.get(rel);
  }
}

const dirs: string[] = [];
const liberadores: Array<() => void> = [];

/** «Almacenamiento colgado»: la lectura del archivo subido no responde hasta `liberar()` */
function colgar(storage: StorageDePrueba) {
  let liberar!: () => void;
  const compuerta = new Promise<void>((r) => (liberar = r));
  storage.alLeer = () => compuerta;
  liberadores.push(liberar);
  return liberar;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});
afterEach(async () => {
  for (const l of liberadores.splice(0)) l();
  await esperaReal(100);
  vi.restoreAllMocks();
  vi.useRealTimers();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true, maxRetries: 3 });
});

// ───────────── utilidades ─────────────
type Mundo = { app: Capabase; store: MemoryStore; storage: StorageDePrueba; dir: string };
type Empresa = { oid: string; s: Session; email: string; cookie: string };
type Handlers = ReturnType<typeof createHandlers>;

async function motor(store = new MemoryStore(), dir?: string): Promise<Mundo> {
  if (!dir) {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "cola-motor-"));
    dirs.push(dir);
  }
  const storage = new StorageDePrueba(path.join(dir, "files"));
  const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "secreto-de-prueba" });
  return { app, store, storage, dir };
}

async function llamar(h: Handlers, metodo: "GET" | "POST", ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function empresa(app: Capabase, letra: "A" | "B" | "C"): Promise<Empresa> {
  const email = `admin@${letra.toLowerCase()}.prueba.test`;
  const res = await llamar(createHandlers(app), "POST", "auth/register", { body: { orgName: `Empresa ${letra}`, name: "Admin Prueba", email, password: "secreta123" } });
  expect(res.status).toBe(201);
  const { org } = (await res.json()) as { org: { id: string } };
  const { session } = await app.login(email, "secreta123");
  return { oid: org.id, s: session, email, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
}

/** Un documento con un archivo; su ruta queda vigilada en el almacenamiento de `w` */
async function documento(w: Mundo, e: Empresa, archivo = "ficha.txt", data = Buffer.from("Nombre: Ana Prueba")) {
  const j = await w.app.createJob(e.s, { templateId: "doc", name: "Ana Prueba" });
  const { job } = await w.app.addFiles(e.s, j.id, [{ name: archivo, data }]);
  expect(job.files).toHaveLength(1);
  w.storage.vigilados.add(job.files[0].path);
  return job;
}

const cola = async (store: MemoryStore) => (await store.collection<Trabajo>("cola_trabajos").find()).sort((a, b) => a.creado.localeCompare(b.creado));
const enCurso = (l: Trabajo[]) => l.filter((x) => x.estado === "en_curso");
const pendientes = (l: Trabajo[]) => l.filter((x) => x.estado === "pendiente");

/** Reintenta hasta que `listo` o se acaben ~4 s reales; devuelve lo último leído (la aserción la hace quien llama) */
async function hasta<T>(leer: () => Promise<T>, listo: (x: T) => boolean): Promise<T> {
  let x = await leer();
  for (let i = 0; i < 200 && !listo(x); i++) {
    await esperaReal(20);
    x = await leer();
  }
  return x;
}
const registro = async (store: MemoryStore, oid: string, id: string) => (await store.paraEmpresa(oid).collection<Job>("jobs").get(id))!;
const enEstado = (store: MemoryStore, oid: string, id: string, ...estados: string[]) => hasta(() => registro(store, oid, id), (j) => estados.includes(j.status));
const colaVacia = (store: MemoryStore) => hasta(() => cola(store), (l) => l.length === 0);
const confirmar = async (w: Mundo, e: Empresa, id: string) => {
  const j = await w.app.getJob(e.s, id);
  const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
  if (pend.length) await w.app.reviewFields(e.s, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
};

/** C10: motor colgado con un documento en cada empresa A, B y C, los tres en `process` */
async function tresEmpresasColgadas(tic: () => unknown = () => esperaReal(2)) {
  const w = await motor();
  await w.app.whenReady();
  const liberar = colgar(w.storage);
  const a = await empresa(w.app, "A");
  const b = await empresa(w.app, "B");
  const c = await empresa(w.app, "C");
  const docA = await documento(w, a);
  const docB = await documento(w, b);
  const docC = await documento(w, c);
  await w.app.process(a.s, docA.id);
  await tic(); // `creado` distinto en cada trabajo: el orden de toma es el de encolado
  await w.app.process(b.s, docB.id);
  await tic();
  await w.app.process(c.s, docC.id);
  await hasta(() => cola(w.store), (l) => enCurso(l).length >= 2);
  await esperaReal(150);
  const filas = await cola(w.store);
  expect(enCurso(filas).map((x) => x.id).sort()).toEqual([`leer:${docA.id}`, `leer:${docB.id}`].sort());
  expect(pendientes(filas).map((x) => x.id)).toEqual([`leer:${docC.id}`]);
  return { w, liberar, a, b, c, docA, docB, docC, filas };
}

describe("RF-79 · leer y generar pasan por la cola", () => {
  it("C8 · leer y generar pasan por la cola", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const w = await motor();
    await w.app.whenReady();
    const a = await empresa(w.app, "A");
    const doc = await documento(w, a);
    expect(colaDe(w.app), "el motor expone la cola").toBeDefined();
    const encolar = vi.spyOn(colaDe(w.app), "encolar");

    const res = await w.app.process(a.s, doc.id);
    expect(res).toMatchObject({ status: "extrayendo", progress: 2 });
    expect(encolar).toHaveBeenCalledTimes(1);
    expect(encolar.mock.calls[0][0]).toEqual({ tipo: "leer", orgId: a.oid, jobId: doc.id, por: "admin@a.prueba.test" });
    expect((await enEstado(w.store, a.oid, doc.id, "pendiente_revision", "error_extraccion")).status).toBe("pendiente_revision");
    expect(await colaVacia(w.store)).toEqual([]);

    await confirmar(w, a, doc.id);
    await w.app.approve(a.s, doc.id);
    expect(encolar).toHaveBeenCalledTimes(2);
    expect(encolar.mock.calls[1][0]).toEqual({ tipo: "generar", orgId: a.oid, jobId: doc.id, por: "admin@a.prueba.test" });
    const fin = await enEstado(w.store, a.oid, doc.id, "generada", "error_generacion");
    expect(fin.status).toBe("generada");
    expect(fin.outputs).toHaveLength(1);
    expect(await colaVacia(w.store)).toEqual([]);
  });

  it("C9 · ninguna corrida fuera de la cola", async () => {
    const texto = await fs.readFile(path.resolve(__dirname, "../src/engine/capabase.ts"), "utf8");
    expect(texto.includes("createLimiter("), "createLimiter(").toBe(false);
    expect(texto.includes("this.launch("), "this.launch(").toBe(false);
    expect(texto.includes('"leer_cierre"'), '"leer_cierre"').toBe(true);
    expect(texto.includes('"generar_cierre"'), '"generar_cierre"').toBe(true);
  });

  it("C10 · dos trabajos a la vez por servidor", async () => {
    const { w, a, b, c, docA, docB, docC, filas } = await tresEmpresasColgadas();
    const servidores = enCurso(filas).map((x) => x.servidor);
    expect(servidores[0]).toBeTruthy();
    expect(new Set(servidores).size).toBe(1);
    for (const [e, d] of [[a, docA], [b, docB], [c, docC]] as const) expect((await registro(w.store, e.oid, d.id)).status).toBe("extrayendo");
  });

  it("C11 · un reinicio retoma lo pendiente y no roba lo vigente", async () => {
    const { w, a, b, c, docA, docB, docC, filas } = await tresEmpresasColgadas();
    const servidorA = enCurso(filas)[0].servidor;

    const otro = await motor(w.store, w.dir);
    await otro.app.whenReady();
    expect((await enEstado(w.store, c.oid, docC.id, "pendiente_revision", "error_extraccion")).status).toBe("pendiente_revision");
    expect((await registro(w.store, a.oid, docA.id)).status).toBe("extrayendo");
    expect((await registro(w.store, b.oid, docB.id)).status).toBe("extrayendo");
    const quedan = await hasta(() => cola(w.store), (l) => l.length === 2);
    expect(quedan.map((x) => x.id).sort()).toEqual([`leer:${docA.id}`, `leer:${docB.id}`].sort());
    for (const x of quedan) expect(x).toMatchObject({ estado: "en_curso", servidor: servidorA });
  });

  it("C12 · lo interrumpido se retoma al vencer su plazo", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
    const { w, a, b, c, docA, docB, docC } = await tresEmpresasColgadas(() => vi.setSystemTime(Date.now() + 1));
    const segundo = await motor(w.store, w.dir);
    await segundo.app.whenReady();
    expect((await enEstado(w.store, c.oid, docC.id, "pendiente_revision", "error_extraccion")).status).toBe("pendiente_revision");

    // las tomas fueron en T0 + 1 ms a lo más: su plazo ya venció
    vi.setSystemTime(T0 + PLAZO_TOMA_MS + 10);
    const tercero = await motor(w.store, w.dir);
    await tercero.app.whenReady();
    expect((await enEstado(w.store, a.oid, docA.id, "pendiente_revision", "error_extraccion")).status).toBe("pendiente_revision");
    expect((await enEstado(w.store, b.oid, docB.id, "pendiente_revision", "error_extraccion")).status).toBe("pendiente_revision");
    expect(await colaVacia(w.store)).toEqual([]);
  });

  it("C13 · lo de antes de la cola sigue quedando interrumpido", async () => {
    const w = await motor();
    await w.app.whenReady();
    const a = await empresa(w.app, "A");
    const leyendo = await documento(w, a);
    const cerrando = await documento(w, a);
    const jobs = w.store.paraEmpresa(a.oid).collection<Job>("jobs");
    await jobs.update(leyendo.id, (x) => void (x.status = "extrayendo"));
    await jobs.update(cerrando.id, (x) => {
      x.status = "generando";
      x.closing = { templateId: "doc", status: "extrayendo", issues: [] };
    });
    expect(await cola(w.store)).toEqual([]);

    const otro = await motor(w.store, w.dir);
    await otro.app.whenReady();
    expect(await registro(w.store, a.oid, leyendo.id)).toMatchObject({ status: "error_extraccion", error: PROCESO_INTERRUMPIDO });
    expect(await registro(w.store, a.oid, cerrando.id)).toMatchObject({ status: "error_generacion", error: PROCESO_INTERRUMPIDO, closing: { status: "error_extraccion", error: PROCESO_INTERRUMPIDO } });
  });

  it("C14 · una falla inesperada se reintenta", async () => {
    const w = await motor();
    await w.app.whenReady();
    const a = await empresa(w.app, "A");
    const doc = await documento(w, a);
    w.storage.alLeer = async (_rel, veces) => {
      if (veces <= 2) throw new Error("falla de prueba");
    };
    await w.app.process(a.s, doc.id);
    const fin = await enEstado(w.store, a.oid, doc.id, "pendiente_revision", "error_extraccion");
    expect(fin.status).toBe("pendiente_revision");
    expect(fin.audit.map((e) => e.action)).toContain("datos leídos");
    expect(fin.audit.map((e) => e.action)).not.toContain("error_extraccion");
    expect(w.storage.leidas).toHaveLength(3);
  });

  it("C15 · agotados los reintentos queda el error de hoy", async () => {
    const w = await motor();
    await w.app.whenReady();
    const a = await empresa(w.app, "A");
    const doc = await documento(w, a);
    w.storage.alLeer = async () => {
      throw new Error("falla de prueba");
    };
    await w.app.process(a.s, doc.id);
    const fin = await enEstado(w.store, a.oid, doc.id, "error_extraccion");
    await esperaReal(200);
    expect(w.storage.leidas).toHaveLength(4);
    expect(fin).toMatchObject({ status: "error_extraccion", error: NO_LEIDOS });
    const res = await llamar(createHandlers(w.app), "GET", `jobs/${doc.id}`, { cookie: a.cookie });
    expect(res.status).toBe(200);
    const cuerpo = await res.text();
    expect(cuerpo).toContain(NO_LEIDOS);
    expect(cuerpo).not.toContain("falla de prueba");
    expect((await colaVacia(w.store)).filter((x) => x.jobId === doc.id)).toEqual([]);
  });

  it("C16 · un error para la persona no se reintenta y un agotado queda interrumpido", async () => {
    // (a) el único archivo es una imagen y no hay lectura con IA: `UserFacingError`
    const w = await motor();
    await w.app.whenReady();
    const a = await empresa(w.app, "A");
    const doc = await documento(w, a, "foto.png", Buffer.from("89504e470d0a1a0a0000000d49484452", "hex"));
    expect(colaDe(w.app), "el motor expone la cola").toBeDefined();
    const soltar = vi.spyOn(colaDe(w.app), "soltar");
    await w.app.process(a.s, doc.id);
    expect(await enEstado(w.store, a.oid, doc.id, "error_extraccion", "pendiente_revision")).toMatchObject({ status: "error_extraccion", error: NINGUN_ARCHIVO_LEIDO });
    expect(await colaVacia(w.store)).toEqual([]);
    expect(w.storage.leidas).toHaveLength(1);
    expect(soltar).not.toHaveBeenCalled();

    // (b) una generación con sus 4 corridas gastadas y el plazo vencido
    const x = await motor();
    await x.app.whenReady();
    const b = await empresa(x.app, "A");
    const otroDoc = await documento(x, b);
    await x.app.process(b.s, otroDoc.id);
    expect((await enEstado(x.store, b.oid, otroDoc.id, "pendiente_revision", "error_extraccion")).status).toBe("pendiente_revision");
    expect(await colaVacia(x.store)).toEqual([]);
    await x.store.paraEmpresa(b.oid).collection<Job>("jobs").update(otroDoc.id, (j) => void (j.status = "generando"));
    await x.store.collection<Trabajo>("cola_trabajos").insert({
      id: `generar:${otroDoc.id}`, tipo: "generar", orgId: b.oid, jobId: otroDoc.id, por: b.email,
      estado: "en_curso", intentos: 4, servidor: "servidor-caido", vence: "2026-01-01T00:00:00.000Z", creado: "2026-01-01T00:00:00.000Z",
    });
    const despues = await motor(x.store, x.dir);
    await despues.app.whenReady();
    const fin = await enEstado(x.store, b.oid, otroDoc.id, "error_generacion", "generada");
    expect(fin).toMatchObject({ status: "error_generacion", error: PROCESO_INTERRUMPIDO });
    expect(fin.outputs).toEqual([]);
    expect(await colaVacia(x.store)).toEqual([]);
  });

  it("C17 · cancelar y borrar sacan los trabajos de la cola", async () => {
    const { w, liberar, a, b, c, docB, docC } = await tresEmpresasColgadas();
    await w.app.cancel(c.s, docC.id);
    expect((await registro(w.store, c.oid, docC.id)).status).toBe("documentos_cargados");
    expect((await cola(w.store)).map((x) => x.id)).not.toContain(`leer:${docC.id}`);

    await w.app.deleteJob(b.s, docB.id);
    expect((await cola(w.store)).filter((x) => x.jobId === docB.id)).toEqual([]);

    liberar();
    await w.app.deleteOrg(a.s, "Empresa A");
    expect((await cola(w.store)).filter((x) => x.orgId === a.oid)).toEqual([]);

    await esperaReal(300);
    expect((await registro(w.store, c.oid, docC.id)).status).toBe("documentos_cargados");
  });

  it("C18 · una empresa sola procesa de a un documento", async () => {
    const w = await motor();
    await w.app.whenReady();
    const a = await empresa(w.app, "A");
    const d1 = await documento(w, a);
    const d2 = await documento(w, a);
    const liberar = colgar(w.storage);
    const compuerta = w.storage.alLeer;
    /** El estado de D1 cuando empieza la lectura de D2 */
    let d1AlLeerD2: string | undefined;
    w.storage.alLeer = async (rel, veces) => {
      if (rel === d2.files[0].path) d1AlLeerD2 = (await registro(w.store, a.oid, d1.id)).status;
      await compuerta(rel, veces);
    };
    await w.app.process(a.s, d1.id);
    await esperaReal(2);
    await w.app.process(a.s, d2.id);
    await hasta(() => cola(w.store), (l) => enCurso(l).length >= 1);
    await esperaReal(150);
    const filas = await cola(w.store);
    expect(enCurso(filas).map((x) => x.id)).toEqual([`leer:${d1.id}`]);
    expect(pendientes(filas).map((x) => x.id)).toEqual([`leer:${d2.id}`]);

    liberar();
    expect((await enEstado(w.store, a.oid, d2.id, "pendiente_revision", "error_extraccion")).status).toBe("pendiente_revision");
    expect((await registro(w.store, a.oid, d1.id)).status).toBe("pendiente_revision");
    expect(d1AlLeerD2).toBe("pendiente_revision");
    expect(await colaVacia(w.store)).toEqual([]);
  });
});
