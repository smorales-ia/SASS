import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, POSTGRES_TABLE, PostgresStore, type Collection, type SqlClient, type Store } from "../src/server";
import type { Pack } from "../src/types";

interface Doc {
  id: string;
  orgId: string;
  catalogId: string;
  email: string;
  n: number;
}

const DOCS: Doc[] = [
  { id: "d1", orgId: "org_a", catalogId: "cat_1", email: "ana@example.com", n: 1 },
  { id: "d2", orgId: "org_b", catalogId: "cat_1", email: "beto@example.com", n: 1 },
  { id: "d3", orgId: "org_a", catalogId: "cat_2", email: "carla@example.com", n: 2 },
  { id: "d4", orgId: "org_a", catalogId: "cat_1", email: "dani@example.com", n: 3 },
  { id: "d5", orgId: "org_b", catalogId: "cat_2", email: "eva@example.com", n: 5 },
];

const ids = (list: Array<{ id: string }>) => list.map((d) => d.id);

/** Cliente que envuelve PGlite y anota, por consulta, su primer parámetro y cuántas filas devolvió */
function spyClient(db: PGlite) {
  const log: Array<{ first: unknown; rows: number }> = [];
  const client: SqlClient = {
    query: async (text, params) => {
      const r = await db.query(text, params as unknown[] | undefined);
      log.push({ first: params?.[0], rows: r.rows.length });
      return r as { rows: any[] };
    },
  };
  return { client, log };
}

let db: PGlite;
const tmpDirs: string[] = [];

beforeAll(async () => {
  db = await PGlite.create();
}, 60_000);
afterAll(async () => {
  await db.close();
  for (const d of tmpDirs) await fs.rm(d, { recursive: true, force: true });
});

interface Impl {
  name: string;
  fresh: () => Promise<Store>;
}
const impls: Impl[] = [
  {
    name: "FileStore",
    fresh: async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "store-filtro-"));
      tmpDirs.push(dir);
      return new FileStore(dir);
    },
  },
  { name: "MemoryStore", fresh: async () => new MemoryStore() },
  {
    name: "PostgresStore",
    fresh: async () => {
      const s = new PostgresStore(db);
      await s.ensureSchema();
      await db.query(`delete from ${POSTGRES_TABLE}`);
      return s;
    },
  },
];

describe.each(impls)("filtro de igualdad · $name", (impl) => {
  let docs: Collection<Doc>;
  beforeEach(async () => {
    const store = await impl.fresh();
    docs = store.collection<Doc>("docs");
    for (const d of DOCS) await docs.insert({ ...d });
  });

  it(`C1 · find con filtro de un campo (${impl.name})`, async () => {
    expect(ids(await docs.find({ orgId: "org_a" }))).toEqual(["d1", "d3", "d4"]);
  });

  it(`C2 · find con filtro de varios campos (${impl.name})`, async () => {
    expect(ids(await docs.find({ orgId: "org_a", catalogId: "cat_1" }))).toEqual(["d1", "d4"]);
    expect(await docs.find({ orgId: "org_c" })).toEqual([]);
  });

  it(`C3 · filtro y predicado juntos (${impl.name})`, async () => {
    expect(ids(await docs.find({ orgId: "org_a" }, (d) => d.n > 1))).toEqual(["d3", "d4"]);
    expect(await docs.findOne({ orgId: "org_a" }, (d) => d.n === 3)).toEqual(DOCS[3]);
  });

  it(`C4 · findOne por correo (${impl.name})`, async () => {
    expect(await docs.findOne({ email: "carla@example.com" })).toEqual(DOCS[2]);
    expect(await docs.findOne({ email: "nadie@example.com" })).toBeUndefined();
  });

  it(`C5 · llamadas sin filtro siguen igual (${impl.name})`, async () => {
    expect(ids(await docs.find())).toEqual(["d1", "d2", "d3", "d4", "d5"]);
    expect(ids(await docs.find((d) => d.n > 1))).toEqual(["d3", "d4", "d5"]);
    expect(await docs.findOne((d) => d.email === "eva@example.com")).toEqual(DOCS[4]);
  });

  it(`C6 · nombre de campo con comilla no rompe la consulta (${impl.name})`, async () => {
    expect(await docs.find({ "x' or '1'='1": "y" })).toEqual([]);
    expect(ids(await docs.find())).toEqual(["d1", "d2", "d3", "d4", "d5"]);
  });
});

describe("filtro de igualdad · PostgresStore", () => {
  it("C7 · Postgres no carga la colección completa", async () => {
    await db.query(`delete from ${POSTGRES_TABLE}`);
    const { client, log } = spyClient(db);
    const docs = new PostgresStore(client).collection<Doc>("docs");
    for (const d of DOCS) await docs.insert({ ...d });

    log.length = 0;
    expect(ids(await docs.find({ orgId: "org_a" }))).toEqual(["d1", "d3", "d4"]);
    const primera = log.map((q) => q.rows);
    expect(primera.length).toBeGreaterThan(0);
    expect(Math.max(...primera)).toBeLessThanOrEqual(3);

    log.length = 0;
    expect((await docs.findOne({ email: "carla@example.com" }))?.id).toBe("d3");
    const segunda = log.map((q) => q.rows);
    expect(segunda.length).toBeGreaterThan(0);
    expect(Math.max(...segunda)).toBeLessThanOrEqual(1);
  });

  it("C8 · índices de orgId y email idempotentes", async () => {
    const fresh = await PGlite.create();
    try {
      const a = new PostgresStore(fresh);
      await a.ensureSchema();
      await a.ensureSchema();
      await new PostgresStore(fresh).ensureSchema();
      const { rows } = await fresh.query<{ indexname: string; indexdef: string }>("select indexname, indexdef from pg_indexes where tablename = 'capabase_entities'");
      expect(rows.filter((r) => r.indexdef.includes("data ->> 'orgId'"))).toHaveLength(1);
      expect(rows.filter((r) => r.indexdef.includes("data ->> 'email'"))).toHaveLength(1);
      expect(rows.map((r) => r.indexname)).toContain("capabase_entities_collection_idx");
    } finally {
      await fresh.close();
    }
  }, 60_000);

  it("C9 · base con el esquema anterior recibe los índices", async () => {
    const old = await PGlite.create();
    try {
      await old.query(`create table capabase_entities (
        collection text not null,
        id text not null,
        data jsonb not null,
        created_at timestamptz not null default clock_timestamp(),
        updated_at timestamptz not null default now(),
        primary key (collection, id)
      )`);
      await old.query("create index capabase_entities_collection_idx on capabase_entities (collection, created_at)");
      await old.query(`insert into capabase_entities (collection, id, data) values ('docs', 'o1', '{"id":"o1","orgId":"org_a"}'::jsonb), ('docs', 'o2', '{"id":"o2","orgId":"org_b"}'::jsonb)`);
      const before = await old.query<{ indexdef: string }>("select indexdef from pg_indexes where tablename = 'capabase_entities'");
      expect(before.rows.some((r) => r.indexdef.includes("data ->> 'orgId'"))).toBe(false);

      const found = await new PostgresStore(old).collection<{ id: string; orgId: string }>("docs").find({ orgId: "org_a" });
      expect(ids(found)).toEqual(["o1"]);
      const after = await old.query<{ indexdef: string }>("select indexdef from pg_indexes where tablename = 'capabase_entities'");
      expect(after.rows.filter((r) => r.indexdef.includes("data ->> 'orgId'"))).toHaveLength(1);
      expect(after.rows.filter((r) => r.indexdef.includes("data ->> 'email'"))).toHaveLength(1);
      const n = await old.query<{ n: number }>("select count(*)::int as n from capabase_entities");
      expect(n.rows[0].n).toBe(2);
    } finally {
      await old.close();
    }
  }, 60_000);

  it("C10 · el motor busca por correo y por empresa con filtro", async () => {
    await db.query(`delete from ${POSTGRES_TABLE}`);
    const { client, log } = spyClient(db);
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "store-filtro-motor-"));
    tmpDirs.push(tmp);
    const pack: Pack = {
      id: "filtro-prueba",
      name: "Prueba",
      branding: { productName: "Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
      documentTypes: [],
      fields: [],
      templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    };
    const app = new Capabase({ pack, dataDir: tmp, store: new PostgresStore(client), storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s" });
    const regA = await app.register({ orgName: "Empresa A", name: "Ana", email: "ana@example.com", password: "secreta123" });
    await app.register({ orgName: "Empresa B", name: "Beto", email: "beto@example.com", password: "secreta123" });

    log.length = 0;
    const { session } = await app.login("ana@example.com", "secreta123");
    const equipo = await app.team(regA.session);
    await expect(app.register({ orgName: "Otra", name: "Ana 2", email: "ana@example.com", password: "secreta123" })).rejects.toMatchObject({ status: 409, message: "Ya existe una cuenta con ese correo" });

    expect(session.user.email).toBe("ana@example.com");
    expect(equipo.miembros.map((u) => u.email)).toEqual(["ana@example.com"]);
    const deUsers = log.filter((q) => q.first === "users");
    expect(deUsers.length).toBeGreaterThan(0);
    expect(Math.max(...deUsers.map((q) => q.rows))).toBeLessThanOrEqual(1);
  }, 60_000);
});
