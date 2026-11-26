import { afterAll, beforeAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import {
  Capabase,
  LocalGateway,
  LocalStorage,
  PostgresStore,
  POSTGRES_TABLE,
  postgresSslFromEnv,
  postgresStoreFromEnv,
  type SqlClient,
} from "../src/server";
import type { Pack, Session } from "../src/types";

interface Doc {
  id: string;
  name: string;
  n: number;
  tags?: string[];
}

async function waitFor(app: Capabase, s: Session, id: string, statuses: string[], ms = 15000) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (statuses.includes(j.status)) return j;
    if (Date.now() - t0 > ms) throw new Error(`timeout esperando ${statuses} (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

describe("PostgresStore (PGlite)", () => {
  let db: PGlite;
  let store: PostgresStore;

  beforeAll(async () => {
    db = await PGlite.create(); // arrancar Postgres embebido toma unos segundos
    store = new PostgresStore(db);
  }, 60_000);
  afterAll(async () => {
    await db.close();
  });

  it("crea el esquema solo, una vez y de forma idempotente", async () => {
    // la primera operación crea la tabla sin llamar a ensureSchema a mano
    expect(await store.collection<Doc>("docs").get("nada")).toBeUndefined();
    await store.ensureSchema();
    await new PostgresStore(db).ensureSchema(); // otra instancia sobre la misma base: no falla
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from pg_tables where tablename = $1", [POSTGRES_TABLE]);
    expect(rows[0].n).toBe(1);
    const idx = await db.query<{ indexname: string }>("select indexname from pg_indexes where tablename = $1", [POSTGRES_TABLE]);
    expect(idx.rows.map((r) => r.indexname)).toContain(`${POSTGRES_TABLE}_collection_idx`);
  });

  it("CRUD con copias, sin referencias compartidas", async () => {
    const c = store.collection<Doc>("crud");
    const original: Doc = { id: "a", name: "Uno", n: 1, tags: ["x"] };
    const ins = await c.insert(original);
    original.tags!.push("mutado");
    expect(ins).toEqual({ id: "a", name: "Uno", n: 1, tags: ["x"] });
    await c.insert({ id: "b", name: "Dos", n: 2 });

    const got = (await c.get("a"))!;
    got.tags!.push("otro");
    expect((await c.get("a"))!.tags).toEqual(["x"]);

    expect((await c.find()).map((d) => d.id)).toEqual(["a", "b"]); // orden de inserción
    expect((await c.find((d) => d.n > 1)).map((d) => d.id)).toEqual(["b"]);
    expect((await c.findOne((d) => d.name === "Dos"))?.id).toBe("b");
    expect(await c.findOne((d) => d.name === "Tres")).toBeUndefined();

    // mutate puede modificar en sitio o devolver un objeto nuevo
    expect((await c.update("a", (d) => void (d.n = 10))).n).toBe(10);
    expect(await c.update("a", (d) => ({ ...d, name: "Uno bis" }))).toEqual({ id: "a", name: "Uno bis", n: 10, tags: ["x"] });
    expect((await c.get("a"))!.name).toBe("Uno bis");

    // las colecciones no se mezclan
    expect(await store.collection<Doc>("otra").get("a")).toBeUndefined();

    expect(await c.remove("a")).toBe(true);
    expect(await c.remove("a")).toBe(false);
    expect(await c.get("a")).toBeUndefined();
  });

  it("insert duplicado falla y no pisa el original", async () => {
    const c = store.collection<Doc>("dup");
    await c.insert({ id: "x", name: "Primero", n: 1 });
    await expect(c.insert({ id: "x", name: "Segundo", n: 2 })).rejects.toThrow(/Duplicado: x/);
    expect((await c.get("x"))!.name).toBe("Primero");
  });

  it("update de un id inexistente responde 404", async () => {
    const c = store.collection<Doc>("faltante");
    await expect(c.update("no-existe", (d) => d)).rejects.toMatchObject({ status: 404, message: "No encontramos lo que buscas" });
  });

  it("si mutate falla no se guarda nada", async () => {
    const c = store.collection<Doc>("rollback");
    await c.insert({ id: "r", name: "Intacto", n: 1 });
    await expect(
      c.update("r", (d) => {
        d.name = "cambiado";
        throw new Error("falla a mitad");
      }),
    ).rejects.toThrow(/falla a mitad/);
    expect((await c.get("r"))!.name).toBe("Intacto");
  });

  it("update concurrente sobre el mismo id no pierde escrituras", async () => {
    const c = store.collection<Doc>("contador");
    await c.insert({ id: "k", name: "contador", n: 0, tags: [] });
    await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        c.update("k", (d) => {
          d.n += 1;
          d.tags!.push(String(i));
        }),
      ),
    );
    const k = (await c.get("k"))!;
    expect(k.n).toBe(25);
    expect(k.tags).toHaveLength(25);
  });

  it("con un cliente de una sola conexión (sin transaction ni connect) también serializa", async () => {
    const plain: SqlClient = { query: (text, params) => db.query(text, params as unknown[]) };
    const c = new PostgresStore(plain).collection<Doc>("contador-simple");
    await c.insert({ id: "k", name: "contador", n: 0 });
    await Promise.all(Array.from({ length: 10 }, () => c.update("k", (d) => void (d.n += 1))));
    expect((await c.get("k"))!.n).toBe(10);
  });

  it("quita el carácter nulo que jsonb no acepta", async () => {
    const c = store.collection<Doc>("nulos");
    const saved = await c.insert({ id: "z", name: "a\u0000b \\u0000 literal", n: 0 });
    expect(saved.name).toBe("ab \\u0000 literal");
    expect((await c.get("z"))!.name).toBe("ab \\u0000 literal");
  });
});

describe("selección de Postgres por entorno", () => {
  it("SSL: DATABASE_SSL manda; si falta, activo salvo en localhost", () => {
    expect(postgresSslFromEnv({ DATABASE_URL: "postgres://u:p@db.example.supabase.co:5432/postgres" })).toEqual({ rejectUnauthorized: false });
    expect(postgresSslFromEnv({ DATABASE_URL: "postgres://u:p@localhost:5432/x" })).toBe(false);
    expect(postgresSslFromEnv({ DATABASE_URL: "postgres://u:p@127.0.0.1/x" })).toBe(false);
    expect(postgresSslFromEnv({ DATABASE_URL: "postgres://u:p@localhost/x", DATABASE_SSL: "true" })).toEqual({ rejectUnauthorized: false });
    expect(postgresSslFromEnv({ DATABASE_URL: "postgres://u:p@remoto.example.com/x", DATABASE_SSL: "false" })).toBe(false);
    // con la CA del servidor se verifica el certificado (los \n escapados de una variable de entorno se restauran)
    const ca = "-----BEGIN CERTIFICATE-----\\nMIIBfake\\n-----END CERTIFICATE-----";
    expect(postgresSslFromEnv({ DATABASE_URL: "postgres://u:p@db.example.supabase.co/postgres", DATABASE_SSL_CA: ca })).toEqual({
      rejectUnauthorized: true,
      ca: "-----BEGIN CERTIFICATE-----\nMIIBfake\n-----END CERTIFICATE-----",
    });
    // DATABASE_SSL=false manda aunque haya CA
    expect(postgresSslFromEnv({ DATABASE_URL: "postgres://u:p@remoto.example.com/x", DATABASE_SSL: "false", DATABASE_SSL_CA: ca })).toBe(false);
  });

  it("sin DATABASE_URL no hay store Postgres; con ella, un pool que no conecta hasta la primera consulta", async () => {
    expect(postgresStoreFromEnv({})).toBeUndefined();
    expect(postgresStoreFromEnv({ DATABASE_URL: "  " })).toBeUndefined();
    const s = postgresStoreFromEnv({ DATABASE_URL: "postgres://u:p@localhost:5432/x" });
    expect(s).toBeInstanceOf(PostgresStore);
    expect(s!.client).toBeInstanceOf(pg.Pool);
    await (s!.client as pg.Pool).end();
  });
});

const pack: Pack = {
  id: "pgtest",
  name: "Pack Postgres",
  branding: { productName: "Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [
    {
      id: "resumen",
      name: "Resumen ejecutivo",
      description: "Resumen",
      category: "Resúmenes",
      mode: "dynamic",
      review: "optional",
      sections: ["Contexto", "Resultados", "Recomendaciones"],
    },
  ],
};

describe("motor completo sobre Postgres (PGlite, modo local sin IA)", () => {
  let db: PGlite;
  let app: Capabase;
  let s: Session;

  beforeAll(async () => {
    db = await PGlite.create(); // arrancar Postgres embebido toma unos segundos
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "capabase-pg-"));
    app = new Capabase({ pack, dataDir: tmp, store: new PostgresStore(db), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "test-secret" });
    await app.whenReady();
    const r = await app.register({ orgName: "Estudio Postgres", name: "Ana", email: "ana@example.com", password: "secreta123" });
    s = r.session;
  }, 60_000);
  afterAll(async () => {
    await db.close();
  });

  it("cuenta, sesión y datos guardados en la tabla", async () => {
    const { token } = await app.login("ana@example.com", "secreta123");
    expect((await app.session(token))?.user.email).toBe("ana@example.com");
    const { rows } = await db.query<{ collection: string }>(`select distinct collection from ${POSTGRES_TABLE} order by collection`);
    expect(rows.map((r) => r.collection)).toEqual(expect.arrayContaining(["orgs", "users"]));
  });

  it("trabajo con un .txt: procesar y generar con plantilla dinámica", async () => {
    let job = await app.createJob(s, { templateId: "resumen", name: "Informe anual", params: { length: "breve" } });
    const text = [
      "Informe anual de gestión.",
      "Contexto: durante el periodo la organización amplió su operación a tres nuevas regiones del país con buenos resultados.",
      "Los resultados del ejercicio muestran un crecimiento de ventas del 12% respecto del año anterior y una mejora del margen.",
      "Se recomienda mantener la inversión en capacitación y revisar los costos logísticos durante el próximo semestre.",
    ].join("\n");
    ({ job } = await app.addFiles(s, job.id, [{ name: "informe.txt", data: Buffer.from(text) }]));
    expect(job.files).toHaveLength(1);
    await app.process(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion", "error_extraccion"]);
    expect(job.error).toBeUndefined();
    expect(job.status).toBe("generada");
    const md = (await app.renderOutput(s, job.id, job.outputs[0].id, "md")).data as string;
    expect(md).toContain("Este es un borrador generado automáticamente");
    expect(md).toContain("## Resultados");
    expect(md).toContain("crecimiento de ventas del 12%");

    const { rows } = await db.query<{ data: { status: string } }>(`select data from ${POSTGRES_TABLE} where collection = 'jobs' and id = $1`, [job.id]);
    expect(rows[0].data.status).toBe("generada");
    const list = await app.listJobs(s, { search: "informe" });
    expect(list.total).toBe(1);
    expect((await app.stats(s)).generated).toBeGreaterThanOrEqual(1);
  });
});
