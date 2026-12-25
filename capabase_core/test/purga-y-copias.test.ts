/**
 * Tarea 66 · bloque 6 · RF-75 (vuelta 3): la purga respeta las líneas de acceso de un trabajo vivo (S4), la copia de un
 * insumo quitado sale con la baja de su trabajo (S5) y un fallo de la purga llega al aviso de errores. Pack de prueba sin
 * términos de rubro, `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA ni red). Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const INICIO = "2027-03-01T09:00:00.000Z";
const EDITORA = "editora.purga@prueba.test";
const DIA = 86_400_000;

const pack = (): Pack =>
  ({
    id: "purga",
    name: "Pack de purga",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [],
    catalogs: [],
    templates: [
      {
        id: "resumen",
        name: "Resumen",
        description: "Resumen de prueba",
        category: "Resúmenes",
        mode: "dynamic",
        review: "optional",
        sections: ["Contexto"],
        deliveryPath: (_d: unknown, ctx: { job: { name: string } }) => `Entregas/${ctx.job.name}`,
      },
    ],
  }) as unknown as Pack;

type Ent = { id: string } & Record<string, any>;

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(INICIO));
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

async function armar() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "purga-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(dir, "f"));
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const reportarError = vi.fn();
  const app = new Capabase({ pack: pack(), dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "s", correo, demo: false, reportarError });
  await app.whenReady();
  const oid = "org_purga";
  const ahora = new Date().toISOString();
  await store.collection<Ent>("orgs").insert({ id: oid, name: "Empresa Purga", createdAt: ahora, settings: {} });
  await store.collection<Ent>("users").insert({ id: "usr_purga", orgId: oid, email: EDITORA, name: "Persona Prueba", role: "admin", correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: ahora });
  const { session } = await app.login(EDITORA, "secreta123");
  const col = (nombre: string) => store.paraEmpresa(oid).collection<Ent>(nombre);
  const carpeta = (rel: string) => `orgs/${oid}/carpeta/${rel}`;
  return { app, store, storage, oid, session, col, carpeta, reportarError };
}

describe("RF-75 · purga y copias (vuelta 3)", () => {
  it("S4 · a los 365 días la purga no borra las líneas de un trabajo que sigue existiendo", async () => {
    const m = await armar();
    const job = await m.app.createJob(m.session, { templateId: "resumen", name: "Operación Purga" });
    const vieja = new Date(Date.now() - 400 * DIA).toISOString();
    await m.col("org_audit").insert({ id: "aud_vivo", orgId: m.oid, at: vieja, by: EDITORA, action: "documento visto", detail: "acta.txt", jobId: job.id, docId: "fil_x" });
    await m.col("org_audit").insert({ id: "aud_muerto", orgId: m.oid, at: vieja, by: EDITORA, action: "documento visto", detail: "acta.txt", jobId: "job_que_no_existe", docId: "fil_y" });
    await m.col("org_audit").insert({ id: "aud_login", orgId: m.oid, at: vieja, by: EDITORA, action: "inicio de sesión" });

    await m.app.purgeExpired();

    const ids = (await m.col("org_audit").find()).map((e) => e.id);
    expect(ids).toContain("aud_vivo");
    expect(ids).not.toContain("aud_muerto");
    expect(ids).not.toContain("aud_login");
  });

  it("S5 · quitar un insumo deja su copia y borrar la operación se la lleva", async () => {
    const m = await armar();
    const job = await m.app.createJob(m.session, { templateId: "resumen", name: "Operación Copia" });
    const { job: conArchivo } = await m.app.addFiles(m.session, job.id, [{ name: "acta.txt", data: Buffer.from("Texto inventado de prueba.") }]);
    const archivo = conArchivo.files[0];
    expect(archivo.folderCopy).toBe("Entregas/Operación Copia/acta.txt");
    const copia = m.carpeta("Entregas/Operación Copia/acta.txt");
    expect(await m.storage.exists(copia)).toBe(true);

    const sin = await m.app.removeFile(m.session, job.id, archivo.id);
    expect(sin.files).toEqual([]);
    expect(sin.copiasSueltas).toEqual(["Entregas/Operación Copia/acta.txt"]);
    expect(await m.storage.exists(copia)).toBe(true);

    await m.app.deleteJob(m.session, job.id);
    expect(await m.storage.exists(copia)).toBe(false);
    expect(await m.storage.exists(m.carpeta("Entregas/Operación Copia"))).toBe(false);
  });

  it("un trabajo que la purga no pudo borrar llega al aviso de errores sin su id en la ruta", async () => {
    const m = await armar();
    const job = await m.app.createJob(m.session, { templateId: "resumen", name: "Operación Falla" });
    await m.app.addFiles(m.session, job.id, [{ name: "acta.txt", data: Buffer.from("Texto inventado de prueba.") }]);
    await m.col("jobs").update(job.id, (j) => void (j.updatedAt = new Date(Date.now() - 40 * DIA).toISOString()));
    await m.store.collection<Ent>("orgs").update(m.oid, (o) => void (o.settings.retentionDays = 30));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(m.storage, "remove").mockRejectedValue(new Error("fallo inventado"));

    await m.app.purgeExpired();

    expect(m.reportarError).toHaveBeenCalledTimes(1);
    const [, contexto] = m.reportarError.mock.calls[0];
    expect(contexto).toEqual({ origen: "tarea", ruta: "tarea purga" });
    expect(JSON.stringify(contexto)).not.toContain(job.id);
    expect(await m.col("jobs").get(job.id)).toBeTruthy();
  });
});
