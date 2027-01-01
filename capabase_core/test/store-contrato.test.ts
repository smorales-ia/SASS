/**
 * #135 · RO-106 · Los tres almacenes responden igual a un registro repetido. Los mismos casos corren en MemoryStore,
 * FileStore (directorio temporal) y PostgresStore (PGlite en memoria); datos inventados.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { FileStore, MemoryStore, PostgresStore, type Store } from "../src/server";

interface Doc {
  id: string;
  name: string;
  n: number;
}

let db: PGlite;
let dir: string;
beforeAll(async () => {
  db = await PGlite.create(); // arrancar Postgres embebido toma unos segundos
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "contrato-"));
}, 60_000);
afterAll(async () => {
  await db.close();
  await fs.rm(dir, { recursive: true, force: true });
});

const almacenes: Array<[string, () => Store]> = [
  ["MemoryStore", () => new MemoryStore()],
  ["FileStore", () => new FileStore(path.join(dir, "db"))],
  ["PostgresStore", () => new PostgresStore(db)],
];

const primero = (): Doc => ({ id: "x1", name: "Primero", n: 1 });

/** El error con que rechaza la promesa, o `null` si resolvió */
const rechazo = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e as Error,
  );

describe.each(almacenes)("#135 · contrato de %s", (_nombre, crear) => {
  let store: Store;
  beforeAll(() => {
    store = crear();
  });

  it("C1 · insert de un id nuevo lo guarda", async () => {
    const col = store.collection<Doc>("contrato_insert");
    expect(await col.find()).toEqual([]);

    expect(await col.insert(primero())).toEqual(primero());
    expect(await col.get("x1")).toEqual(primero());
  }, 60_000);

  it("C2 · insert con id repetido rechaza con Duplicado y no pisa el original", async () => {
    const col = store.collection<Doc>("contrato_dup");
    await col.insert(primero());

    const error = await rechazo(col.insert({ id: "x1", name: "Segundo", n: 2 }));
    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toBe("Duplicado: x1");
    // el Error simple de FileStore y PostgresStore, sin código HTTP
    expect(error).not.toHaveProperty("status");
    expect(await col.get("x1")).toEqual(primero());
    expect(await col.find()).toEqual([primero()]);
  }, 60_000);

  it("C3 · findOne no ve los datos del insert repetido", async () => {
    const col = store.collection<Doc>("contrato_findone");
    await col.insert(primero());
    // el rechazo lo afirma C2; aquí solo importa lo que queda guardado
    await rechazo(col.insert({ id: "x1", name: "Segundo", n: 2 }));

    expect(await col.findOne({ name: "Primero" })).toEqual(primero());
    expect(await col.findOne({ name: "Segundo" })).toBeUndefined();
  }, 60_000);

  it("C4 · update cambia el registro y el id sigue ocupado", async () => {
    const col = store.collection<Doc>("contrato_update");
    await col.insert(primero());
    const cambiado: Doc = { id: "x1", name: "Primero", n: 5 };

    expect(await col.update("x1", (d) => void (d.n = 5))).toEqual(cambiado);
    expect(await col.get("x1")).toEqual(cambiado);

    const error = await rechazo(col.insert({ id: "x1", name: "Otro", n: 9 }));
    expect(error?.message).toBe("Duplicado: x1");
    expect(await col.get("x1")).toEqual(cambiado);
  }, 60_000);

  it("C5 · update de un id inexistente responde 404", async () => {
    const col = store.collection<Doc>("contrato_faltante");
    expect(await col.find()).toEqual([]);

    await expect(col.update("no-existe", (d) => d)).rejects.toMatchObject({
      status: 404,
      message: "No encontramos lo que buscas",
    });
    expect(await col.find()).toEqual([]);
  }, 60_000);

  it("C6 · el mismo id en otra colección no choca", async () => {
    await store.collection<Doc>("contrato_a").insert(primero());
    const otro: Doc = { id: "x1", name: "Otra colección", n: 2 };

    expect(await store.collection<Doc>("contrato_b").insert(otro)).toEqual(otro);
    expect(await store.collection<Doc>("contrato_b").get("x1")).toEqual(otro);
    expect(await store.collection<Doc>("contrato_a").get("x1")).toEqual(primero());
  }, 60_000);
});
