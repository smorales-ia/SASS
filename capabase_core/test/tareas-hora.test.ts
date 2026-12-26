/**
 * RF-28 (tarea 63, bloque 1) · el proceso revisa las tareas cada hora, dos réplicas no repiten y `GET health` no espera
 * las diarias del arranque. Datos inventados (RO-86); la base es un MemoryStore o PGlite, el correo un doble y nunca hay
 * red. Los plazos reales usan `node:timers/promises`, que los temporizadores simulados no tocan.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { setTimeout as esperaReal } from "node:timers/promises";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers } from "../src/server";
import { Operadores } from "../src/plataforma/operadores";
import { Tareas, type NombreTarea } from "../src/tareas/tareas";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const SECRETO = "cron-prueba-0000-0000";
const X = "2026-11-20T15:10:00.000Z";
const H = 3_600_000;
const GENERICO_500 = '{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}';

const NOMBRES: NombreTarea[] = ["purga", "prueba", "cobros", "morosidad", "cuota", "bienvenida", "avisos", "limpieza", "respaldo" as NombreTarea, "vencimientos" as NombreTarea, "resumen_mensual" as NombreTarea, "noche" as NombreTarea];
const DIARIAS = NOMBRES.filter((n) => n !== "avisos" && n !== ("noche" as NombreTarea));
const diarios = (dia: string) => DIARIAS.map((n) => `${n}:${dia}`);

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
type Registro = { id: string; inicio: string };

function llamar(h: Handlers, metodo: "GET" | "POST", ruta: string, bearer?: string): Promise<Response> {
  const req = new Request(`http://localhost/api/${ruta}`, { method: metodo, headers: bearer ? { authorization: `Bearer ${bearer}` } : {} });
  return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

const dirs: string[] = [];
const sueltas: unknown[] = [];
const alRechazar = (razon: unknown) => void sueltas.push(razon);

/** Un motor nuevo sobre un MemoryStore, sin esperar su arranque */
async function crearMotor() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "tareas-hora-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false } as never);
  return { app, store };
}

/** Simula todos los temporizadores antes de crear el motor y lo deja listo en X */
async function motorConReloj() {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  vi.setSystemTime(new Date(X));
  const w = await crearMotor();
  await w.app.whenReady();
  return w;
}

/** Avanza el reloj simulado de a una hora como máximo y deja terminar el trabajo asíncrono que disparó */
async function avanzar(horas: number) {
  for (let i = 0; i < horas; i++) {
    await vi.advanceTimersByTimeAsync(H);
    await esperaReal(30);
  }
}

const registros = (store: MemoryStore) => store.collection<Registro>("tareas_corridas").find();
const ids = async (store: MemoryStore) => (await registros(store)).map((r) => r.id).sort();
const idsAvisos = async (store: MemoryStore) => (await ids(store)).filter((i) => i.startsWith("avisos:"));

/** La respuesta, o "plazo" si no llega en `ms` reales */
const antesDe = <T>(promesa: Promise<T>, ms: number): Promise<T | "plazo"> => Promise.race([promesa, esperaReal(ms, "plazo" as const)]);

beforeEach(() => {
  sueltas.length = 0;
  process.on("unhandledRejection", alRechazar);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
});
afterEach(async () => {
  await esperaReal(10);
  process.off("unhandledRejection", alRechazar);
  // con un oyente propio vitest no informa los rechazos sueltos: se miden aquí, en todos los casos
  const rechazos = sueltas.splice(0);
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
  expect(rechazos, "sin promesas rechazadas sin manejar").toEqual([]);
});

describe("RF-28 · revisión cada hora", () => {
  it("C5 · el proceso revisa las tareas cada hora sin que nadie llame", async () => {
    const { app, store } = await motorConReloj();
    const inicial = await registros(store);
    expect(inicial.map((r) => r.id).sort()).toEqual(diarios("2026-11-20").sort());
    const inicios = Object.fromEntries(inicial.map((r) => [r.id, r.inicio]));
    const reintentar = vi.spyOn(app.avisos, "reintentar").mockResolvedValue({ intentados: 0 });

    await avanzar(1);
    expect(reintentar).toHaveBeenCalledTimes(1);
    expect(await idsAvisos(store)).toEqual(["avisos:2026-11-20T13"]);

    await avanzar(1);
    expect(reintentar).toHaveBeenCalledTimes(2);
    expect(await idsAvisos(store)).toEqual(["avisos:2026-11-20T13", "avisos:2026-11-20T14"]);

    const final = await registros(store);
    expect(final).toHaveLength(DIARIAS.length + 4); // dos horas de `avisos` y de `noche`, las dos horarias
    for (const id of diarios("2026-11-20")) expect(final.find((r) => r.id === id)?.inicio, id).toBe(inicios[id]);
  });

  it("C6 · las diarias del día siguiente corren sin reinicio", async () => {
    const { store } = await motorConReloj();
    await avanzar(12);
    const avisos = [...Array.from({ length: 11 }, (_, i) => `avisos:2026-11-20T${13 + i}`), "avisos:2026-11-21T00"];
    expect(await idsAvisos(store)).toEqual(avisos);
    const noche = avisos.map((id) => id.replace("avisos:", "noche:")); // #67 RF-80, horaria como `avisos`
    expect(await ids(store)).toEqual([...diarios("2026-11-20"), ...diarios("2026-11-21"), ...avisos, ...noche].sort());
  });

  it("C7 · una revisión que falla no corta las siguientes", async () => {
    const { app, store } = await motorConReloj();
    const correr = vi.spyOn(app.tareas, "correr").mockRejectedValueOnce(new Error("falla de revisión 789"));
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await avanzar(1);
    expect(correr).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalled();
    expect(await idsAvisos(store)).toEqual([]);

    await avanzar(1);
    expect(correr).toHaveBeenCalledTimes(2);
    expect(await idsAvisos(store)).toEqual(["avisos:2026-11-20T14"]);
    expect(sueltas).toEqual([]);
  });

  it("C8 · POST plataforma/tareas se conserva y comparte el candado", async () => {
    const { app, store } = await motorConReloj();
    await avanzar(1);
    expect(await idsAvisos(store)).toEqual(["avisos:2026-11-20T13"]);
    const res = await llamar(createHandlers(app), "POST", "plataforma/tareas", SECRETO);
    expect(res.status).toBe(200);
    const { tareas } = (await res.json()) as { tareas: { tarea: string; estado: string }[] };
    expect(tareas.map((t) => t.tarea)).toEqual(NOMBRES);
    expect(tareas.map((t) => t.estado)).toEqual(NOMBRES.map(() => "saltada"));
  });
});

describe("RF-28 · dos réplicas", () => {
  it("C10 · dos réplicas sobre la misma base no repiten una tarea", async () => {
    const db = new PGlite();
    try {
      const cuerpos = Object.fromEntries(NOMBRES.map((n) => [n, vi.fn(async () => ({}))])) as Record<NombreTarea, ReturnType<typeof vi.fn<() => Promise<object>>>>;
      const a = new Tareas({ store: new PostgresStore(db), cuerpos });
      const b = new Tareas({ store: new PostgresStore(db), cuerpos });

      const t0 = new Date(X);
      const [ra, rb] = await Promise.all([a.correr(t0), b.correr(t0)]);
      for (const [i, n] of NOMBRES.entries()) {
        expect(cuerpos[n], n).toHaveBeenCalledTimes(1);
        expect([ra.tareas[i]?.estado, rb.tareas[i]?.estado].sort(), n).toEqual(["corrida", "saltada"]);
      }

      const t1 = new Date(Date.parse(X) + H);
      await Promise.all([a.correr(t1), b.correr(t1)]);
      for (const n of NOMBRES) expect(cuerpos[n], n).toHaveBeenCalledTimes(n === "avisos" || n === "noche" ? 2 : 1);
    } finally {
      await db.close();
    }
  }, 60_000);
});

describe("RF-28 · salud y espera del arranque", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(X));
  });

  it("C11 · health responde aunque las diarias del arranque sigan", async () => {
    vi.spyOn(Capabase.prototype, "purgeExpired").mockReturnValue(new Promise<never>(() => {}));
    const { app } = await crearMotor();
    const res = await antesDe(llamar(createHandlers(app), "GET", "health"), 2000);
    expect(res, "GET health responde antes de 2 000 ms").not.toBe("plazo");
    if (res === "plazo") return;
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, pack: "demo", ai: "local" });
    expect(await antesDe(app.whenReady(), 50)).toBe("plazo");
  });

  it("C12 · sin base, health sigue respondiendo 500", async () => {
    vi.spyOn(Operadores.prototype, "arrancar").mockRejectedValue(new Error("sin base 123"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { app } = await crearMotor();
    const h = createHandlers(app);
    await esperaReal(50); // el arranque falla antes de que llegue la primera petición
    const res = await antesDe(llamar(h, "GET", "health"), 2000);
    expect(res, "GET health responde antes de 2 000 ms").not.toBe("plazo");
    if (res === "plazo") return;
    expect(res.status).toBe(500);
    const cuerpo = await res.text();
    expect(cuerpo).toBe(GENERICO_500);
    expect(cuerpo).not.toContain('"ok"');
    expect(cuerpo).not.toContain("sin base 123");
    expect(sueltas, "el arranque que falla no deja una promesa rechazada sin manejar").toEqual([]);
  });

  it("C13 · las demás rutas siguen esperando las diarias del arranque", async () => {
    let soltar!: () => void;
    const espera = new Promise<void>((resolve) => (soltar = resolve));
    vi.spyOn(Capabase.prototype, "purgeExpired").mockReturnValue(espera as unknown as ReturnType<Capabase["purgeExpired"]>);
    const { app } = await crearMotor();
    const h = createHandlers(app);
    try {
      const salud = llamar(h, "GET", "health");
      const info = llamar(h, "GET", "pack");
      const res = await antesDe(salud, 2000);
      expect(res, "GET health responde antes de 2 000 ms").not.toBe("plazo");
      if (res === "plazo") return;
      expect(res.status).toBe(200);
      expect(await antesDe(info, 50), "GET pack sigue esperando").toBe("plazo");

      soltar();
      const pack200 = await antesDe(info, 2000);
      expect(pack200).not.toBe("plazo");
      if (pack200 === "plazo") return;
      expect(pack200.status).toBe(200);
      expect(await antesDe(app.whenReady().then(() => "listo"), 2000)).toBe("listo");
    } finally {
      soltar();
    }
  });
});
