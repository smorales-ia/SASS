/**
 * RF-28 · tareas programadas: `POST plataforma/tareas` (Bearer de `CAPABASE_CRON_SECRET`), las 8 tareas (y `respaldo` de #64 RF-49), el candado en
 * `tareas_corridas`, la corrida al arrancar y los cuerpos de las tareas. Datos inventados (RO-86); la base es un
 * MemoryStore, el correo un doble y nunca hay red. El reloj se fija con `vi.setSystemTime` (solo `Date`).
 *
 * Forma que fija esta prueba (la spec la deja a la implementación):
 *   - `tareas/tareas.ts` exporta `TAREAS`, `claveCandado(tarea, frecuencia, ahora: Date)` y la clase `Tareas`.
 *   - `new Tareas({ store, cuerpos })` con `cuerpos: Record<nombre, (ahora: Date) => Promise<unknown>>` (lo que
 *     devuelve el cuerpo va como `detalle`); `correr(ahora?, { solo?: "diarias" })` → `{ tareas: [...] }`.
 *   - `tareas/prueba.ts` exporta `cerrarPruebas({ store, suscripciones }, ahora)` → `{ suspendidas }`.
 * C14, C15, C16 y C28 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { Suscripciones } from "../src/plataforma/suscripciones";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const SECRETO = "cron-prueba-0000-0000";
const OTRO_SECRETO = "cron-prueba-0000-0001";
const X = "2026-11-20T15:10:00.000Z";
const HOY = Date.parse(X);
/** Reloj del motor en las pruebas de cuerpos: distinto de los `ahora` que usan, para no chocar con el candado del arranque */
const RELOJ_CUERPOS = "2026-10-01T12:00:00.000Z";
const DIA = 86_400_000;
const NO_AUTORIZADO = { error: "No autorizado" };
const NO_EXISTE = { error: "Ruta no encontrada" };

const LISTA = [
  { nombre: "purga", frecuencia: "diaria" },
  { nombre: "cobros", frecuencia: "diaria" },
  { nombre: "prueba", frecuencia: "diaria" },
  { nombre: "morosidad", frecuencia: "diaria" },
  { nombre: "cuota", frecuencia: "diaria" },
  { nombre: "bienvenida", frecuencia: "diaria" },
  { nombre: "avisos", frecuencia: "horaria" },
  { nombre: "limpieza", frecuencia: "diaria" },
  { nombre: "respaldo", frecuencia: "diaria" }, // #64 RF-49
  { nombre: "vencimientos", frecuencia: "diaria" }, // #66 RF-72
  { nombre: "resumen_mensual", frecuencia: "diaria" }, // #66 RF-74
  { nombre: "noche", frecuencia: "horaria" }, // #67 RF-80
] as const;
const NOMBRES: string[] = LISTA.map((t) => t.nombre);
const DIARIAS: string[] = LISTA.filter((t) => t.frecuencia === "diaria").map((t) => t.nombre);
const HORARIAS: string[] = LISTA.filter((t) => t.frecuencia === "horaria").map((t) => t.nombre);

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;
interface Entrada {
  tarea: string;
  frecuencia: string;
  estado: string;
  detalle?: any;
}

// Los módulos de `tareas/` los crea esta tarea: se importan al usarlos, así cada caso mide su comportamiento.
const RUTA_TAREAS = fileURLToPath(new URL("../src/tareas/tareas", import.meta.url));
const RUTA_PRUEBA = fileURLToPath(new URL("../src/tareas/prueba", import.meta.url));
interface TareasInst {
  correr(ahora?: Date, opciones?: { solo?: "diarias" }): Promise<{ tareas: Entrada[] }>;
}
interface ModuloTareas {
  TAREAS: unknown;
  claveCandado: (tarea: string, frecuencia: string, ahora: Date) => string;
  Tareas: new (deps: { store: unknown; cuerpos: Record<string, (ahora: Date) => Promise<unknown>> }) => TareasInst;
}
interface ModuloPrueba {
  cerrarPruebas: (deps: { store: unknown; suscripciones: unknown }, ahora: Date) => Promise<{ suspendidas: number }>;
}
const cargarTareas = async () => (await import(/* @vite-ignore */ RUTA_TAREAS)) as ModuloTareas;
const cargarPrueba = async () => (await import(/* @vite-ignore */ RUTA_PRUEBA)) as ModuloPrueba;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; bearer?: string; ip?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.ip ? { "x-real-ip": init.ip } : {}),
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer !== undefined ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (iso: string | number) => vi.setSystemTime(typeof iso === "number" ? iso : Date.parse(iso));
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

const dirs: string[] = [];
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
}

/** Un motor sobre un MemoryStore (o el que se pase), con el reloj en `reloj` y correo doble */
async function crear(reloj: string = RELOJ_CUERPOS, store: MemoryStore = new MemoryStore()): Promise<Mundo> {
  enT(reloj);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "tareas-"));
  dirs.push(dir);
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  if (!(await store.collection<any>("planes").find()).length)
    for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
      await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false } as never);
  await app.whenReady();
  return { app, h: createHandlers(app), store };
}

async function registrar(w: Mundo, orgName: string, name: string, email: string) {
  const res = await llamar(w.h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  await w.store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  await esperaReal(30); // el correo del registro no es de esta prueba
  const cookie = cookieDe(res);
  return { oid: j.org.id as string, uid: j.user.id as string, cookie, token: cookie.split("=")[1] };
}

/** `app.tareas.correr(ahora)` del motor real (la propiedad `tareas` la crea esta tarea) */
async function correrApp(w: Mundo, ahora: Date) {
  const tareas = (w.app as unknown as { tareas?: TareasInst }).tareas;
  expect(tareas, "el motor expone `tareas`").toBeDefined();
  return tareas!.correr(ahora);
}

const corridas = (store: MemoryStore) => store.collection<Ent>("tareas_corridas").find();
const idsCorridas = async (store: MemoryStore) => (await corridas(store)).map((r) => r.id).sort();
const entrada = (r: { tareas: Entrada[] }, tarea: string) => r.tareas.find((t) => t.tarea === tarea)!;
const estados = (r: { tareas: Entrada[] }) => r.tareas.map((t) => t.estado);
const subCol = (store: MemoryStore, oid: string) => store.paraEmpresa(oid).collection<Ent>("suscripciones");
const fijarSub = (store: MemoryStore, oid: string, cambios: Record<string, unknown>) =>
  subCol(store, oid).update(`sus_${oid}`, (s) => {
    for (const [k, v] of Object.entries(cambios)) {
      if (v === undefined) delete s[k];
      else s[k] = v;
    }
  });
const avisosDe = (store: MemoryStore, oid: string) => store.paraEmpresa(oid).collection<Ent>("avisos").find();
const trabajos = async (store: MemoryStore, oid: string, n: number, createdAt: string, prefijo: string) => {
  for (let i = 0; i < n; i++) {
    await store.paraEmpresa(oid).collection<Ent>("jobs").insert({ id: `${prefijo}_${i}`, orgId: oid, createdBy: "u_x", name: "Trabajo Prueba", templateId: "t", status: "borrador", createdAt, updatedAt: createdAt } as never);
  }
};
const agregarMiembro = (store: MemoryStore, oid: string) =>
  store.collection<Ent>("users").insert({ id: `u_miembro_${oid}`, orgId: oid, email: "miembro@prueba.test", name: "Edu Miembro", role: "editor", passwordHash: "x", createdAt: new Date(HOY).toISOString() } as never);

/** Cuerpos espía que devuelven `{}` */
const espias = () => Object.fromEntries(NOMBRES.map((n) => [n, vi.fn(async (_a: Date) => ({}))])) as Record<string, ReturnType<typeof vi.fn> & ((a: Date) => Promise<unknown>)>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "400");
  vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-28 · lista y candado", () => {
  it("C1 · las 8 tareas de RF-28 en orden", async () => {
    const { TAREAS } = await cargarTareas();
    expect(TAREAS).toEqual(LISTA.map((t) => ({ ...t })));
  });

  it("C2 · el candado usa el día y la hora de Santiago", async () => {
    const { claveCandado } = await cargarTareas();
    expect(claveCandado("purga", "diaria", new Date("2026-11-21T02:30:00.000Z"))).toBe("purga:2026-11-20");
    expect(claveCandado("avisos", "horaria", new Date("2026-11-21T02:30:00.000Z"))).toBe("avisos:2026-11-20T23");
    expect(claveCandado("purga", "diaria", new Date("2026-11-21T03:00:00.000Z"))).toBe("purga:2026-11-21");
    expect(claveCandado("avisos", "horaria", new Date("2026-11-21T03:00:00.000Z"))).toBe("avisos:2026-11-21T00");
    expect(claveCandado("purga", "diaria", new Date("2026-07-15T03:30:00.000Z"))).toBe("purga:2026-07-14");
  });

  it("C3 · la primera corrida corre todo y deja el candado", async () => {
    const { Tareas } = await cargarTareas();
    const store = new MemoryStore();
    const cuerpos = espias();
    const ahora = new Date(X);
    const r = await new Tareas({ store, cuerpos }).correr(ahora);
    for (const n of NOMBRES) {
      expect(cuerpos[n], n).toHaveBeenCalledTimes(1);
      expect(cuerpos[n].mock.calls[0][0], n).toEqual(ahora);
    }
    expect(r.tareas).toHaveLength(NOMBRES.length);
    expect(r.tareas.map((t) => t.tarea)).toEqual(NOMBRES);
    for (const [i, t] of r.tareas.entries()) expect(t).toMatchObject({ tarea: LISTA[i].nombre, frecuencia: LISTA[i].frecuencia, estado: "corrida" });
    const regs = await corridas(store);
    expect(regs.map((x) => x.id).sort()).toEqual(
      ["purga:2026-11-20", "prueba:2026-11-20", "cobros:2026-11-20", "morosidad:2026-11-20", "cuota:2026-11-20", "bienvenida:2026-11-20", "avisos:2026-11-20T12", "limpieza:2026-11-20", "respaldo:2026-11-20", "vencimientos:2026-11-20", "resumen_mensual:2026-11-20", "noche:2026-11-20T12"].sort(),
    );
    for (const x of regs) {
      expect(x.resultado, x.id).toBe("ok");
      expect(typeof x.inicio, x.id).toBe("string");
      expect(typeof x.fin, x.id).toBe("string");
      expect(Number.isNaN(Date.parse(x.inicio)), x.id).toBe(false);
      expect(Number.isNaN(Date.parse(x.fin)), x.id).toBe(false);
    }
  });

  it("C4 · una vez por día y por hora", async () => {
    const { Tareas } = await cargarTareas();
    const store = new MemoryStore();
    const cuerpos = espias();
    const t = new Tareas({ store, cuerpos });
    await t.correr(new Date(X));
    for (const n of NOMBRES) cuerpos[n].mockClear();
    const a = await t.correr(new Date("2026-11-20T15:40:00.000Z"));
    for (const n of NOMBRES) expect(cuerpos[n], `15:40 ${n}`).not.toHaveBeenCalled();
    expect(estados(a)).toEqual(Array(NOMBRES.length).fill("saltada"));
    const b = await t.correr(new Date("2026-11-20T16:10:00.000Z"));
    for (const n of HORARIAS) {
      expect(cuerpos[n], `16:10 ${n}`).toHaveBeenCalledTimes(1);
      expect(entrada(b, n).estado, n).toBe("corrida");
    }
    for (const n of DIARIAS) expect(cuerpos[n], `16:10 ${n}`).not.toHaveBeenCalled();
    expect(b.tareas.filter((x) => !HORARIAS.includes(x.tarea)).map((x) => x.estado)).toEqual(Array(DIARIAS.length).fill("saltada"));
    for (const n of NOMBRES) cuerpos[n].mockClear();
    const c = await t.correr(new Date("2026-11-21T15:10:00.000Z"));
    for (const n of NOMBRES) expect(cuerpos[n], `día siguiente ${n}`).toHaveBeenCalledTimes(1);
    expect(estados(c)).toEqual(Array(NOMBRES.length).fill("corrida"));
  });

  it("C5 · dos llamadas a la vez corren cada tarea una vez", async () => {
    const { Tareas } = await cargarTareas();
    const store = new MemoryStore();
    const cuerpos = espias();
    const t = new Tareas({ store, cuerpos });
    const x = new Date(X);
    const [r1, r2] = await Promise.all([t.correr(x), t.correr(x)]);
    for (const n of NOMBRES) {
      expect(cuerpos[n], n).toHaveBeenCalledTimes(1);
      expect([entrada(r1, n).estado, entrada(r2, n).estado].sort(), n).toEqual(["corrida", "saltada"]);
    }
  });

  it("C6 · una tarea con error no frena a las demás y se reintenta", async () => {
    const { Tareas } = await cargarTareas();
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const store = new MemoryStore();
    const cuerpos = espias();
    cuerpos.cuota = vi.fn(async (_a: Date) => {
      throw new Error("falla de prueba 123");
    }) as never;
    const t = new Tareas({ store, cuerpos });
    const r1 = await t.correr(new Date(X));
    expect(entrada(r1, "cuota")).toEqual({ tarea: "cuota", frecuencia: "diaria", estado: "error" });
    expect(r1.tareas.filter((x) => x.tarea !== "cuota").map((x) => x.estado)).toEqual(Array(NOMBRES.length - 1).fill("corrida"));
    expect(JSON.stringify(r1)).not.toContain("falla de prueba 123");
    const ids = await idsCorridas(store);
    expect(ids).not.toContain("cuota:2026-11-20");
    expect(ids).toContain("purga:2026-11-20");
    expect(err.mock.calls.some((c) => c.map(String).join(" ").includes("cuota"))).toBe(true);
    const r2 = await t.correr(new Date("2026-11-20T15:20:00.000Z"));
    expect(cuerpos.cuota).toHaveBeenCalledTimes(2);
    expect(r2.tareas.filter((x) => x.tarea !== "cuota").map((x) => x.estado)).toEqual(Array(NOMBRES.length - 1).fill("saltada"));
  });

  it("C7 · solo las diarias", async () => {
    const { Tareas } = await cargarTareas();
    const store = new MemoryStore();
    const cuerpos = espias();
    const r = await new Tareas({ store, cuerpos }).correr(new Date(X), { solo: "diarias" });
    expect(r.tareas).toHaveLength(DIARIAS.length);
    expect(r.tareas.map((x) => x.tarea)).toEqual(DIARIAS);
    expect(cuerpos.avisos).not.toHaveBeenCalled();
    expect(cuerpos.purga).toHaveBeenCalledTimes(1);
    expect((await idsCorridas(store)).filter((i) => i.startsWith("avisos:"))).toEqual([]);
    expect((await idsCorridas(store)).filter((i) => i.startsWith("purga:"))).toEqual(["purga:2026-11-20"]);
  });

  it("C8 · un candado sin fin se respeta hasta el día siguiente", async () => {
    const { Tareas } = await cargarTareas();
    const store = new MemoryStore();
    await store.collection<Ent>("tareas_corridas").insert({ id: "purga:2026-11-20", tarea: "purga", inicio: "2026-11-20T15:00:00.000Z" });
    const cuerpos = espias();
    const t = new Tareas({ store, cuerpos });
    const a = await t.correr(new Date("2026-11-20T15:10:00.000Z"));
    expect(cuerpos.purga).not.toHaveBeenCalled();
    expect(entrada(a, "purga").estado).toBe("saltada");
    expect(entrada(a, "prueba").estado).toBe("corrida");
    const b = await t.correr(new Date("2026-11-21T02:30:00.000Z"));
    expect(cuerpos.purga).not.toHaveBeenCalled();
    expect(entrada(b, "purga").estado).toBe("saltada");
    const c = await t.correr(new Date("2026-11-21T15:10:00.000Z"));
    expect(cuerpos.purga).toHaveBeenCalledTimes(1);
    expect(entrada(c, "purga").estado).toBe("corrida");
  });
});

describe("RF-28 · la ruta", () => {
  it("C9 · sin el secreto la ruta no existe", async () => {
    const w = await crear(X);
    for (const valor of [undefined, "", "   "]) {
      vi.stubEnv("CAPABASE_CRON_SECRET", valor);
      const res = await llamar(w.h, "POST", "plataforma/tareas", { bearer: SECRETO });
      expect(res.status, `valor ${JSON.stringify(valor)}`).toBe(404);
      expect(await res.json()).toEqual(NO_EXISTE);
      expect(await idsCorridas(w.store), `valor ${JSON.stringify(valor)}`).not.toContain("avisos:2026-11-20T12");
    }
    // gemelo de presencia: con la variable, la misma petición existe y corre
    vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
    expect((await llamar(w.h, "POST", "plataforma/tareas", { bearer: SECRETO })).status).toBe(200);
    expect(await idsCorridas(w.store)).toContain("avisos:2026-11-20T12");
  });

  it("C10 · sin el Bearer del secreto, 401 No autorizado sin efectos", async () => {
    const w = await crear(X);
    const A = await registrar(w, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
    const intentos: Array<{ bearer?: string }> = [{}, { bearer: OTRO_SECRETO }, { bearer: "otro" }, { bearer: A.token }];
    for (const init of intentos) {
      const res = await llamar(w.h, "POST", "plataforma/tareas", init);
      expect(res.status, JSON.stringify(init)).toBe(401);
      expect(await res.json()).toEqual(NO_AUTORIZADO);
    }
    expect(await idsCorridas(w.store)).not.toContain("avisos:2026-11-20T12");
    // gemelo de presencia: el Bearer correcto sí corre
    expect((await llamar(w.h, "POST", "plataforma/tareas", { bearer: SECRETO })).status).toBe(200);
    expect(await idsCorridas(w.store)).toContain("avisos:2026-11-20T12");
  });

  it("C11 · el Bearer correcto corre lo pendiente y responde el resumen", async () => {
    const w = await crear(X);
    const r1 = await llamar(w.h, "POST", "plataforma/tareas", { bearer: SECRETO });
    expect(r1.status).toBe(200);
    const j1 = (await r1.json()) as { tareas: Entrada[] };
    expect(j1.tareas).toHaveLength(NOMBRES.length);
    expect(j1.tareas.map((t) => t.tarea)).toEqual(NOMBRES);
    expect(j1.tareas.map((t) => t.estado)).toEqual(NOMBRES.map((n) => (HORARIAS.includes(n) ? "corrida" : "saltada")));
    const r2 = await llamar(w.h, "POST", "plataforma/tareas", { bearer: SECRETO });
    expect(r2.status).toBe(200);
    expect(((await r2.json()) as { tareas: Entrada[] }).tareas.map((t) => t.estado)).toEqual(Array(NOMBRES.length).fill("saltada"));
  });

  it("C12 · la ruta de tareas queda fuera de la lista de IP", async () => {
    const w = await crear(X);
    vi.stubEnv("CAPABASE_OPERADOR_IPS", "10.0.0.1");
    const ip = "10.0.0.2";
    const a = await llamar(w.h, "POST", "plataforma/tareas", { bearer: SECRETO, ip });
    expect(a.status).toBe(200);
    expect(((await a.json()) as { tareas: Entrada[] }).tareas).toHaveLength(NOMBRES.length);
    const b = await llamar(w.h, "POST", "plataforma/tareas", { bearer: OTRO_SECRETO, ip });
    expect(b.status).toBe(401);
    expect(await b.json()).toEqual(NO_AUTORIZADO);
    vi.stubEnv("CAPABASE_CRON_SECRET", undefined);
    const c = await llamar(w.h, "POST", "plataforma/tareas", { bearer: SECRETO, ip });
    expect(c.status).toBe(404);
    expect(await c.json()).toEqual(NO_EXISTE);
    vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
    const d = await llamar(w.h, "POST", "plataforma/auth/login", { ip, body: { email: "op@prueba.test", password: "x" } });
    expect(d.status).toBe(404);
    expect(await d.json()).toEqual(NO_EXISTE);
  });

  it("C13 · la ruta está en RUTAS con su marca", async () => {
    const w = await crear(X);
    const r = RUTAS.filter((x) => x.patron === "plataforma/tareas");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ metodo: "POST", sesion: false, operador: true });
    expect(() => createHandlers(w.app)).not.toThrow();
  });
});

describe("RF-28 · arranque", () => {
  it("C17 · al arrancar corren las diarias pendientes una vez", async () => {
    const store = new MemoryStore();
    await crear(X, store);
    expect(await idsCorridas(store)).toEqual(DIARIAS.map((n) => `${n}:2026-11-20`).sort());
    expect((await idsCorridas(store)).filter((i) => i.startsWith("avisos:"))).toEqual([]);
    const antes = (await corridas(store)).find((r) => r.id === "purga:2026-11-20")!;
    await crear(new Date(HOY + 60_000).toISOString(), store);
    const despues = await corridas(store);
    expect(despues).toHaveLength(DIARIAS.length);
    expect(despues.find((r) => r.id === "purga:2026-11-20")!.inicio).toBe(antes.inicio);
  });

  it("C18 · una tarea que falla al arrancar no impide que el motor quede listo", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(Capabase.prototype, "purgeExpired").mockRejectedValue(new Error("falla de arranque 456"));
    const store = new MemoryStore();
    const w = await crear(X, store);
    expect(await idsCorridas(store)).toEqual(["prueba", "cobros", "morosidad", "cuota", "bienvenida", "limpieza", "respaldo", "vencimientos", "resumen_mensual"].map((n) => `${n}:2026-11-20`).sort());
    expect(err.mock.calls.some((c) => c.map(String).join(" ").includes("purga"))).toBe(true);
    expect((await llamar(w.h, "GET", "health")).status).toBe(200);
  });
});

describe("RF-28 · cuerpos", () => {
  it("C19 · la prueba vencida queda suspendida (fin_prueba)", async () => {
    const w = await crear();
    const A = await registrar(w, "Empresa A", "Ana Prueba", "admin@prueba.test");
    const B = await registrar(w, "Empresa B", "Beto Prueba", "beto@prueba.test");
    const C = await registrar(w, "Empresa C", "Cata Prueba", "cata@prueba.test");
    const D = await registrar(w, "Empresa D", "Dani Prueba", "dani@prueba.test");
    await fijarSub(w.store, A.oid, { estado: "prueba", pruebaHasta: "2026-11-10T12:00:00.000Z" });
    await fijarSub(w.store, B.oid, { estado: "prueba", pruebaHasta: "2026-11-12T12:00:00.000Z" });
    await fijarSub(w.store, C.oid, { estado: "activa", pruebaHasta: "2026-11-01T12:00:00.000Z", periodoFin: "2026-12-31T12:00:00.000Z" });
    await fijarSub(w.store, D.oid, { estado: "suspendida", suspendidaPor: "operador", pruebaHasta: "2026-11-01T12:00:00.000Z" });
    const sub = async (oid: string) => (await subCol(w.store, oid).find())[0];
    const r1 = await correrApp(w, new Date("2026-11-09T15:00:00.000Z"));
    expect(entrada(r1, "prueba").estado).toBe("corrida");
    expect((await sub(A.oid)).estado).toBe("prueba");
    const r2 = await correrApp(w, new Date("2026-11-10T15:00:00.000Z"));
    expect((await sub(A.oid)).estado).toBe("suspendida");
    expect((await sub(A.oid)).suspendidaPor).toBe("fin_prueba");
    expect(entrada(r2, "prueba").detalle).toEqual({ suspendidas: 1 });
    expect((await sub(B.oid)).estado).toBe("prueba");
    expect((await sub(C.oid)).estado).toBe("activa");
    expect((await sub(D.oid)).estado).toBe("suspendida");
    expect((await sub(D.oid)).suspendidaPor).toBe("operador");
    const cuenta = await llamar(w.h, "GET", "account", { cookie: A.cookie });
    expect(cuenta.status).toBe(200);
    expect(await cuenta.json()).toMatchObject({ estado: "suspendida", motivoSuspension: "fin_prueba" });
  });

  it("C20 · cerrarPruebas es el cierre único y no repite", async () => {
    const w = await crear();
    const A = await registrar(w, "Empresa A", "Ana Prueba", "admin@prueba.test");
    await fijarSub(w.store, A.oid, { estado: "prueba", pruebaHasta: "2026-11-10T12:00:00.000Z" });
    const { cerrarPruebas } = await cargarPrueba();
    const deps = { store: w.store, suscripciones: new Suscripciones(w.store) };
    const ahora = new Date("2026-11-10T15:00:00.000Z");
    expect(await cerrarPruebas(deps, ahora)).toEqual({ suspendidas: 1 });
    const tras1 = (await subCol(w.store, A.oid).find())[0];
    expect(tras1).toMatchObject({ estado: "suspendida", suspendidaPor: "fin_prueba" });
    expect(await cerrarPruebas(deps, ahora)).toEqual({ suspendidas: 0 });
    expect((await subCol(w.store, A.oid).find())[0]).toEqual(tras1);
  });

  it("C21 · avisos de cuota al 80 % y al 100 %, una vez por mes", async () => {
    const w = await crear();
    const A = await registrar(w, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
    await agregarMiembro(w.store, A.oid);
    await trabajos(w.store, A.oid, 23, "2026-11-05T15:00:00.000Z", "j1");
    const cuota = async (evento: string) => (await avisosDe(w.store, A.oid)).filter((a) => a.evento === evento);
    await correrApp(w, new Date("2026-11-15T15:00:00.000Z"));
    expect(await cuota("cuota_80")).toHaveLength(0);
    expect(await cuota("cuota_100")).toHaveLength(0);
    await trabajos(w.store, A.oid, 1, "2026-11-06T15:00:00.000Z", "j2");
    await correrApp(w, new Date("2026-11-16T15:00:00.000Z"));
    const c80 = await cuota("cuota_80");
    expect(c80).toHaveLength(2);
    expect(c80.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    for (const a of c80) {
      expect(a.uid).toBe(A.uid);
      expect(a.asunto).toBe("Usaste el 80 % de tu plan este mes");
      expect(a.cuerpo).toBe("Empresa Prueba usó 24 de 30 documentos del plan Inicial este mes. Puedes cambiar de plan en https://app.prueba.test/configuracion/plan.");
    }
    expect(await cuota("cuota_100")).toHaveLength(0);
    await correrApp(w, new Date("2026-11-17T15:00:00.000Z"));
    expect(await cuota("cuota_80")).toHaveLength(2);
    await trabajos(w.store, A.oid, 6, "2026-11-07T15:00:00.000Z", "j3");
    await correrApp(w, new Date("2026-11-18T15:00:00.000Z"));
    const c100 = await cuota("cuota_100");
    expect(c100).toHaveLength(2);
    expect(c100.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    for (const a of c100) {
      expect(a.uid).toBe(A.uid);
      expect(a.asunto).toBe("Usaste el 100 % de tu plan este mes");
      expect(a.cuerpo).toContain("usó 30 de 30 documentos");
    }
    expect(await cuota("cuota_80")).toHaveLength(2);
  });

  it("C22 · cuota avisa solo el umbral más alto y el mes de Santiago", async () => {
    const w = await crear();
    const A = await registrar(w, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
    const E = await registrar(w, "Otra Empresa", "Eva Prueba", "eva@prueba.test");
    await trabajos(w.store, A.oid, 30, "2026-11-05T15:00:00.000Z", "ja");
    await trabajos(w.store, E.oid, 24, "2026-10-05T15:00:00.000Z", "je");
    await correrApp(w, new Date("2026-11-20T15:00:00.000Z"));
    const deA = await avisosDe(w.store, A.oid);
    expect(deA.filter((a) => a.evento === "cuota_80")).toHaveLength(0);
    const c100 = deA.filter((a) => a.evento === "cuota_100");
    expect(c100).toHaveLength(2);
    for (const a of c100) expect(a.uid).toBe(A.uid);
    const deE = await avisosDe(w.store, E.oid);
    expect(deE.filter((a) => a.evento === "cuota_80" || a.evento === "cuota_100")).toHaveLength(0);
  });

  it("C23 · limpieza de tokens, sesiones e intentos", async () => {
    const w = await crear();
    const ahora = new Date("2026-11-20T15:00:00.000Z");
    const t0 = ahora.getTime();
    const tokens = w.store.collection<Ent>("tokens");
    const tok = (id: string, expira: string, extra: Record<string, unknown> = {}) =>
      tokens.insert({ id, tipo: "verificacion", hash: `h_${id}`, email: "x@prueba.test", expira, creado: "2026-10-01T00:00:00.000Z", ...extra } as never);
    await tok("t1", "2026-11-20T14:59:00.000Z");
    await tok("t2", "2026-11-21T15:00:00.000Z");
    await tok("t3", "2026-11-20T18:00:00.000Z", { usado: true });
    await tok("t4", "2026-11-01T00:00:00.000Z", { anulado: true });
    const sesiones = w.store.collection<Ent>("sesiones");
    const ses = (id: string, expira: string, revocada: string | null = null) =>
      sesiones.insert({ id, uid: "u_x", oid: "o_x", creada: "2026-10-01T00:00:00.000Z", expira, ultimoUso: "2026-10-01T00:00:00.000Z", ip: "", agente: "Chrome en Linux", revocada } as never);
    await ses("s1", "2026-10-20T14:00:00.000Z");
    await ses("s2", "2026-10-22T15:00:00.000Z");
    await ses("s3", "2026-10-15T00:00:00.000Z", "2026-10-01T00:00:00.000Z");
    await ses("s4", "2026-12-01T00:00:00.000Z");
    const intentos = w.store.collection<Ent>("intentos");
    const min = 60_000;
    await intentos.insert({ id: "i1", cuenta: 1, desde: t0 - 16 * min, bloqueadoHasta: null } as never);
    await intentos.insert({ id: "i2", cuenta: 1, desde: t0 - 5 * min, bloqueadoHasta: null } as never);
    await intentos.insert({ id: "i3", cuenta: 8, desde: t0 - 20 * min, bloqueadoHasta: t0 + 10 * min } as never);
    await intentos.insert({ id: "i4", cuenta: 8, desde: t0 - 40 * min, bloqueadoHasta: t0 - 10 * min } as never);
    const r = await correrApp(w, ahora);
    const ids = async (n: string) => (await w.store.collection<Ent>(n).find()).map((x) => x.id).sort();
    expect(await ids("tokens")).toEqual(["t2", "t3"]);
    expect(await ids("sesiones")).toEqual(["s2", "s4"]);
    expect(await ids("intentos")).toEqual(["i2", "i3"]);
    expect(entrada(r, "limpieza").detalle).toEqual({ tokens: 2, sesiones: 2, intentos: 2 });
  });

  it("C24 · la tarea horaria reintenta los correos", async () => {
    const w = await crear();
    const reintentar = vi.spyOn(w.app.avisos, "reintentar").mockResolvedValue({ intentados: 3 });
    const ahora = new Date("2026-11-20T15:00:00.000Z");
    const r = await correrApp(w, ahora);
    expect(reintentar).toHaveBeenCalledTimes(1);
    expect((reintentar.mock.calls[0][0] as Date).getTime()).toBe(ahora.getTime());
    expect(entrada(r, "avisos")).toEqual({ tarea: "avisos", frecuencia: "horaria", estado: "corrida", detalle: { intentados: 3 } });
  });

  it("C25 · la purga de retención corre como tarea", async () => {
    const w = await crear();
    const A = await registrar(w, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
    await w.store.collection<Ent>("orgs").update(A.oid, (o) => void (o.settings.retentionDays = 30));
    const ahoraReal = Date.now();
    const viejo = new Date(ahoraReal - 40 * DIA).toISOString();
    const reciente = new Date(ahoraReal - 5 * DIA).toISOString();
    const jobs = w.store.paraEmpresa(A.oid).collection<Ent>("jobs");
    await jobs.insert({ id: "j_viejo", orgId: A.oid, createdBy: A.uid, name: "Viejo", templateId: "t", status: "borrador", createdAt: viejo, updatedAt: viejo } as never);
    await jobs.insert({ id: "j_reciente", orgId: A.oid, createdBy: A.uid, name: "Reciente", templateId: "t", status: "borrador", createdAt: reciente, updatedAt: reciente } as never);
    const r = await correrApp(w, new Date("2026-11-10T15:00:00.000Z"));
    const quedan = (await jobs.find()).map((j) => j.id);
    expect(quedan).not.toContain("j_viejo");
    expect(quedan).toContain("j_reciente");
    expect(entrada(r, "purga").estado).toBe("corrida");
  });

  it("C26 · cobros y morosidad corren las funciones de RF-23", async () => {
    const w = await crear();
    const A = await registrar(w, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
    const B = await registrar(w, "Otra Empresa", "Beto Prueba", "beto@prueba.test");
    await fijarSub(w.store, A.oid, { estado: "activa", periodoInicio: "2026-10-01T12:00:00.000Z", periodoFin: "2026-11-01T12:00:00.000Z" });
    await fijarSub(w.store, B.oid, { estado: "pago_pendiente", morosaDesde: "2026-10-20T12:00:00.000Z", periodoInicio: "2026-10-01T12:00:00.000Z", periodoFin: "2026-11-01T12:00:00.000Z" });
    const r = await correrApp(w, new Date("2026-11-02T15:00:00.000Z"));
    const a = (await subCol(w.store, A.oid).find())[0];
    const b = (await subCol(w.store, B.oid).find())[0];
    expect(a.estado).toBe("pago_pendiente");
    expect(a.morosaDesde).toBe("2026-11-02T15:00:00.000Z");
    expect(b.estado).toBe("suspendida");
    expect(b.suspendidaPor).toBe("impago");
    expect(entrada(r, "cobros").estado).toBe("corrida");
    expect(entrada(r, "morosidad").estado).toBe("corrida");
  });

  it("C27 · el motor corre las 8 tareas con sus cuerpos reales", async () => {
    const w = await crear();
    const A = await registrar(w, "Empresa Prueba", "Ana Prueba", "admin@prueba.test");
    const r = await correrApp(w, new Date("2026-11-20T15:00:00.000Z"));
    expect(r.tareas.map((t) => t.tarea)).toEqual(NOMBRES);
    expect(estados(r)).toEqual(Array(NOMBRES.length).fill("corrida"));
    expect((await subCol(w.store, A.oid).find())[0].estado).toBe("prueba");
  });
});
