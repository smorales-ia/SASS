/**
 * #64 · RF-49 · `Store.colecciones()` con el mismo contrato en los tres almacenes (RO-106). PGlite en memoria y un
 * directorio temporal; datos inventados.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { FileStore, MemoryStore, PostgresStore, type Store } from "../src/server";

let db: PGlite;
let dir: string;
beforeAll(async () => {
  db = await PGlite.create();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "colecciones-"));
}, 60_000);
afterAll(async () => {
  await db.close();
  await fs.rm(dir, { recursive: true, force: true });
});

const colecciones = async (s: Store) => [...(await (s as unknown as { colecciones: () => Promise<string[]> }).colecciones())].sort();

describe("#64 RF-49 · colecciones", () => {
  it("C16 · colecciones() igual en los tres almacenes", async () => {
    const almacenes: Array<[string, Store]> = [
      ["MemoryStore", new MemoryStore()],
      ["FileStore", new FileStore(path.join(dir, "db"))],
      ["PostgresStore", new PostgresStore(db)],
    ];
    for (const [nombre, s] of almacenes) {
      expect(await colecciones(s), `${nombre} vacío`).toEqual([]);
      // abrir una colección sin insertar no la cuenta
      await s.collection("jobs").find();
      await s.collection("orgs").insert({ id: "o1" });
      await s.collection("users").insert({ id: "u1" });
      await s.collection("users").insert({ id: "u2" });
      expect(await colecciones(s), nombre).toEqual(["orgs", "users"]);
    }
    // un proceso nuevo sobre los mismos archivos (el comando de restauración) ve lo mismo
    expect(await colecciones(new FileStore(path.join(dir, "db"))), "FileStore reabierto").toEqual(["orgs", "users"]);
    for (const [nombre, s] of almacenes) {
      await s.collection("orgs").remove("o1");
      expect(await colecciones(s), `${nombre} tras borrar`).toEqual(["users"]);
    }
  }, 60_000);
});
