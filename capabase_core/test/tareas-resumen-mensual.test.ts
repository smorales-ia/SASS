/**
 * Tarea 66 · bloque 6 · RF-74 · la tarea diaria `resumen_mensual` y su aviso (C11 a C13). `MemoryStore`, correo doble
 * (nunca red), reloj simulado. Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { TAREAS } from "../src/tareas/tareas";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const SECRETO = "cron-prueba-0000-0000";
const EVENTO = "resumen_mensual";
const ASUNTO = "Tu resumen mensual";
const CUERPO =
  "Este es el resumen de febrero de 2027 de Empresa Prueba. Total de casos del mes: 3. Revisa el detalle en https://app.ejemplo.test/reportes?mes=2027-02.";
const DIA_1 = new Date("2027-03-01T15:00:00.000Z");
const DIA_2 = new Date("2027-03-02T15:00:00.000Z");

const packPrueba = (conReportes = true): Pack =>
  ({
    id: "reportes",
    name: "Pack de reportes",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "caso", plural: "casos" } },
    documentTypes: [],
    fields: [],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    ...(conReportes ? { reports: { groupBy: "grupos", path: "/reportes", columns: [] } } : {}),
  }) as unknown as Pack;

type Ent = { id: string } & Record<string, any>;
type Entrada = { tarea: string; frecuencia: string; estado: string };

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  // anterior a las corridas, para no tomar sus candados
  vi.setSystemTime(new Date("2027-02-27T15:00:00.000Z"));
  vi.stubEnv("CAPABASE_APP_URL", "https://app.ejemplo.test");
  vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

async function armar(pack: Pack = packPrueba()) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "resumen-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const enviar = vi.fn(async (_m: { para: string; asunto: string }) => undefined);
  const correo = { proveedor: "consola", enviar } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const req = new Request("http://localhost/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orgName, name: "Admin Prueba", email, password: "secreta123" }) });
    const res = await h.POST(req, { params: Promise.resolve({ path: ["auth", "register"] }) });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { id: j.user.id as string, oid: j.org.id as string };
  };
  const admin = await registrar("Empresa Prueba", "admin@example.com");
  const otra = await registrar("Otra Empresa", "otra@example.com");
  for (const [id, email, role, preferenciasAvisos] of [
    ["usr_admin2", "admin2@example.com", "admin", { [EVENTO]: false }],
    ["usr_editor", "editor@example.com", "editor", undefined],
  ] as const) {
    await store.collection<Ent>("users").insert({ id, orgId: admin.oid, email, name: "Persona Prueba", role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString(), ...(preferenciasAvisos ? { preferenciasAvisos } : {}) });
  }
  let n = 0;
  const caso = async (oid: string, createdAt: string, extra: Record<string, unknown> = {}) => {
    const id = `job_prueba${String(++n).padStart(4, "0")}`;
    await store.paraEmpresa(oid).collection<Ent>("jobs").insert({
      id, orgId: oid, createdBy: "usr_editor", name: `Caso ${n}`, templateId: "t", status: "borrador", params: {}, selections: {}, files: [], fields: {}, issues: [], outputs: [], comparisons: [], steps: [], progress: 0, audit: [], createdAt, updatedAt: createdAt, ...extra,
    });
  };
  await caso(admin.oid, "2027-02-03T12:00:00.000Z");
  await caso(admin.oid, "2027-02-10T12:00:00.000Z");
  await caso(admin.oid, "2027-02-20T12:00:00.000Z", { archivedAt: "2027-02-21T12:00:00.000Z" });
  await caso(admin.oid, "2027-03-01T12:00:00.000Z");
  await caso(otra.oid, "2027-01-10T12:00:00.000Z");

  /** Corre la lista de tareas en `ahora` y devuelve la entrada de `resumen_mensual` */
  const correr = async (ahora: Date) => {
    vi.setSystemTime(ahora);
    const r = (await app.tareas.correr(ahora)) as { tareas: Entrada[] };
    const entrada = r.tareas.find((t) => t.tarea === EVENTO);
    expect(entrada, "la tarea resumen_mensual está en el resumen").toBeDefined();
    return entrada!;
  };
  const avisos = async (oid = admin.oid) => (await store.paraEmpresa(oid).collection<Ent>("avisos").find()).filter((a) => a.evento === EVENTO);
  const correos = () => enviar.mock.calls.map((c) => c[0]).filter((c) => c.asunto === ASUNTO);
  return { app, h, store, admin, otra, correr, avisos, correos };
}

describe("RF-74 · tarea resumen_mensual", () => {
  it("C11 · resumen_mensual es una tarea diaria con candado", async () => {
    expect(TAREAS[TAREAS.length - 1]).toEqual({ nombre: EVENTO, frecuencia: "diaria" });

    const m = await armar();
    vi.setSystemTime(DIA_1);
    const tarea = async () => {
      const req = new Request("http://localhost/api/plataforma/tareas", { method: "POST", headers: { authorization: `Bearer ${SECRETO}` } });
      const res = await m.h.POST(req, { params: Promise.resolve({ path: ["plataforma", "tareas"] }) });
      expect(res.status).toBe(200);
      return ((await res.json()).tareas as Entrada[]).find((t) => t.tarea === EVENTO);
    };
    expect((await tarea())?.estado).toBe("corrida");
    expect(await m.store.collection<Ent>("tareas_corridas").get(`${EVENTO}:2027-03-01`)).toBeTruthy();
    expect((await tarea())?.estado).toBe("saltada");
  });

  it("C12 · el día 1 avisa el mes anterior a los admins", async () => {
    const m = await armar();
    expect((await m.correr(DIA_1)).estado).toBe("corrida");
    const uno = await m.avisos();
    expect(uno).toHaveLength(1);
    expect(uno[0]).toMatchObject({ uid: m.admin.id, canal: "correo", asunto: ASUNTO, cuerpo: CUERPO });
    expect(m.correos()).toHaveLength(1);
    expect(m.correos()[0].para).toBe("admin@example.com");

    // sin el candado, el cuerpo corre otra vez: la clave del período no repite el aviso
    await m.store.collection<Ent>("tareas_corridas").remove(`${EVENTO}:2027-03-01`);
    expect((await m.correr(DIA_1)).estado).toBe("corrida");
    expect(await m.avisos()).toHaveLength(1);
    expect(m.correos()).toHaveLength(1);
  });

  it("C13 · otro día, empresa sin casos y pack sin reports", async () => {
    const m = await armar();
    expect((await m.correr(DIA_2)).estado).toBe("corrida");
    expect(await m.avisos()).toEqual([]);
    expect((await m.correr(DIA_1)).estado).toBe("corrida");
    expect(await m.avisos()).toHaveLength(1); // gemelo de presencia
    expect(await m.avisos(m.otra.oid)).toEqual([]);

    // el arranque del segundo motor no debe tomar el candado del día que se mide
    vi.setSystemTime(new Date("2027-02-27T15:00:00.000Z"));
    const sin = await armar(packPrueba(false));
    expect((await sin.correr(DIA_1)).estado).toBe("corrida");
    expect(await sin.avisos()).toEqual([]);
  });
});
