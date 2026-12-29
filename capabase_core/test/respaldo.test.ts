/**
 * #64 · RF-49 · respaldo diario (C1 a C8, C11 y C12). Datos inventados (RO-86); la base es un MemoryStore, el
 * almacenamiento un directorio temporal, el correo un doble y nunca hay red. Solo `Date` es simulado; el almacenamiento
 * de la prueba deja en cada archivo la fecha del reloj simulado.
 *
 * Forma que fija esta prueba (la spec la deja a la implementación):
 *   - `tareas/respaldo.ts` exporta `restaurar({ store, storage }, "respaldo-AAAA-MM-DD.json.gz")` (solo el nombre) →
 *     `{ colecciones, registros }`.
 *   - el estado del respaldo se mide por `app.consola.resumen(ahora).respaldo`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { TAREAS } from "../src/tareas/tareas";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const SECRETO = "cron-prueba-0000-0000";
const ASUNTO = "Sin respaldo hace más de 48 horas";
const ARCHIVO = "respaldo-2026-12-11.json.gz";

type Ent = { id: string } & Record<string, any>;
type Mensaje = { para: string; asunto: string; texto: string };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

/** Disco con la fecha del reloj de la prueba; `falla` hace rechazar todo `put` bajo `respaldos/` */
class Almacen extends LocalStorage {
  falla = false;
  constructor(private base: string) {
    super(base);
  }
  override async put(rel: string, data: Uint8Array | Buffer) {
    if (this.falla && rel.startsWith("respaldos/")) throw new Error("almacenamiento caído de prueba");
    await super.put(rel, data);
    const ahora = new Date();
    await fs.utimes(path.join(this.base, rel), ahora, ahora);
  }
}

const dirs: string[] = [];
const enT = (iso: string) => vi.setSystemTime(new Date(iso));
const colecciones = (store: unknown) => (store as { colecciones: () => Promise<string[]> }).colecciones();

/** Motor listo, sin el respaldo que hayan dejado las diarias del arranque */
async function crear(reloj = "2026-12-01T12:00:00.000Z") {
  enT(reloj);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "respaldo-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const storage = new Almacen(path.join(dir, "f"));
  const enviar = vi.fn(async (_m: Mensaje) => undefined);
  const correo = { proveedor: "consola", enviar } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "s", correo, demo: false });
  await app.whenReady();
  await storage.remove("respaldos");
  return { app, h: createHandlers(app), store, storage, enviar, dir };
}
type Mundo = Awaited<ReturnType<typeof crear>>;

async function llamar(m: Mundo, metodo: "GET" | "POST", ruta: string, init: { cookie?: string; bearer?: string; body?: unknown } = {}) {
  const [camino, consulta] = ruta.split("?");
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return m.h[metodo](req, { params: Promise.resolve({ path: camino!.split("/") }) });
}

async function registrar(m: Mundo) {
  const res = await llamar(m, "POST", "auth/register", { body: { orgName: "Estudio Prueba", name: "Ana Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  await m.store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  return { oid: j.org.id as string, uid: j.user.id as string, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0]! };
}

async function crearTrabajo(m: Mundo, oid: string) {
  const creado = "2026-12-01T12:00:00.000Z";
  await m.store.paraEmpresa(oid).collection<Ent>("jobs").insert({ id: "j_prueba", orgId: oid, createdBy: "u_x", name: "Trabajo Prueba", templateId: "t", status: "borrador", params: {}, selections: {}, files: [], fields: {}, issues: [], outputs: [], comparisons: [], steps: [], progress: 0, audit: [], createdAt: creado, updatedAt: creado });
}

async function operadores(m: Mundo) {
  for (const [i, activo] of [true, true, false].entries()) {
    await m.store.collection<Ent>("operadores").insert({ id: `op_${i + 1}`, email: `op${i + 1}@prueba.test`, nombre: `Operador ${i + 1}`, passwordHash: "x", totpSecretoCifrado: "x", totpUltimoPaso: null, codigosRespaldo: [], activo, creado: "2026-12-01T00:00:00.000Z", versionAlta: 1 });
  }
}

const nombre = (dia: string) => `respaldo-${dia}.json.gz`;
/** Deja un respaldo en disco con su fecha de modificación */
async function sembrar(m: Mundo, dia: string, modificado = `${dia}T03:00:00.000Z`) {
  const rel = `respaldos/${nombre(dia)}`;
  await m.storage.put(rel, gzipSync(JSON.stringify({ version: 1, creado: modificado, colecciones: {} })));
  const d = new Date(modificado);
  await fs.utimes(path.join(m.dir, "f", rel), d, d);
}

/** `ahora` corre las tareas con el reloj en ese instante y devuelve la entrada `respaldo` */
async function correr(m: Mundo, iso: string) {
  enT(iso);
  const r = await m.app.tareas.correr(new Date(iso));
  const entrada = r.tareas.find((t) => (t.tarea as string) === "respaldo");
  expect(entrada, "la tarea respaldo está en el resumen").toBeDefined();
  return entrada as { estado: string; detalle?: { archivo: string; bytes: number; borrados: number } };
}

const enRespaldos = async (m: Mundo) => (await m.storage.list("respaldos")).map((e) => e.name).sort();
const leerRespaldo = async (m: Mundo) => JSON.parse(gunzipSync(await m.storage.get(`respaldos/${ARCHIVO}`)).toString("utf8"));
const alertas = (m: Mundo) => m.enviar.mock.calls.map((c) => c[0]).filter((x) => x.asunto === ASUNTO);
const atrasado = async (m: Mundo, iso: string) =>
  ((await m.app.consola.resumen(new Date(iso))) as unknown as { respaldo?: { atrasado: boolean } }).respaldo?.atrasado;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#64 RF-49 · la tarea", () => {
  it("C1 · respaldo es una tarea diaria de RF-28", async () => {
    const lista = TAREAS.map((t) => t.nombre as string);
    expect(TAREAS.filter((t) => (t.nombre as string) === "respaldo")).toEqual([{ nombre: "respaldo", frecuencia: "diaria" }]);
    expect(lista.indexOf("respaldo")).toBeGreaterThan(lista.indexOf("limpieza"));
    // #66 RF-72 suma `vencimientos` después de `respaldo` (su posición la mide tareas-vencimientos.test.ts)
    expect(lista.filter((n) => n !== "respaldo" && n !== "vencimientos" && n !== "resumen_mensual" && n !== "noche")).toEqual(["purga", "prueba", "cobros", "morosidad", "cuota", "bienvenida", "avisos", "limpieza"]);

    const m = await crear();
    enT("2026-12-11T15:00:00.000Z");
    const res = await llamar(m, "POST", "plataforma/tareas", { bearer: SECRETO });
    expect(res.status).toBe(200);
    const { tareas } = (await res.json()) as { tareas: Array<{ tarea: string; estado: string; detalle?: any }> };
    const t = tareas.find((x) => x.tarea === "respaldo")!;
    expect(t.estado).toBe("corrida");
    expect(t.detalle.archivo).toBe(ARCHIVO);
    expect(t.detalle.bytes).toBeGreaterThan(0);
    expect(typeof t.detalle.borrados).toBe("number");
    expect(await m.store.collection("tareas_corridas").get("respaldo:2026-12-11")).toBeDefined();
  });

  it("C2 · el archivo trae todas las colecciones comprimidas", async () => {
    const m = await crear();
    const A = await registrar(m);
    await crearTrabajo(m, A.oid);
    expect((await correr(m, "2026-12-11T15:00:00.000Z")).estado).toBe("corrida");
    expect(await enRespaldos(m)).toEqual([ARCHIVO]);
    const r = await leerRespaldo(m);
    expect(r.version).toBe(1);
    expect(new Date(r.creado).toISOString()).toBe(r.creado);
    const nombres = await colecciones(m.store);
    expect(nombres).toEqual(expect.arrayContaining(["orgs", "users", "jobs", "planes"]));
    expect(Object.keys(r.colecciones).sort()).toEqual([...nombres].sort());
    const guardado = (r.colecciones.users as Ent[]).find((u) => u.email === "admin@prueba.test");
    expect(guardado).toEqual(await m.store.collection<Ent>("users").get(A.uid));
  });

  it("C3 · un día, un archivo", async () => {
    const m = await crear();
    await correr(m, "2026-12-11T15:00:00.000Z");
    expect(await enRespaldos(m)).toEqual([ARCHIVO]);
    await m.store.collection<Ent>("orgs").insert({ id: "org_nueva", name: "Empresa Prueba", packId: "demo", settings: {}, createdAt: "2026-12-11T15:30:00.000Z" });
    await m.store.collection("tareas_corridas").remove("respaldo:2026-12-11");
    expect((await correr(m, "2026-12-11T16:00:00.000Z")).estado).toBe("corrida");
    expect(await enRespaldos(m)).toEqual([ARCHIVO]);
    expect(((await leerRespaldo(m)).colecciones.orgs as Ent[]).map((o) => o.id)).toContain("org_nueva");
  });

  it("C4 · retención de 14 diarios y 8 semanales", async () => {
    const m = await crear();
    const dias: string[] = [];
    for (let t = Date.parse("2026-10-01T12:00:00Z"); t <= Date.parse("2026-12-10T12:00:00Z"); t += 86_400_000) dias.push(new Date(t).toISOString().slice(0, 10));
    expect(dias).toHaveLength(71);
    for (const d of dias) await sembrar(m, d);
    await m.storage.put("respaldos/notas.txt", Buffer.from("nota de prueba"));

    const t = await correr(m, "2026-12-11T15:00:00.000Z");
    const esperados = ["2026-10-25", "2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22"];
    for (let d = 28; d <= 30; d++) esperados.push(`2026-11-${d}`);
    for (let d = 1; d <= 11; d++) esperados.push(`2026-12-${String(d).padStart(2, "0")}`);
    expect(esperados).toHaveLength(19);
    expect(await enRespaldos(m)).toEqual(["notas.txt", ...esperados.map(nombre)].sort());
    expect(t.detalle?.borrados).toBe(53);
  });

  it("C5 · ninguna ruta de empresa entrega un respaldo", async () => {
    const m = await crear();
    await correr(m, "2026-12-11T15:00:00.000Z");
    expect(await m.storage.exists(`respaldos/${ARCHIVO}`)).toBe(true);
    // La sesión se abre después de correr: 10 días sin uso la cerrarían por inactividad (RF-52)
    const A = await registrar(m);
    await crearTrabajo(m, A.oid);

    const a = await llamar(m, "GET", "folder?path=../../../respaldos", { cookie: A.cookie });
    const b = await llamar(m, "POST", "jobs/j_prueba/folder/import", { cookie: A.cookie, body: { paths: [`../../../respaldos/${ARCHIVO}`] } });
    for (const res of [a, b]) {
      expect(res.status).toBe(400);
      expect(await res.text()).toBe('{"error":"Ruta no permitida"}');
    }
    expect((await m.store.paraEmpresa(A.oid).collection<Ent>("jobs").get("j_prueba"))!.files).toEqual([]);
    const rutas = await fs.readFile(fileURLToPath(new URL("../src/api/rutas.ts", import.meta.url)), "utf8");
    expect(rutas).not.toContain("respald");
  });
});

describe("#64 RF-49 · aviso de 48 horas", () => {
  /** Último respaldo el 9 a las 03:00Z, operadores dados de alta y `respaldos/` sin escritura */
  async function sinEscritura(dia = "2026-12-09") {
    const m = await crear();
    await operadores(m);
    await sembrar(m, dia);
    m.storage.falla = true;
    return m;
  }

  it("C6 · 48 horas sin respaldo avisa a los operadores", async () => {
    const m = await sinEscritura();
    expect((await correr(m, "2026-12-11T04:00:00.000Z")).estado).toBe("error");
    const enviados = alertas(m);
    expect(enviados.map((x) => x.para).sort()).toEqual(["op1@prueba.test", "op2@prueba.test"]);
    for (const x of enviados) expect(x.texto).toContain("/plataforma");
  });

  it("C7 · un aviso por día", async () => {
    const m = await sinEscritura();
    await correr(m, "2026-12-11T04:00:00.000Z");
    expect(alertas(m)).toHaveLength(2);
    expect((await correr(m, "2026-12-11T05:00:00.000Z")).estado).toBe("error");
    expect(alertas(m)).toHaveLength(2);
    await correr(m, "2026-12-12T05:00:00.000Z");
    expect(alertas(m)).toHaveLength(4);
    expect(alertas(m).slice(2).map((x) => x.para).sort()).toEqual(["op1@prueba.test", "op2@prueba.test"]);
  });

  it("C8 · sin atraso no hay aviso", async () => {
    const reciente = await sinEscritura("2026-12-10");
    expect((await correr(reciente, "2026-12-11T04:00:00.000Z")).estado).toBe("error");
    expect(alertas(reciente)).toHaveLength(0);

    const sano = await sinEscritura("2026-12-09");
    sano.storage.falla = false;
    expect((await correr(sano, "2026-12-11T04:00:00.000Z")).estado).toBe("corrida");
    expect(alertas(sano)).toHaveLength(0);
  });

  it("C11 · el límite de 48 horas", async () => {
    const m = await crear();
    await sembrar(m, "2026-12-09");
    expect(await atrasado(m, "2026-12-11T03:00:01.000Z")).toBe(true);
    expect(await atrasado(m, "2026-12-11T02:59:59.000Z")).toBe(false);
  });
});

describe("#64 RF-49 · restauración", () => {
  it("C12 · restaurar sobre una base vacía", async () => {
    const A = new MemoryStore();
    await A.collection<Ent>("orgs").insert({ id: "o1", name: "Estudio Prueba" });
    await A.collection<Ent>("users").insert({ id: "u1", orgId: "o1", email: "admin@prueba.test" });
    await A.collection<Ent>("users").insert({ id: "u2", orgId: "o1", email: "editor@prueba.test" });
    await A.collection<Ent>("jobs").insert({ id: "j1", orgId: "o1", name: "Trabajo Prueba" });
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "restaurar-"));
    dirs.push(dir);
    const storage = new LocalStorage(dir);
    const volcado: Record<string, Ent[]> = {};
    for (const c of ["orgs", "users", "jobs"]) volcado[c] = await A.collection<Ent>(c).find();
    await storage.put(`respaldos/${ARCHIVO}`, gzipSync(JSON.stringify({ version: 1, creado: "2026-12-11T15:00:00.000Z", colecciones: volcado })));

    const RUTA = "../src/tareas/respaldo";
    const { restaurar } = (await import(/* @vite-ignore */ RUTA)) as {
      restaurar: (deps: { store: MemoryStore; storage: LocalStorage }, archivo: string) => Promise<{ colecciones: number; registros: number }>;
    };
    const B = new MemoryStore();
    expect(await restaurar({ store: B, storage }, ARCHIVO)).toEqual({ colecciones: 3, registros: 4 });
    const porId = (l: Ent[]) => [...l].sort((a, b) => a.id.localeCompare(b.id));
    for (const c of ["orgs", "users", "jobs"]) expect(porId(await B.collection<Ent>(c).find()), c).toEqual(porId(volcado[c]!));
  });
});
