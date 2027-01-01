/**
 * Tarea 67 · bloque 8 · INT-1 (C1 a C7, C10, C14, C15 y C23): carpeta, cola, noche y envíos de punta a punta sobre un
 * mismo motor. `MemoryStore`, `LocalStorage` temporal, `LocalGateway` (sin IA ni red), correo doble y OneDrive el
 * simulador de `carpeta-contrato.test.ts` (sin red). Pack de prueba sin términos de un rubro y datos inventados (RN-12).
 * Las horas son de America/Santiago (marzo de 2027 = UTC−3); el reloj simulado es solo `Date`.
 *
 * La ronda de la carpeta vigilada se corre con `app.carpetaVigilada.ronda(new Date())`, sin esperar el temporizador.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { promises as fs, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { setTimeout as esperaReal } from "node:timers/promises";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, folderPath } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { hashPassword } from "../src/auth/auth";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { blocksToText } from "../src/render/blocks";
import { docxToBlocks } from "../src/render/docx";
import type { Correo } from "../src/avisos/correo";
import { TAREAS } from "../src/tareas/tareas";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";
import { APP_URL, CARPETA, type Sim, simuladorCarpeta, variablesCarpeta } from "./carpeta-contrato.test";

type Reg = Record<string, any>;
type Ent = { id: string } & Reg;

const A_LAS_1200 = "2027-03-10T15:00:00.000Z";
const A_LAS_2205 = "2027-03-11T01:05:00.000Z";
const A_LAS_2305 = "2027-03-11T02:05:00.000Z";
const A_LAS_0530 = "2027-03-11T08:30:00.000Z";
const A_LAS_0605 = "2027-03-11T09:05:00.000Z";
const NOCHE = "2027-03-10";
const IP = "203.0.113.7";
const CLAVE = "secreta123";
const CANONICO = "Algo no salió bien. Inténtalo de nuevo.";
const ROL = { error: "Tu rol no permite esta acción" };
const SIN_SESION = { error: "Tu sesión terminó. Vuelve a entrar." };
/** El de `solo-lectura.test.ts` */
const CUERPO_402 = { error: "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.", code: "cuenta_suspendida" };
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
const FICHA = "Nombre: Cliente Prueba\nRUT: 11.111.111-1\nProfesión: ING COMERCIAL";
const RT = "rt-prueba-1";

const pack = {
  id: "cierre5",
  name: "Pack de prueba",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [
    { key: "cliente.nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
    { key: "cliente.rut", label: "RUT", type: "rut", aliases: ["RUT"] },
    { key: "cliente.profesion", label: "Profesión", type: "text", aliases: ["Profesión"] },
  ],
  equivalences: { exclude: ["cliente.nombre"] },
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
  templates: [
    {
      id: "doc",
      name: "Documento",
      description: "Plantilla fija de prueba",
      category: "Pruebas",
      mode: "fixed",
      review: "required",
      fields: ["cliente.nombre", "cliente.rut", "cliente.profesion"],
      renderBlocks: () => [{ type: "paragraph", runs: [{ text: "Primera hoja" }] }, { type: "pagebreak" }, { type: "paragraph", runs: [{ text: "Segunda hoja" }] }],
      deliveryPath: (_d: unknown, ctx: { job: { name: string } }) => folderPath("Clientes", ctx.job.name),
      fileName: (_d: unknown, ctx: { job: { name: string } }) => `Documento ${ctx.job.name}`,
      intake: { titleField: "cliente.nombre", groupField: "cliente.rut" },
      send: { catalog: "contactos", emailField: "correo", text: "Texto fijo de prueba." },
    },
  ],
} as unknown as Pack;

/** El almacenamiento interno: anota cada `put`, `list` y `remove`; «caído», rechaza `put` en la carpeta de entrega */
class Almacen extends LocalStorage {
  caido = false;
  puts: string[] = [];
  lists: string[] = [];
  removes: string[] = [];
  override async put(rel: string, data: Uint8Array | Buffer) {
    this.puts.push(rel);
    if (this.caido && /^orgs\/[^/]+\/carpeta\//.test(rel)) throw new Error("ECONNRESET cubo-x");
    return super.put(rel, data);
  }
  override async list(...args: Parameters<LocalStorage["list"]>) {
    this.lists.push(String(args[0] ?? ""));
    return super.list(...args);
  }
  override async remove(...args: Parameters<LocalStorage["remove"]>) {
    this.removes.push(String(args[0] ?? ""));
    return super.remove(...args);
  }
}

const temporales: string[] = [];
afterEach(async () => {
  await esperaReal(80);
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const d of temporales.splice(0)) await fs.rm(d, { recursive: true, force: true, maxRetries: 3 });
});

const reloj = (iso: string) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
};

/** Reintenta hasta que `listo` o ~5 s reales; devuelve lo último leído (la aserción la hace quien llama) */
async function hasta<T>(leer: () => Promise<T>, listo: (x: T) => boolean): Promise<T> {
  let x = await leer();
  for (let i = 0; i < 250 && !listo(x); i++) {
    await esperaReal(20);
    x = await leer();
  }
  return x;
}

async function mundo() {
  variablesCarpeta(["onedrive"]);
  vi.stubEnv("CAPABASE_APP_URL", APP_URL);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  for (const k of ["error", "info", "warn"] as const) vi.spyOn(console, k).mockImplementation(() => undefined);
  const sim: Sim = simuladorCarpeta();
  vi.stubGlobal("fetch", sim.fetch);

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cierre5-"));
  temporales.push(dir);
  const store = new MemoryStore();
  const storage = new Almacen(path.join(dir, "files"));
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "secreto-de-prueba", correo: { proveedor: "brevo", enviar } as unknown as Correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
  const encolar = vi.spyOn(app.cola, "encolar");
  const soltar = vi.spyOn(app.cola, "soltar");

  const llamar = async (metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) => {
    const camino = ruta.split("?")[0];
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    return h[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
  };
  const ok = async (metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}, status = 200): Promise<any> => {
    const res = await llamar(metodo, ruta, init);
    const texto = await res.text();
    expect(res.status, `${metodo} ${ruta}: ${texto}`).toBe(status);
    return JSON.parse(texto);
  };
  const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar("POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: CLAVE } });
    expect(res.status).toBe(201);
    const alta = (await res.json()) as { org: { id: string }; user: { id: string } };
    await store.collection<Ent>("users").update(alta.user.id, (u) => void (u.correoVerificado = true));
    return { oid: alta.org.id, email };
  };
  const E = await registrar("Empresa Prueba", "admin@prueba.test");
  const persona = async (id: string, email: string, role: "editor" | "lector") => {
    await store.collection<Ent>("users").insert({ id, orgId: E.oid, email, name: `Persona ${role}`, role, correoVerificado: true, passwordHash: await hashPassword(CLAVE), createdAt: new Date().toISOString() });
    return { id, email };
  };
  const U = await persona("usr_u", "editora@prueba.test", "editor");
  const V = await persona("usr_v", "editor2@prueba.test", "editor");
  const L = await persona("usr_l", "lector@prueba.test", "lector");

  /** Cookie de una sesión nueva: se pide después de mover el reloj */
  const entrar = async (email: string) => {
    const res = await llamar("POST", "auth/login", { body: { email, password: CLAVE } });
    expect(res.status, `login ${email}`).toBe(200);
    return cookieDe(res);
  };
  const operador = (email = "olga@prueba.test") => entrarComoOperador(app, h as never, { email, nombre: "Olga Operadora", ip: IP });
  const habilitar = async () => {
    const op = await operador();
    await ok("POST", `plataforma/orgs/${E.oid}/night-work`, { cookie: op.cookie, body: { habilitado: true, motivo: "Prueba" } });
    return op;
  };

  const col = (nombre: string, oid = E.oid) => store.paraEmpresa(oid).collection<Ent>(nombre);
  const registro = async (id: string) => (await col("jobs").get(id))!;
  const esperar = (id: string, listo: (j: Ent) => boolean) => hasta(() => registro(id), listo);
  const cola = async () => store.collection<Ent>("cola_trabajos").find();
  const colaDe = async (jobId: string) => (await cola()).filter((t) => t.jobId === jobId);
  const avisos = async (evento: string) => (await col("avisos").find()).filter((a) => a.evento === evento);

  const sesionDe = async (email: string) => (await app.login(email, CLAVE)).session;
  const crear = async (contenido = FICHA, nombre = "Cliente Prueba") => {
    const s = await sesionDe(U.email);
    const j = await app.createJob(s, { templateId: "doc", name: nombre });
    await app.addFiles(s, j.id, [{ name: "ficha.txt", data: Buffer.from(contenido) }]);
    return j.id;
  };
  const confirmar = async (id: string) => {
    const s = await sesionDe(U.email);
    const j = await app.getJob(s, id);
    const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pend.length) await app.reviewFields(s, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  };
  /** «Trabajo leído» */
  const leido = async (contenido = FICHA, nombre = "Cliente Prueba") => {
    const id = await crear(contenido, nombre);
    await ok("POST", `jobs/${id}/process`, { cookie: await entrar(U.email), body: {} });
    const j = await esperar(id, (x) => x.status === "pendiente_revision");
    expect(j.status, `leer: ${j.error}`).toBe("pendiente_revision");
    await esperaReal(20);
    return id;
  };
  /** «Aprobar» */
  const aprobar = async (id: string) => {
    await confirmar(id);
    await ok("POST", `jobs/${id}/approve`, { cookie: await entrar(U.email), body: {} });
    const j = await esperar(id, (x) => x.status === "generada" || x.status === "error_generacion");
    expect(j.status, `aprobar: ${j.error}`).toBe("generada");
    await hasta(() => colaDe(id), (l) => l.length === 0);
    return registro(id);
  };

  const conectar = async () => {
    const admin = await entrar(E.email);
    const inicio = await llamar("POST", "carpeta/conectar", { cookie: admin, body: { proveedor: "onedrive", carpeta: CARPETA } });
    const cuerpo = await inicio.text();
    expect(inicio.status, `conectar: ${cuerpo}`).toBe(200);
    const url = new URL(JSON.parse(cuerpo).url);
    const vuelta = await llamar("GET", `carpeta/vuelta?code=cod-prueba&state=${encodeURIComponent(url.searchParams.get("state") ?? "")}`, { cookie: [admin, cookieDe(inicio)].join("; ") });
    expect(vuelta.headers.get("Location")).toMatch(/carpeta=conectada$/);
  };
  const activarVigilada = async () => {
    await ok("PATCH", "settings", { cookie: await entrar(E.email), body: { carpetaVigilada: { activa: true, ruta: "Entrada" } } });
  };
  const entrada = `orgs/${E.oid}/carpeta/Entrada`;
  const ronda = async () => {
    await (app as unknown as { carpetaVigilada: { ronda(a: Date): Promise<void> } }).carpetaVigilada.ronda(new Date());
    await esperaReal(50);
  };
  const marcar = async (jobIds: string[]) => ok("PUT", "night", { cookie: await entrar(U.email), body: { jobIds } });
  /** Corre las tareas en `cuando` y exige que `noche` haya corrido */
  const correrNoche = async (cuando: string) => {
    vi.setSystemTime(new Date(cuando));
    const r = (await app.tareas.correr(new Date())) as { tareas: Array<{ tarea: string; estado: string }> };
    expect(r.tareas.find((t) => t.tarea === "noche")?.estado, `tarea noche en ${cuando}`).toBe("corrida");
  };
  const contacto = async () => app.createCatalogItem(await sesionDe(U.email), "contactos", { nombre: "Contacto Uno", correo: "uno@destino.test" });

  return { app, store, storage, sim, enviar, encolar, soltar, llamar, ok, registrar, entrar, operador, habilitar, col, registro, esperar, cola, colaDe, avisos, crear, leido, aprobar, confirmar, sesionDe, conectar, activarVigilada, entrada, ronda, marcar, correrNoche, contacto, E, U, V, L };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/** `put` del almacenamiento bajo la carpeta de entrega de E */
const putsCarpeta = (m: Mundo) => m.storage.puts.filter((p) => p.startsWith(`orgs/${m.E.oid}/carpeta/`));
const acciones = (j: Ent) => (j.audit as Reg[]).map((a) => a.action);
const enGraph = (m: Mundo) => m.sim.peticiones.filter((p) => p.url.includes("graph.microsoft.com"));
const sinPeticiones = (m: Mundo) => void (m.sim.peticiones.length = 0);
const procesadoDeNoche = async (m: Mundo, id: string) => {
  const j = await m.esperar(id, (x) => !!x.nocheResultado);
  expect(j.nocheResultado, `${id} quedó con resultado de la noche`).toBeDefined();
  return j;
};
const sinEscriturasSobreLoDelCliente = (m: Mundo) => {
  for (const p of m.sim.peticiones.filter((x) => x.metodo !== "GET")) {
    const que = `${p.metodo} ${decodeURIComponent(p.url)} ${p.cuerpo}`;
    expect(que.includes("od-entrada-1"), que).toBe(false);
    expect(que.includes("Entrada"), que).toBe(false);
  }
};

describe("#67 INT-1 · estados", { timeout: 90_000 }, () => {
  it("C1 · la cola no reintenta una generación que terminó con la carpeta caída", async () => {
    const m = await mundo();
    await m.contacto();
    const a = await m.leido();
    m.storage.caido = true;
    m.storage.puts.length = 0;
    const g = await m.aprobar(a);

    expect(m.encolar.mock.calls.map((c) => c[0]).filter((p) => p.jobId === a).map((p) => p.tipo)).toEqual(["leer", "generar"]);
    expect(m.soltar).not.toHaveBeenCalled();
    expect(await m.colaDe(a)).toEqual([]);
    const salida = g.outputs[0];
    expect(salida.folderError).toEqual({ reason: CANONICO, attempts: 0, at: expect.stringMatching(ISO) });
    expect(salida.deliveredTo).toBeUndefined();
    expect(putsCarpeta(m).filter((p) => p.includes(salida.name)), "un solo `put` de la salida").toHaveLength(1);
    expect(acciones(g)).toContain("no se pudo guardar en la carpeta");
    expect(acciones(g)).not.toContain("error_generacion");
    expect(JSON.stringify(g)).not.toContain("ECONNRESET");
    const envio = await m.ok("GET", `jobs/${a}/send`, { cookie: await m.entrar(m.U.email) });
    expect(envio.enviable).toBe(true);

    m.storage.caido = false;
    await m.app.tareas.correr(new Date(Date.now() + 3_600_000));
    const despues = await m.registro(a);
    expect(despues.outputs[0].deliveredTo).toBeTruthy();
    expect(despues.outputs[0].folderError).toBeUndefined();
    const guardado = (despues.audit as Reg[]).filter((x) => x.action === "guardado en la carpeta");
    expect(guardado).toHaveLength(1);
    expect(guardado[0].by).toBe("sistema");
  });

  it("C2 · la carpeta conectada separa la falla del proveedor del acceso vencido", async () => {
    const m = await mundo();
    const a1 = await m.leido();
    const a2 = await m.leido(FICHA, "Cliente Dos");
    await m.conectar();
    const sube503 = () => (m.sim.estado.falla = (p) => (p.metodo !== "GET" && !p.url.endsWith("/token") ? 503 : undefined));

    // (a)
    sube503();
    const g1 = await m.aprobar(a1);
    expect(g1.outputs[0].folderError?.reason).toBe(CANONICO);
    expect(g1.outputs[0].deliveredTo).toBeUndefined();
    expect(g1.outputs[0].deliveredIn).toBeUndefined();
    expect((await m.col("conexiones_carpeta").find())[0].estado).toBe("conectada");
    expect(await m.avisos("carpeta_vencida")).toEqual([]);
    expect(m.soltar).not.toHaveBeenCalled();

    m.sim.estado.falla = null;
    m.sim.estado.siguienteId = "item-a1";
    sinPeticiones(m);
    await m.app.tareas.correr(new Date(Date.now() + 3_600_000));
    const o1 = (await m.registro(a1)).outputs[0];
    expect(o1.deliveredTo).toBe(`Clientes/Cliente Prueba/${o1.name}.docx`);
    expect(o1.deliveredIn).toBe("onedrive");
    expect(o1.folderError).toBeUndefined();
    expect(JSON.stringify(o1)).toContain("item-a1");
    expect(m.sim.buscar(`${CARPETA}/${o1.deliveredTo}`)?.id).toBe("item-a1");

    // (b)
    sube503();
    const g2 = await m.aprobar(a2);
    expect(g2.outputs[0].folderError?.reason).toBe(CANONICO);
    m.sim.estado.falla = null;
    m.sim.estado.invalidGrant = true;
    await m.app.tareas.correr(new Date(Date.now() + 2 * 3_600_000));
    const o2 = (await m.registro(a2)).outputs[0];
    expect(o2.deliveredTo).toBeTruthy();
    expect(o2.deliveredIn).toBeUndefined();
    expect(o2.folderError).toBeUndefined();
    expect(await m.storage.exists(`orgs/${m.E.oid}/carpeta/${o2.deliveredTo}`)).toBe(true);
    expect((await m.col("conexiones_carpeta").find())[0].estado).toBe("vencida");
    expect((await m.avisos("carpeta_vencida")).map((x) => x.canal).sort()).toEqual(["app", "correo"]);
    const base = [await m.col("conexiones_carpeta").find(), await m.col("jobs").find(), await m.col("avisos").find(), await m.col("org_audit").find()];
    expect(JSON.stringify(base)).not.toContain(RT);
  });

  it("C3 · la noche no saca nada de la app y lo aprobado llega a OneDrive", async () => {
    reloj(A_LAS_1200);
    const m = await mundo();
    await m.habilitar();
    await m.conectar();
    const a = await m.crear();
    await m.marcar([a]);
    sinPeticiones(m);
    m.storage.puts.length = 0;

    await m.correrNoche(A_LAS_2205);
    await procesadoDeNoche(m, a);
    vi.setSystemTime(new Date(A_LAS_2305));
    await m.app.tareas.correr(new Date());
    await esperaReal(100);
    const A = await m.registro(a);
    expect(A.status).toBe("pendiente_revision");
    expect(A.vistaPrevia).toBeDefined();
    expect(A.outputs).toHaveLength(0);
    expect(A.noche).toBeUndefined();
    expect(A.nocheResultado).toEqual({ noche: NOCHE, estado: "lista" });
    expect(m.sim.peticiones).toEqual([]);
    expect(m.storage.puts, "la vista previa sí se escribió").toContain(A.vistaPrevia.path);
    expect(putsCarpeta(m)).toEqual([]);
    expect(await m.colaDe(a)).toEqual([]);

    vi.setSystemTime(new Date(A_LAS_0530));
    const k = await m.crear();
    await m.marcar([k]);
    await m.correrNoche(A_LAS_0605);
    const K = await m.esperar(k, (j) => j.status === "pendiente_revision" && !!j.nocheResultado);
    expect(m.encolar.mock.calls.some((c) => c[0].jobId === k && c[0].tipo === "leer")).toBe(true);
    expect(acciones(K)).toContain("proceso iniciado");
    expect(K.status).toBe("pendiente_revision");
    expect(K.nocheResultado).toEqual({ noche: NOCHE, estado: "no_procesada", motivo: "No alcanzó a procesarse en la noche y pasó a la cola de día." });

    const vista = A.vistaPrevia.path as string;
    expect(await m.storage.exists(vista)).toBe(true);
    sinPeticiones(m);
    const g = await m.aprobar(a);
    expect(g.outputs).toHaveLength(1);
    expect(g.vistaPrevia).toBeUndefined();
    expect(await m.storage.exists(vista)).toBe(false);
    expect(g.outputs[0].deliveredIn).toBe("onedrive");
    const escrituras = m.sim.peticiones.filter((p) => p.metodo !== "GET" && !p.url.endsWith("/token"));
    expect(escrituras.length).toBeGreaterThan(0);
    // la subida de esa salida (con la creación de sus carpetas) y nada más: ninguna otra escritura
    for (const p of escrituras) expect(`${decodeURIComponent(p.url)} ${p.metodo === "PUT" ? "" : p.cuerpo}`, p.metodo).toMatch(new RegExp(`${g.outputs[0].name}|/children|subida\\.ejemplo`));
    expect(m.sim.archivos()).toContain(`${CARPETA}/${g.outputs[0].deliveredTo}`);
  });

  it("C4 · la carpeta vigilada interna deja borradores que la noche lee", async () => {
    reloj(A_LAS_1200);
    const m = await mundo();
    await m.habilitar();
    await m.activarVigilada();
    await m.storage.put(`${m.entrada}/ode-a.txt`, Buffer.from(FICHA));
    m.encolar.mockClear();

    await m.ronda();
    const jobs = await m.col("jobs").find();
    expect(jobs).toHaveLength(1);
    const A = jobs[0];
    expect([A.templateId, A.name]).toEqual(["doc", "Cliente Prueba"]);
    expect(["borrador", "documentos_cargados"]).toContain(A.status);
    expect(A.startedAt).toBeUndefined();
    expect(A.outputs).toEqual([]);
    expect(m.encolar).not.toHaveBeenCalled();
    expect(await m.cola()).toEqual([]);

    const puesta = await m.marcar([A.id]);
    expect(puesta).toEqual({ cola: [{ jobId: A.id, nombre: "Cliente Prueba", orden: 1 }], rechazadas: [] });

    await m.correrNoche(A_LAS_2205);
    const leida = await procesadoDeNoche(m, A.id);
    expect(leida.status).toBe("pendiente_revision");
    expect(leida.vistaPrevia).toBeDefined();
    expect(leida.noche).toBeUndefined();

    await m.storage.put(`${m.entrada}/anexo-a.txt`, Buffer.from(FICHA));
    vi.setSystemTime(new Date(Date.now() + 15 * 60_000));
    await m.ronda();
    const despues = await m.col("jobs").find();
    expect(despues).toHaveLength(2);
    expect((await m.registro(A.id)).files.map((f: Reg) => f.name)).toEqual(["ode-a.txt"]);
    const otra = despues.find((j) => j.id !== A.id)!;
    expect(otra.files.map((f: Reg) => f.name)).toEqual(["anexo-a.txt"]);
    expect(["borrador", "documentos_cargados"]).toContain(otra.status);
  });

  it("C5 · con OneDrive la carpeta vigilada solo lee y la baja deja lo del cliente", async () => {
    reloj(A_LAS_1200);
    const m = await mundo();
    await m.habilitar();
    await m.conectar();
    await m.activarVigilada();
    m.sim.estado.siguienteId = "od-entrada-1";
    m.sim.poner(`${CARPETA}/Entrada/ode-a.txt`, FICHA);
    expect(m.sim.item("od-entrada-1")?.nombre).toBe("ode-a.txt");
    m.encolar.mockClear();
    m.storage.puts.length = 0;
    m.storage.lists.length = 0;
    sinPeticiones(m);

    // (1)
    await m.ronda();
    const jobs = await m.col("jobs").find();
    expect(jobs).toHaveLength(1);
    const a = jobs[0].id as string;
    expect([jobs[0].templateId, jobs[0].name]).toEqual(["doc", "Cliente Prueba"]);
    expect(jobs[0].startedAt).toBeUndefined();
    expect(jobs[0].outputs).toEqual([]);
    expect(jobs[0].files.map((f: Reg) => ({ name: f.name, via: f.via }))).toEqual([{ name: "ode-a.txt", via: "folder" }]);
    expect(m.encolar).not.toHaveBeenCalled();
    expect(enGraph(m).length).toBeGreaterThan(0);
    for (const p of enGraph(m)) expect(p.metodo, p.url).toBe("GET");
    sinEscriturasSobreLoDelCliente(m);

    // (2) y (3)
    sinPeticiones(m);
    await m.marcar([a]);
    await m.correrNoche(A_LAS_2205);
    const A = await procesadoDeNoche(m, a);
    await esperaReal(100);
    expect(m.sim.peticiones).toEqual([]);
    expect(A.status).toBe("pendiente_revision");
    expect(A.vistaPrevia).toBeDefined();
    expect(A.outputs).toHaveLength(0);

    // (4)
    const g = await m.aprobar(a);
    const o = g.outputs[0];
    expect(o.deliveredIn).toBe("onedrive");
    expect(o.deliveredTo).toBe(`Clientes/Cliente Prueba/${o.name}.docx`);
    const item = m.sim.buscar(`${CARPETA}/${o.deliveredTo}`)!;
    expect(item, `en OneDrive: ${m.sim.archivos().join(", ")}`).toBeDefined();
    sinEscriturasSobreLoDelCliente(m);
    sinPeticiones(m);

    // (5)
    await m.ok("DELETE", `jobs/${a}`, { cookie: await m.entrar(m.U.email) });
    expect(await m.col("jobs").get(a)).toBeFalsy();
    expect(await m.colaDe(a)).toEqual([]);
    const borrados = m.sim.peticiones.filter((p) => p.metodo === "DELETE");
    expect(borrados).toHaveLength(1);
    expect(borrados[0].url).toContain(item.id);
    expect(m.sim.item(item.id)).toBeUndefined();
    expect(m.sim.item("od-entrada-1")?.bytes.toString("utf8")).toBe(FICHA);
    sinEscriturasSobreLoDelCliente(m);
    expect(m.storage.puts.filter((p) => p.startsWith(m.entrada))).toEqual([]);
    expect(m.storage.lists.filter((p) => p.startsWith(m.entrada))).toEqual([]);
  });

  it("C6 · la baja de la empresa se lleva lo de cada bloque", async () => {
    const m = await mundo();
    await m.activarVigilada();
    await m.storage.put(`${m.entrada}/ode-a.txt`, Buffer.from(FICHA));
    await m.ronda();
    expect(await m.col("vistos_carpeta").find()).toHaveLength(1);
    await m.conectar();
    const t = await m.leido(FICHA, "Cliente Dos");
    m.sim.estado.siguienteId = "od-1";
    const g = await m.aprobar(t);
    expect(g.outputs[0].deliveredItem?.id).toBe("od-1");
    await m.app.cola.encolar({ tipo: "leer", orgId: m.E.oid, jobId: "job_pendiente_e", por: m.U.email });
    const B = await m.registrar("Otra Prueba", "admin-b@prueba.test");
    await m.app.cola.encolar({ tipo: "leer", orgId: B.oid, jobId: "job_pendiente_b", por: B.email });
    const equivalencia = (id: string, orgId: string) => ({ id, orgId, userId: "usr_u", field: "cliente.profesion", from: "ING COMERCIAL", to: "Ingeniero comercial", jobIds: [], status: "aceptada", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    await m.col("equivalencias").insert(equivalencia("eq_e", m.E.oid));
    await m.col("equivalencias", B.oid).insert(equivalencia("eq_b", B.oid));
    const deE = async () => (await m.cola()).filter((x) => x.orgId === m.E.oid);
    expect(await deE()).toHaveLength(1);
    expect(await m.col("conexiones_carpeta").find()).toHaveLength(1);
    sinPeticiones(m);

    await m.ok("DELETE", "org", { cookie: await m.entrar(m.E.email), body: { confirmacion: "Empresa Prueba" } });

    expect(await deE()).toEqual([]);
    expect(await m.col("conexiones_carpeta").find()).toEqual([]);
    expect(await m.col("vistos_carpeta").find()).toEqual([]);
    expect(await m.col("equivalencias").find()).toEqual([]);
    expect((await m.cola()).filter((x) => x.orgId === B.oid).map((x) => x.jobId)).toEqual(["job_pendiente_b"]);
    expect((await m.col("equivalencias", B.oid).find()).map((x) => x.id)).toEqual(["eq_b"]);
    expect(m.sim.peticiones).toEqual([]);
    expect(m.sim.item("od-1")).toBeDefined();
  });

  it("C7 · la retención borra fuera lo propio y las equivalencias no aceptadas", async () => {
    const m = await mundo();
    await m.conectar();
    const t = await m.leido();
    m.sim.estado.siguienteId = "od-1";
    const g = await m.aprobar(t);
    expect(g.outputs[0].deliveredItem?.id).toBe("od-1");
    await m.store.collection<Ent>("orgs").update(m.E.oid, (o) => void Object.assign(o.settings, { retentionDays: 30, retentionMode: "borrar" }));
    const hace31 = new Date(Date.now() - 31 * 86_400_000).toISOString();
    await m.col("jobs").update(t, (j) => void (j.updatedAt = hace31));
    for (const [id, status] of [["eq_propuesta", "propuesta"], ["eq_aceptada", "aceptada"]])
      await m.col("equivalencias").insert({ id, orgId: m.E.oid, userId: "usr_u", field: "cliente.profesion", from: id, to: "Ingeniero comercial", jobIds: [], status, createdAt: hace31, updatedAt: hace31 });

    await m.app.purgeExpired();

    expect(await m.col("jobs").get(t)).toBeFalsy();
    expect(m.sim.item("od-1")).toBeUndefined();
    expect((await m.col("equivalencias").find()).map((x) => x.id)).toEqual(["eq_aceptada"]);
    expect((await m.col("org_audit").find()).filter((x) => x.action === "archivos dejados en la carpeta")).toEqual([]);
  });
});

/** Los datos de C10: A con la salida pendiente, M sin leer, N con vista previa, la propuesta `p` y la aceptada `q` */
async function datosDePermisos() {
  reloj(A_LAS_1200);
  const m = await mundo();
  await m.habilitar();

  const n = await m.crear();
  await m.marcar([n]);
  await m.correrNoche(A_LAS_2205);
  await procesadoDeNoche(m, n);
  vi.setSystemTime(new Date("2027-03-11T14:00:00.000Z"));

  for (let i = 0; i < 3; i++) {
    const id = await m.leido();
    await m.app.reviewFields(await m.sesionDe(m.U.email), id, { "cliente.profesion": { value: "Ingeniero comercial" } });
    await m.aprobar(id);
  }
  const propuestas = await m.ok("GET", "equivalences", { cookie: await m.entrar(m.U.email) });
  expect(propuestas.proposals).toHaveLength(1);
  const p = propuestas.proposals[0].id as string;
  const q = "eq_aceptada";
  await m.col("equivalencias").insert({ id: q, orgId: m.E.oid, userId: m.U.id, field: "cliente.profesion", from: "ING CIVIL", to: "Ingeniero civil", jobIds: [], status: "aceptada", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), decidedBy: m.U.id, decidedAt: new Date().toISOString() });

  const a = await m.leido();
  m.storage.caido = true;
  const g = await m.aprobar(a);
  expect(g.outputs[0].folderError).toBeDefined();
  m.storage.caido = false;
  const salida = g.outputs[0].id as string;
  const M = await m.crear();
  const destino = (await m.contacto()).id as string;
  await m.conectar();

  const B = await m.registrar("Otra Prueba", "admin-b@prueba.test");
  await m.store.collection<Ent>("orgs").update(B.oid, (o) => void (o.trabajoNocturno = { habilitado: true, cambiadoEn: new Date().toISOString() }));

  const cookies = {
    lector: await m.entrar(m.L.email),
    editora: await m.entrar(m.U.email),
    editor2: await m.entrar(m.V.email),
    admin: await m.entrar(m.E.email),
    adminB: await m.entrar(B.email),
  };
  return { m, a, n, M, p, q, salida, destino, B, cookies };
}

describe("#67 INT-1 · permisos", { timeout: 120_000 }, () => {
  it("C10 · roles, empresa y cuenta en las rutas de la tanda", async () => {
    const { m, a, n, M, p, q, salida, destino, cookies } = await datosDePermisos();
    const antes = { A: await m.registro(a), conexiones: await m.col("conexiones_carpeta").find() };
    m.enviar.mockClear();
    sinPeticiones(m);

    const pide = async (quien: string, cookie: string | undefined, metodo: string, ruta: string, body: unknown, status: number) => {
      const res = await m.llamar(metodo, ruta, { cookie, body });
      const texto = await res.text();
      expect(res.status, `${quien} ${metodo} ${ruta}: ${texto}`).toBe(status);
      if (status === 401) expect(JSON.parse(texto), `${quien} ${metodo} ${ruta}`).toEqual(SIN_SESION);
      if (status === 403) expect(JSON.parse(texto), `${quien} ${metodo} ${ruta}`).toEqual(ROL);
      if (status === 402) expect(JSON.parse(texto), `${quien} ${metodo} ${ruta}`).toEqual(CUERPO_402);
      return texto;
    };
    const conectarBody = { proveedor: "onedrive", carpeta: CARPETA };
    const habilitarBody = { habilitado: true, motivo: "Prueba" };
    const envio = { destinoId: destino, texto: "Texto." };
    const folder = `jobs/${a}/outputs/${salida}/folder`;
    /** método, ruta, cuerpo y el status de [lector, editora, admin de B, sin cookie] (`null` = no se pide) */
    const tabla: Array<[string, string, unknown, number | null, number | null, number | null, number]> = [
      ["POST", folder, undefined, 403, null, 404, 401],
      ["GET", "carpeta", undefined, 403, 403, null, 401],
      ["POST", "carpeta/conectar", conectarBody, 403, 403, null, 401],
      ["DELETE", "carpeta", undefined, 403, 403, null, 401],
      ["PUT", "night", { jobIds: [M] }, 403, null, 404, 401],
      ["POST", "night/now", undefined, 403, null, null, 401],
      ["GET", `jobs/${n}/night-preview`, undefined, null, null, 404, 401],
      ["GET", `jobs/${a}/send`, undefined, null, null, 404, 401],
      ["POST", `jobs/${a}/send`, envio, 403, null, 404, 401],
      ["GET", "equivalences", undefined, null, null, null, 401],
      ["POST", `equivalences/${p}/accept`, undefined, 403, null, 404, 401],
      ["POST", `equivalences/${p}/dismiss`, undefined, 403, null, 404, 401],
      ["GET", "equivalences/accepted", undefined, null, null, null, 401],
      ["DELETE", `equivalences/${q}`, undefined, 403, null, 404, 401],
      ["GET", "night", undefined, null, null, null, 401],
    ];
    for (const [metodo, ruta, body, lector, editora, adminB, anonimo] of tabla) {
      if (lector) await pide("lector", cookies.lector, metodo, ruta, body, lector);
      if (editora) await pide("editora", cookies.editora, metodo, ruta, body, editora);
      if (adminB) await pide("admin de B", cookies.adminB, metodo, ruta, body, adminB);
      await pide("sin cookie", undefined, metodo, ruta, body, anonimo);
    }
    await pide("editor2", cookies.editor2, "POST", `equivalences/${p}/accept`, undefined, 404);
    await pide("editor2", cookies.editor2, "POST", `equivalences/${p}/dismiss`, undefined, 404);

    // lo de otra empresa no trae nada de E y no le quita nada
    expect(await pide("admin de B", cookies.adminB, "GET", "carpeta", undefined, 200)).not.toContain(CARPETA);
    await pide("admin de B", cookies.adminB, "DELETE", "carpeta", undefined, 200);
    expect(await pide("admin de B", cookies.adminB, "GET", "equivalences/accepted", undefined, 200)).not.toContain(q);

    const propia = await m.llamar("POST", `plataforma/orgs/${m.E.oid}/night-work`, { cookie: cookies.admin, body: habilitarBody });
    const patron = await m.llamar("POST", `plataforma/orgs/${m.E.oid}/suspend`, { cookie: cookies.admin, body: { motivo: "Prueba" } });
    expect(propia.status).toBe(patron.status);
    expect(propia.status).not.toBe(200);

    // las lecturas permitidas a lector y editora
    for (const [quien, cookie] of [["lector", cookies.lector], ["editora", cookies.editora]] as const) {
      await pide(quien, cookie, "GET", `jobs/${n}/night-preview`, undefined, 200);
      await pide(quien, cookie, "GET", `jobs/${a}/send`, undefined, 200);
    }
    expect(JSON.parse(await pide("lector", cookies.lector, "GET", "equivalences", undefined, 200))).toEqual({ proposals: [] });
    expect(await pide("editora", cookies.editora, "GET", "equivalences", undefined, 200)).toContain(p);
    expect(await pide("lector", cookies.lector, "GET", "equivalences/accepted", undefined, 200)).toContain(q);
    await pide("editora", cookies.editora, "GET", "night", undefined, 200);

    // nada de lo rechazado dejó rastro
    const A = await m.registro(a);
    expect(A.updatedAt).toBe(antes.A.updatedAt);
    expect(A.outputs).toEqual(antes.A.outputs);
    expect(A.envios).toBeUndefined();
    expect(m.enviar).not.toHaveBeenCalled();
    expect(m.sim.peticiones).toEqual([]);
    expect(await m.col("conexiones_carpeta").find()).toEqual(antes.conexiones);
    expect((await m.registro(M)).noche).toBeUndefined();
    expect((await m.col("equivalencias").get(p))!.status).toBe("propuesta");
    expect(await m.col("equivalencias").get(q)).toBeTruthy();
    expect((await m.registro(n)).vistaPrevia).toBeDefined();

    // las permitidas
    await pide("editora", cookies.editora, "POST", folder, undefined, 200);
    expect((await m.registro(a)).outputs[0].deliveredIn).toBe("onedrive");
    expect(await pide("admin", cookies.admin, "GET", "carpeta", undefined, 200)).toContain(CARPETA);
    await pide("admin", cookies.admin, "POST", "carpeta/conectar", conectarBody, 200);
    await pide("editora", cookies.editora, "PUT", "night", { jobIds: [M] }, 200);
    expect((await m.registro(M)).noche).toBeDefined();
    await pide("editora", cookies.editora, "POST", `jobs/${a}/send`, envio, 200);
    expect((await m.registro(a)).envios).toHaveLength(1);
    // otra sesión de operador: la del armado venció al mover el reloj
    const otro = await m.operador("oscar@prueba.test");
    await pide("operador", otro.cookie, "POST", `plataforma/orgs/${m.E.oid}/night-work`, habilitarBody, 200);

    // cuenta suspendida: otro motor con los mismos datos
    const s = await datosDePermisos();
    const subs = s.m.col("suscripciones");
    const [sus] = await subs.find();
    await subs.update(sus.id, (x) => void Object.assign(x, { estado: "suspendida", suspendidaPor: "operador" }));
    const antesS = [await s.m.registro(s.a), await s.m.registro(s.M), await s.m.col("equivalencias").find()];
    s.m.enviar.mockClear();
    sinPeticiones(s.m);
    const rechazadas: Array<[string, string, unknown]> = [
      ["POST", `jobs/${s.a}/outputs/${s.salida}/folder`, undefined],
      ["PUT", "night", { jobIds: [s.M] }],
      ["POST", "night/now", undefined],
      ["POST", `jobs/${s.a}/send`, { destinoId: s.destino, texto: "Texto." }],
      ["POST", `equivalences/${s.p}/accept`, undefined],
      ["POST", `equivalences/${s.p}/dismiss`, undefined],
      ["DELETE", `equivalences/${s.q}`, undefined],
    ];
    for (const [metodo, ruta, body] of rechazadas) {
      const res = await s.m.llamar(metodo, ruta, { cookie: s.cookies.editora, body });
      expect(res.status, `suspendida ${metodo} ${ruta}`).toBe(402);
      expect(await res.json(), `suspendida ${metodo} ${ruta}`).toEqual(CUERPO_402);
    }
    expect([await s.m.registro(s.a), await s.m.registro(s.M), await s.m.col("equivalencias").find()]).toEqual(antesS);
    expect(s.m.enviar).not.toHaveBeenCalled();
    expect(s.m.sim.peticiones).toEqual([]);
    const conectar = await s.m.llamar("POST", "carpeta/conectar", { cookie: s.cookies.admin, body: conectarBody });
    expect(conectar.status).toBe(200);
  });
});

describe("#67 INT-1 · documentos", { timeout: 90_000 }, () => {
  it("C14 · la vista previa nocturna no se envía y lo aprobado sí", async () => {
    reloj(A_LAS_1200);
    const m = await mundo();
    await m.habilitar();
    const destino = (await m.contacto()).id as string;
    const a = await m.crear();
    await m.marcar([a]);
    await m.correrNoche(A_LAS_2205);
    const A = await procesadoDeNoche(m, a);
    expect(A.status).toBe("pendiente_revision");
    expect(A.vistaPrevia).toBeDefined();
    expect(A.outputs).toEqual([]);
    const cookie = await m.entrar(m.U.email);
    const envio = { destinoId: destino, texto: "Texto." };
    m.enviar.mockClear();

    const antes = await m.ok("GET", `jobs/${a}/send`, { cookie });
    expect(antes).toMatchObject({ enviable: false, motivo: "sin_aprobar", adjunto: null });
    expect(await m.ok("POST", `jobs/${a}/send`, { cookie, body: envio }, 409)).toEqual({ error: "Aprueba los datos y genera el documento antes de enviarlo." });
    expect(await m.ok("GET", `jobs/${a}/outputs/${A.vistaPrevia.id}?format=docx`, { cookie }, 404)).toEqual({ error: "El documento generado no existe" });
    expect(m.enviar).not.toHaveBeenCalled();
    expect((await m.registro(a)).envios).toBeUndefined();

    const g = await m.aprobar(a);
    m.enviar.mockClear();
    await m.ok("POST", `jobs/${a}/send`, { cookie: await m.entrar(m.U.email), body: envio });
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const msg = m.enviar.mock.calls[0]![0] as { adjuntos: Array<{ nombre: string; contenido: Buffer }> };
    expect(msg.adjuntos[0].nombre).toBe(`${g.outputs[0].name}.docx`);
    // `GeneratedOutput.hash` es el sha256 del texto del Word, no de sus bytes (`generateOne` · `envio-documento.test.ts`)
    const adjunto = blocksToText(await docxToBlocks(msg.adjuntos[0].contenido));
    expect(createHash("sha256").update(adjunto).digest("hex")).toBe(g.outputs[0].hash);
    expect(adjunto).toContain("Segunda hoja");
    expect(adjunto).not.toContain("Borrador sin revisar");
    const fin = await m.registro(a);
    expect(fin.envios).toHaveLength(1);
    expect(fin.envios[0].salidaId).toBe(g.outputs[0].id);
    expect(fin.vistaPrevia).toBeUndefined();
  });

  it("C15 · los correos de la tanda con sus asuntos y enlaces", async () => {
    type Msg = { para: string; asunto: string; texto: string };
    const correos = async (m: Mundo, asunto: string) => {
      const de = () => m.enviar.mock.calls.map((c) => c[0] as unknown as Msg).filter((x) => x.asunto === asunto);
      await hasta(async () => de(), (l) => l.length > 0);
      await esperaReal(100);
      return de();
    };
    const limpio = (l: Msg[]) => {
      for (const c of l) {
        expect(c).not.toHaveProperty("adjuntos");
        const texto = JSON.stringify(c);
        for (const no of [RT, "invalid_grant", "11.111.111-1", "ECONNRESET"]) expect(texto).not.toContain(no);
      }
    };
    const url = (ruta: string) => new RegExp(`${APP_URL.replace(/\./g, "\\.")}${ruta}(?![\\w/?-])`);

    // (a)
    const a = await mundo();
    const t = await a.leido();
    await a.conectar();
    a.sim.estado.invalidGrant = true;
    a.enviar.mockClear();
    await a.aprobar(t);
    const vencida = await correos(a, "El acceso a tu carpeta venció");
    expect(vencida.map((c) => c.para)).toEqual([a.E.email]);
    expect(vencida[0].texto).toContain("OneDrive");
    expect(vencida[0].texto).toMatch(url("/configuracion/empresa"));
    limpio(vencida);

    // (b)
    const b = await mundo();
    await b.activarVigilada();
    await b.storage.put(`${b.entrada}/ode-a.txt`, Buffer.from(FICHA));
    b.enviar.mockClear();
    await b.ronda();
    const llegaron = await correos(b, "Llegaron archivos a la carpeta de entrada");
    expect(llegaron.map((c) => c.para)).toEqual([b.E.email]);
    expect(llegaron[0].texto).toMatch(url("/inicio"));
    limpio(llegaron);

    // (c)
    reloj(A_LAS_1200);
    const c = await mundo();
    await c.habilitar();
    const id = await c.crear();
    await c.marcar([id]);
    await c.correrNoche(A_LAS_2205);
    await procesadoDeNoche(c, id);
    c.enviar.mockClear();
    await c.correrNoche(A_LAS_0605);
    const resultado = await correos(c, "Resultado de la noche");
    expect(resultado.map((x) => x.para)).toEqual([c.U.email]);
    expect(resultado[0].texto).toMatch(url("/inicio"));
    limpio(resultado);
  });
});

/** Las 21 rutas públicas de `origin/dev` (`aislamiento.test.ts`), copiadas literal */
const PUBLICAS_PERMITIDAS = [
  "GET health", "GET pack", "POST auth/login", "POST auth/register", "POST auth/logout",
  "POST auth/verify", "POST auth/forgot", "POST auth/reset", "GET auth/invitation/:token", "POST auth/invitation/:token/accept",
  "GET plans",
  "POST cobro/:proveedor/notificacion", "GET cobro/:proveedor/vuelta", "POST cobro/:proveedor/vuelta",
  "POST auth/login/totp", "GET auth/google", "GET auth/google/vuelta", "POST auth/google/cuenta",
  "POST contacto",
  "POST entrada/correo/:secreto",
  "GET seguimiento/:token",
];

describe("#67 INT-1 · coherencia", () => {
  it("C23 · rutas, tareas y avisos finales de la tanda", () => {
    const clave = (r: { metodo: string; patron: string }) => `${r.metodo} ${r.patron}`;
    const deEmpresa = RUTAS.filter((r) => r.sesion && !r.operador).map(clave);
    const nuevas = [
      "POST jobs/:id/outputs/:salida/folder", "GET carpeta", "POST carpeta/conectar", "GET carpeta/vuelta", "DELETE carpeta", "GET night", "PUT night",
      "POST night/now", "GET jobs/:id/night-preview", "GET jobs/:id/send", "POST jobs/:id/send", "GET equivalences",
      "POST equivalences/:id/accept", "POST equivalences/:id/dismiss", "GET equivalences/accepted", "DELETE equivalences/:id",
    ];
    for (const r of nuevas) expect(deEmpresa, r).toContain(r);
    expect(RUTAS.find((r) => clave(r) === "POST plataforma/orgs/:id/night-work")?.operador).toBe(true);
    expect(RUTAS.filter((r) => /vigilad/i.test(r.patron))).toEqual([]);
    expect(RUTAS.filter((r) => !r.sesion && !r.operador).map(clave).sort()).toEqual([...PUBLICAS_PERMITIDAS].sort());

    expect(TAREAS.map((t) => t.nombre)).toEqual(["purga", "cobros", "prueba", "morosidad", "cuota", "bienvenida", "avisos", "limpieza", "respaldo", "vencimientos", "resumen_mensual", "noche"]);
    expect(TAREAS.find((t) => t.nombre === "noche")?.frecuencia).toBe("horaria");

    expect(Object.keys(catalogoAvisos)).toHaveLength(29); // #92, operador_cobro_vencido
    expect(catalogoAvisos).toMatchObject({
      carpeta_vencida: { asunto: "El acceso a tu carpeta venció", apagable: true },
      carpeta_vigilada: { asunto: "Llegaron archivos a la carpeta de entrada", apagable: true },
      resumen_noche: { asunto: "Resultado de la noche", apagable: true },
    });

    const motor = readFileSync(fileURLToPath(new URL("../src/engine/capabase.ts", import.meta.url)), "utf8");
    expect(motor).toContain("this.cola.encolar(");
    expect(motor).not.toContain("createLimiter(");
    expect(motor).not.toContain("this.launch(");
  });
});
