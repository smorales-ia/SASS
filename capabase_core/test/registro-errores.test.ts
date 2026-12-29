/**
 * #64 · RF-48 · registro de errores en el núcleo (C1 a C14): filtro, patrón de ruta, opciones, aviso del 500 y de las
 * tareas, y CSP. Datos inventados (RO-86); la base es un MemoryStore, el correo un doble y nunca hay red ni Sentry.
 * Los miembros nuevos se leen con un molde de tipo: así cada caso falla por el comportamiento que falta.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import * as core from "../src/index";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, type Collection } from "../src/server";
import { Tareas } from "../src/tareas/tareas";
import type { Entity } from "../src/store/store";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const DSN = "https://clavepublicaprueba@o0.ingest.sentry.io/0";
const SECRETO = "cron-prueba-0000-0000";
const CUERPO_500 = '{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}';
const LOG_500 = "[capabase] error inesperado:";

type Ev = Record<string, any>;
type Contexto = { origen: string; ruta: string; metodo?: string };
interface Opciones {
  dsn: string;
  environment: string;
  release?: string;
  sendDefaultPii: boolean;
  beforeBreadcrumb: (b: unknown) => unknown;
  beforeSend: (e: Ev) => Ev;
}
/** Lo que la spec pide exportar desde `@capabase/core` */
const nuevo = core as unknown as {
  POR_CONFIRMAR_SENTRY: { camposEvento: string[]; etiquetas: string[] };
  filtrarEvento: (evento: Ev, porOmision: Partial<Contexto>) => Ev;
  rutaComoPatron: (pathname: string) => string;
  origenSentry: (dsn: string | undefined) => string | null;
  opcionesSentry: (o: Record<string, unknown>) => Opciones | null;
  avisarError: (reportar: unknown, error: unknown, contexto: Contexto) => unknown;
  securityHeaders: (o: { production: boolean; conexiones?: string[] }) => Array<{ key: string; value: string }>;
};

const eventoCompleto = (): Ev => ({
  event_id: "e1",
  timestamp: 1,
  platform: "node",
  level: "error",
  environment: "dev",
  release: "abc1234",
  message: "Cliente Prueba",
  request: {
    url: "https://app.ejemplo.cl/api/jobs/job_x1?token=tok-prueba",
    data: '{"nombre":"Cliente Prueba"}',
    cookies: { cb_session_juridico: "tok-prueba" },
    headers: { cookie: "cb_session_juridico=tok-prueba", authorization: "Bearer tok-prueba" },
    query_string: "token=tok-prueba",
  },
  user: { email: "cliente@ejemplo.cl", ip_address: "10.0.0.1" },
  breadcrumbs: [{ message: "cliente@ejemplo.cl" }],
  extra: { rut: "11.111.111-1" },
  contexts: { response: { data: "Cliente Prueba" } },
  tags: { origen: "api", metodo: "GET", ruta: "jobs/:id", correo: "cliente@ejemplo.cl" },
  exception: {
    values: [
      {
        type: "TypeError",
        value: "falló para cliente@ejemplo.cl 11.111.111-1 Cliente Prueba",
        stacktrace: { frames: [{ filename: "app.js", function: "f", lineno: 3, colno: 7, in_app: true, vars: { nombre: "Cliente Prueba" }, context_line: "const x = 1" }] },
      },
    ],
  },
});

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

/** MemoryStore cuyas lecturas de las colecciones en `rotas` lanzan */
class Rompible extends MemoryStore {
  rotas = new Set<string>();
  falla = new Error("falla de prueba cliente@ejemplo.cl");
  override collection<T extends Entity>(name: string): Collection<T> {
    const c = super.collection<T>(name);
    const revisar = () => {
      if (this.rotas.has(name)) throw this.falla;
    };
    return {
      ...c,
      get: async (id) => (revisar(), c.get(id)),
      find: async (...a: Parameters<Collection<T>["find"]>) => (revisar(), c.find(...a)),
      findOne: async (...a: Parameters<Collection<T>["findOne"]>) => (revisar(), c.findOne(...a)),
    };
  }
}

const dirs: string[] = [];
const sueltas: unknown[] = [];
const alRechazar = (razon: unknown) => void sueltas.push(razon);
const unCiclo = () => new Promise((r) => setTimeout(r, 20));

async function crearMotor(extra: Record<string, unknown> = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "errores-"));
  dirs.push(dir);
  const store = new Rompible();
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false, ...extra } as never);
  await app.whenReady();
  return { app, h: createHandlers(app), store };
}

type Mundo = Awaited<ReturnType<typeof crearMotor>>;
function llamar(m: Mundo, metodo: "GET" | "POST", ruta: string, init: { body?: unknown; bearer?: string } = {}): Promise<Response> {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return m.h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

/** La llamada a `console.error` del 500: su orden de invocación */
const ordenDelLog = (espia: { mock: { calls: unknown[][]; invocationCallOrder: number[] } }) => {
  const i = espia.mock.calls.findIndex((c) => c[0] === LOG_500);
  expect(i, "console.error del 500").toBeGreaterThanOrEqual(0);
  return espia.mock.invocationCallOrder[i]!;
};

beforeEach(() => {
  sueltas.length = 0;
  process.on("unhandledRejection", alRechazar);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_COBRO", "");
});
afterEach(async () => {
  await unCiclo();
  process.off("unhandledRejection", alRechazar);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#64 RF-48 · filtro, patrón y opciones", () => {
  it("C1 · el filtro deja salir solo la lista blanca", () => {
    const r = nuevo.filtrarEvento(eventoCompleto(), { origen: "api" });
    const texto = JSON.stringify(r);
    for (const dato of ["Cliente Prueba", "cliente@ejemplo.cl", "11.111.111-1", "tok-prueba", "cb_session_juridico", "10.0.0.1", "job_x1", "const x = 1"]) {
      expect(texto, dato).not.toContain(dato);
    }
    for (const clave of Object.keys(r)) expect(nuevo.POR_CONFIRMAR_SENTRY.camposEvento, clave).toContain(clave);
    expect(r.tags).toStrictEqual({ origen: "api", metodo: "GET", ruta: "jobs/:id" });
    expect(r.environment).toBe("dev");
    expect(r.release).toBe("abc1234");
    expect(r.exception.values).toStrictEqual([{ type: "TypeError", stacktrace: { frames: [{ filename: "app.js", function: "f", lineno: 3, colno: 7, in_app: true }] } }]);
  });

  it("C2 · tabla por confirmar y etiquetas por omisión", () => {
    expect(nuevo.POR_CONFIRMAR_SENTRY?.camposEvento).toEqual(["event_id", "timestamp", "platform", "level", "environment", "release", "sdk", "tags", "exception"]);
    expect(nuevo.POR_CONFIRMAR_SENTRY.etiquetas).toEqual(["origen", "metodo", "ruta"]);
    expect(nuevo.filtrarEvento({ tags: {} }, { origen: "pantalla", ruta: "/operaciones/[id]" }).tags).toEqual({ origen: "pantalla", ruta: "/operaciones/[id]" });
    expect(nuevo.filtrarEvento({ tags: { origen: "api", ruta: "plans" } }, { origen: "pantalla", ruta: "/operaciones/[id]" }).tags).toEqual({ origen: "api", ruta: "plans" });
  });

  it("C3 · la ruta de una pantalla sale como patrón", () => {
    const entradas = ["/operaciones/m4k2a9f3c1d2e3f4/revision?tab=1#x", "/acceso/invitacion/AbC-xyz_123", "/configuracion/seguridad", "/plataforma/empresas/org_1a2b", "/"];
    expect(entradas.map((e) => nuevo.rutaComoPatron(e))).toEqual(["/operaciones/[id]/revision", "/acceso/invitacion/[id]", "/configuracion/seguridad", "/plataforma/empresas/[id]", "/"]);
  });

  it("C4 · origen del DSN sin la clave", () => {
    expect(nuevo.origenSentry(DSN)).toBe("https://o0.ingest.sentry.io");
    for (const malo of [undefined, "", "no-es-url", "http://clave@o0.ingest.sentry.io/0"]) expect(nuevo.origenSentry(malo), String(malo)).toBeNull();
  });

  it("C5 · apagado sin DSN y fuera de producción", () => {
    expect(nuevo.opcionesSentry({ dsn: undefined, nodeEnv: "production", origen: "api" })).toBeNull();
    expect(nuevo.opcionesSentry({ dsn: "", nodeEnv: "production", origen: "api" })).toBeNull();
    expect(nuevo.opcionesSentry({ dsn: DSN, nodeEnv: "development", origen: "api" })).toBeNull();
    expect(nuevo.opcionesSentry({ dsn: DSN, nodeEnv: "test", origen: "api" })).toBeNull();
  });

  it("C6 · opciones con ambiente, versión y filtro", () => {
    const o = nuevo.opcionesSentry({ dsn: DSN, nodeEnv: "production", ambiente: "dev", version: "abc1234", origen: "pantalla", rutaActual: () => "/operaciones/abc123" })!;
    expect(o).toMatchObject({ dsn: DSN, environment: "dev", release: "abc1234", sendDefaultPii: false });
    for (const clave of ["tracesSampleRate", "tracesSampler", "replaysSessionSampleRate", "replaysOnErrorSampleRate"]) expect(Object.keys(o), clave).not.toContain(clave);
    expect(o.beforeBreadcrumb({ category: "console", message: "cliente@ejemplo.cl" })).toBeNull();
    const { tags: _tags, ...sinTags } = eventoCompleto();
    expect(o.beforeSend(sinTags).tags).toEqual({ origen: "pantalla", ruta: "/operaciones/[id]" });
    const pelado = nuevo.opcionesSentry({ dsn: DSN, nodeEnv: "production", origen: "api" })!;
    expect(pelado.environment).toBe("production");
    expect(Object.keys(pelado)).not.toContain("release");
  });

  it("C7 · un aviso que falla no se propaga", async () => {
    const lanza = vi.fn(() => {
      throw new Error("sentry caído");
    });
    const rechaza = vi.fn(() => Promise.reject(new Error("sentry caído")));
    for (const reportar of [undefined, lanza, rechaza]) expect(() => nuevo.avisarError(reportar, new Error("x"), { origen: "api", ruta: "plans" })).not.toThrow();
    expect(lanza).toHaveBeenCalledTimes(1);
    expect(rechaza).toHaveBeenCalledTimes(1);
    await unCiclo();
    expect(sueltas).toEqual([]);
  });
});

describe("#64 RF-48 · aviso de la API y de las tareas", () => {
  it("C8 · un 500 de la API se avisa después del log", async () => {
    const reportarError = vi.fn();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const m = await crearMotor({ reportarError });
    reportarError.mockClear();
    m.store.rotas.add("planes");
    const res = await llamar(m, "GET", "plans");
    expect(res.status).toBe(500);
    expect(await res.text()).toBe(CUERPO_500);
    expect(error).toHaveBeenCalledWith(LOG_500, m.store.falla);
    expect(reportarError).toHaveBeenCalledTimes(1);
    expect(reportarError.mock.calls[0]![0]).toBe(m.store.falla);
    expect(reportarError.mock.calls[0]![1]).toStrictEqual({ origen: "api", metodo: "GET", ruta: "plans" });
    expect(ordenDelLog(error)).toBeLessThan(reportarError.mock.invocationCallOrder[0]!);
  });

  it("C9 · la ruta va como patrón, sin el token", async () => {
    const reportarError = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const m = await crearMotor({ reportarError });
    reportarError.mockClear();
    m.store.rotas.add("tokens");
    const res = await llamar(m, "GET", "auth/invitation/tok-prueba");
    expect(res.status).toBe(500);
    expect(reportarError).toHaveBeenCalledTimes(1);
    expect(reportarError.mock.calls[0]![1]).toStrictEqual({ origen: "api", metodo: "GET", ruta: "auth/invitation/:token" });
    expect(JSON.stringify(reportarError.mock.calls[0]![1])).not.toContain("tok-prueba");
  });

  it("C10 · un error esperado no se avisa", async () => {
    const reportarError = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const demo = { email: "demo@prueba.test", password: "demo12345", orgName: "Estudio Prueba", name: "Cliente Prueba" };
    const m = await crearMotor({ reportarError, demo });
    reportarError.mockClear();
    const res = await llamar(m, "POST", "auth/login", { body: { email: demo.email, password: "errada12345" } });
    expect(res.status).toBe(401);
    expect(reportarError).not.toHaveBeenCalled();
    // gemelo de presencia: el mismo motor sí avisa un 500
    m.store.rotas.add("planes");
    expect((await llamar(m, "GET", "plans")).status).toBe(500);
    expect(reportarError).toHaveBeenCalledTimes(1);
  });

  it("C11 · sin variable o con Sentry caído la respuesta no cambia", async () => {
    const lanza = vi.fn(() => {
      throw new Error("sentry caído");
    });
    const rechaza = vi.fn(() => Promise.reject(new Error("sentry caído")));
    for (const reportarError of [lanza, rechaza, undefined]) {
      const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const m = await crearMotor(reportarError ? { reportarError } : {});
      reportarError?.mockClear();
      error.mockClear();
      m.store.rotas.add("planes");
      const res = await llamar(m, "GET", "plans");
      expect(res.status).toBe(500);
      expect(await res.text()).toBe(CUERPO_500);
      expect(error).toHaveBeenCalledWith(LOG_500, m.store.falla);
      if (reportarError) expect(reportarError).toHaveBeenCalledTimes(1);
      error.mockRestore();
    }
    await unCiclo();
    expect(sueltas).toEqual([]);
  });

  it("C12 · una tarea en error se avisa y el resumen no cambia", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const falla = new Error("falla de prueba");
    const nombres = ["purga", "prueba", "cobros", "morosidad", "cuota", "bienvenida", "avisos", "limpieza", "respaldo", "vencimientos", "resumen_mensual", "noche"];
    const cuerpos = Object.fromEntries(nombres.map((n) => [n, async () => undefined])) as Record<string, () => Promise<unknown>>;
    cuerpos.cuota = async () => {
      throw falla;
    };
    const correr = (reportarError: unknown) => new Tareas({ store: new MemoryStore(), cuerpos, reportarError } as never).correr(new Date("2026-11-20T15:10:00Z"));

    const reportarError = vi.fn();
    const r = await correr(reportarError);
    expect(r.tareas.find((t) => t.tarea === "cuota")).toStrictEqual({ tarea: "cuota", frecuencia: "diaria", estado: "error" });
    for (const t of r.tareas.filter((x) => x.tarea !== "cuota")) expect(t.estado, t.tarea).toBe("corrida");
    expect(error).toHaveBeenCalledWith("[capabase] tarea cuota falló: falla de prueba");
    expect(reportarError).toHaveBeenCalledTimes(1);
    expect(reportarError.mock.calls[0]![0]).toBe(falla);
    expect(reportarError.mock.calls[0]![1]).toStrictEqual({ origen: "tarea", ruta: "tarea cuota" });

    const conCaida = await correr(() => {
      throw new Error("sentry caído");
    });
    expect(conCaida).toEqual(r);
  });

  it("C13 · el motor conecta el aviso de las tareas", async () => {
    vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const reportarError = vi.fn();
    const m = await crearMotor({ reportarError });
    reportarError.mockClear();
    m.store.rotas.add("tareas_corridas");
    const res = await llamar(m, "POST", "plataforma/tareas", { bearer: SECRETO });
    expect(res.status).toBe(200);
    const { tareas } = (await res.json()) as { tareas: Array<{ tarea: string; estado: string }> };
    expect(tareas.find((t) => t.tarea === "purga")?.estado).toBe("error");
    expect(reportarError).toHaveBeenCalledWith(expect.anything(), { origen: "tarea", ruta: "tarea purga" });
  });

  it("C14 · la CSP abre solo el origen de Sentry", () => {
    const csp = (h: Array<{ key: string; value: string }>) => h.find((x) => x.key === "Content-Security-Policy")!.value.split("; ");
    const con = nuevo.securityHeaders({ production: true, conexiones: ["https://o0.ingest.sentry.io"] });
    const vacia = nuevo.securityHeaders({ production: true, conexiones: [] });
    const sin = nuevo.securityHeaders({ production: true });
    const connect = csp(con).find((d) => d.startsWith("connect-src "))!;
    expect(connect.split(" ").slice(1).sort()).toEqual(["'self'", "https://o0.ingest.sentry.io"]);
    const demas = (h: Array<{ key: string; value: string }>) => csp(h).filter((d) => !d.startsWith("connect-src "));
    expect(demas(con)).toEqual(demas(sin));
    expect(vacia).toEqual(sin);
  });
});
