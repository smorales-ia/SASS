import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, POSTGRES_TABLE, PostgresStore, type Store } from "../src/server";
import type { Pack, Session } from "../src/types";

interface Doc {
  id: string;
  orgId?: string;
  name: string;
}

const jobA1: Doc = { id: "job_a1", orgId: "org_a", name: "Trabajo A" };
const jobB1: Doc = { id: "job_b1", orgId: "org_b", name: "Trabajo B" };

/** Resultado observable de una llamada: valor o error (status y mensaje), para compararlos entre sí */
async function outcome<R>(fn: () => Promise<R>): Promise<{ value?: R; status?: number; message?: string }> {
  try {
    return { value: await fn() };
  } catch (e) {
    const err = e as { status?: number; message?: string };
    return { status: err.status, message: err.message };
  }
}

interface Impl {
  name: string;
  /** Devuelve un store vacío */
  fresh: () => Promise<Store>;
}

let db: PGlite;
let pgStore: PostgresStore;
const tmpDirs: string[] = [];

const impls: Impl[] = [
  { name: "MemoryStore", fresh: async () => new MemoryStore() },
  {
    name: "FileStore",
    fresh: async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "para-empresa-"));
      tmpDirs.push(dir);
      return new FileStore(dir);
    },
  },
  {
    name: "PostgresStore",
    fresh: async () => {
      await pgStore.ensureSchema();
      await db.query(`delete from ${POSTGRES_TABLE}`);
      return pgStore;
    },
  },
];

beforeAll(async () => {
  db = await PGlite.create();
  pgStore = new PostgresStore(db);
}, 60_000);
afterAll(async () => {
  await db.close();
  for (const d of tmpDirs) await fs.rm(d, { recursive: true, force: true });
});

describe.each(impls)("paraEmpresa · $name", (impl) => {
  let store: Store;
  beforeEach(async () => {
    store = await impl.fresh();
  });
  const raw = () => store.collection<Doc>("jobs");
  const seedAB = async () => {
    await raw().insert({ ...jobA1 });
    await raw().insert({ ...jobB1 });
  };

  it(`C1 · insert pone el orgId de la empresa (${impl.name})`, async () => {
    await store.paraEmpresa("org_b").collection<Doc>("jobs").insert({ id: "job_b2", name: "Nuevo" });
    const got = await raw().get("job_b2");
    expect(got).toMatchObject({ id: "job_b2", orgId: "org_b", name: "Nuevo" });
  });

  it(`C2 · insert rechaza un ítem con orgId de otra empresa (${impl.name})`, async () => {
    await expect(store.paraEmpresa("org_b").collection<Doc>("jobs").insert({ id: "job_x", orgId: "org_a", name: "Ajeno" })).rejects.toThrow();
    expect(await raw().get("job_x")).toBeUndefined();
    // gemelo de presencia: con el orgId propio sí se guarda
    await store.paraEmpresa("org_b").collection<Doc>("jobs").insert({ id: "job_y", orgId: "org_b", name: "Propio" });
    expect((await raw().get("job_y"))?.orgId).toBe("org_b");
  });

  it(`C3 · find y findOne solo entregan la empresa (${impl.name})`, async () => {
    await seedAB();
    const col = store.paraEmpresa("org_b").collection<Doc>("jobs");
    const sin = await col.find();
    const con = await col.find(() => true);
    expect(sin.map((j) => j.id)).toEqual(["job_b1"]);
    expect(con.map((j) => j.id)).toEqual(["job_b1"]);
    expect(await col.findOne((j) => j.name === "Trabajo A")).toBeUndefined();
    // gemelo de presencia: lo propio sí se encuentra
    expect((await col.findOne((j) => j.name === "Trabajo B"))?.id).toBe("job_b1");
  });

  it(`C4 · get de otra empresa igual que inexistente (${impl.name})`, async () => {
    await seedAB();
    const col = store.paraEmpresa("org_b").collection<Doc>("jobs");
    const ajeno = await outcome(() => col.get("job_a1"));
    const nada = await outcome(() => col.get("job_no_existe"));
    expect(ajeno).toEqual(nada);
    expect(ajeno.value).toBeUndefined();
    // gemelo de presencia: lo propio sí se entrega
    expect((await col.get("job_b1"))?.id).toBe("job_b1");
  });

  it(`C5 · update de otra empresa responde 404 y no modifica (${impl.name})`, async () => {
    await seedAB();
    const col = store.paraEmpresa("org_b").collection<Doc>("jobs");
    const ajeno = await outcome(() => col.update("job_a1", (j) => void (j.name = "Cambiado")));
    const nada = await outcome(() => col.update("job_no_existe", (j) => void (j.name = "Cambiado")));
    expect(ajeno.status).toBe(404);
    expect(ajeno).toEqual(nada);
    expect((await raw().get("job_a1"))?.name).toBe("Trabajo A");
    // gemelo de presencia: lo propio sí cambia
    await col.update("job_b1", (j) => void (j.name = "Cambiado"));
    expect((await raw().get("job_b1"))?.name).toBe("Cambiado");
  });

  it(`C6 · remove de otra empresa no borra (${impl.name})`, async () => {
    await seedAB();
    const col = store.paraEmpresa("org_b").collection<Doc>("jobs");
    const ajeno = await outcome(() => col.remove("job_a1"));
    const nada = await outcome(() => col.remove("job_no_existe"));
    expect(ajeno).toEqual(nada);
    expect(await raw().get("job_a1")).toMatchObject({ id: "job_a1", orgId: "org_a" });
    // gemelo de presencia: lo propio sí se borra
    await col.remove("job_b1");
    expect(await raw().get("job_b1")).toBeUndefined();
  });
});

// ───────────── C7 · el motor ─────────────
const pack: Pack = {
  id: "aislamiento-prueba",
  name: "Prueba",
  branding: { productName: "Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  catalogs: [
    {
      id: "proyectos",
      name: "Proyectos",
      singular: "Proyecto",
      titleField: "nombre",
      fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }],
    },
  ],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

describe("paraEmpresa · motor", () => {
  it("C7 · el motor responde 404 sin tocar datos de otra empresa", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "para-empresa-motor-"));
    tmpDirs.push(tmp);
    const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s" });
    const sA: Session = (await app.register({ orgName: "Empresa Prueba A", name: "Ana", email: "admin-a@ejemplo.cl", password: "secreta123" })).session;
    const sB: Session = (await app.register({ orgName: "Empresa Prueba B", name: "Beto", email: "admin-b@ejemplo.cl", password: "secreta123" })).session;
    const jobA = await app.createJob(sA, { templateId: "t", name: "Trabajo A" });
    const itemA = await app.createCatalogItem(sA, "proyectos", { nombre: "Proyecto A" });

    const g = await outcome(() => app.getJob(sB, jobA.id));
    const d = await outcome(() => app.deleteJob(sB, jobA.id));
    const c = await outcome(() => app.deleteCatalogItem(sB, "proyectos", itemA.id));
    expect(g).toEqual({ status: 404, message: "No encontramos este documento" });
    expect(d).toEqual({ status: 404, message: "No encontramos este documento" });
    expect(c).toEqual({ status: 404, message: "El ítem no existe" });

    expect((await app.getJob(sA, jobA.id)).id).toBe(jobA.id);
    expect((await app.listCatalog(sA, "proyectos")).map((i) => i.id)).toContain(itemA.id);

    const jobsB = await app.listJobs(sB);
    expect(jobsB.items.map((j) => j.id)).not.toContain(jobA.id);
    const auditB = await app.audit(sB);
    expect(JSON.stringify(auditB.items)).not.toContain("admin-a@ejemplo.cl");
    expect(JSON.stringify(auditB.items)).not.toContain(jobA.id);
    // gemelo de presencia: la bitácora de B sí trae sus propios eventos y la de A los de A
    expect(auditB.items.some((e) => e.by === "admin-b@ejemplo.cl")).toBe(true);
    expect((await app.audit(sA)).items.some((e) => e.by === "admin-a@ejemplo.cl")).toBe(true);
  });
});
