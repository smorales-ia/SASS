/**
 * Tarea 67 · bloque 1 · RF-79 · cola persistente (C1 a C7), en los tres almacenes (RO-106): `MemoryStore`, `FileStore`
 * en un directorio temporal y `PostgresStore` sobre PGlite en memoria. Datos inventados (RO-86), sin red.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { FileStore, MemoryStore, POSTGRES_TABLE, PostgresStore } from "../src/server";
import type { Store } from "../src/store/store";
import { CAPACIDAD_POR_SERVIDOR, Cola, MAX_REINTENTOS, PLAZO_TOMA_MS } from "../src/cola/cola";

// ───────────── forma que la spec agrega (RF-79 §3) ─────────────
type Tipo = "leer" | "generar" | "leer_cierre" | "generar_cierre";
type Trabajo = {
  id: string;
  tipo: Tipo;
  orgId: string;
  jobId: string;
  por: string;
  estado: "pendiente" | "en_curso";
  intentos: number;
  servidor?: string;
  vence?: string;
  creado: string;
  agotado?: boolean;
};
type ColaDePrueba = {
  encolar(t: { tipo: Tipo; orgId: string; jobId: string; por: string }, ahora: Date): Promise<unknown>;
  tomar(ahora: Date): Promise<Trabajo | undefined>;
  renovar(id: string, ahora: Date): Promise<unknown>;
  terminar(id: string): Promise<unknown>;
  soltar(id: string, ahora: Date): Promise<"reintentar" | "agotado">;
  quitarDeTrabajo(orgId: string, jobId: string): Promise<number>;
  quitarDeEmpresa(orgId: string): Promise<number>;
};
const cola = (store: Store, servidor: string) => new Cola({ store, servidor }) as unknown as ColaDePrueba;

const T0 = Date.parse("2026-12-26T15:00:00.000Z");
const t = (ms = 0) => new Date(T0 + ms);
const por = (orgId: string) => `admin@${orgId.replace("org_", "")}.prueba.test`;
const encolar = (c: ColaDePrueba, orgId: string, jobId: string, ms = 0, tipo: Tipo = "leer") => c.encolar({ tipo, orgId, jobId, por: por(orgId) }, t(ms));
const todos = async (store: Store) => (await store.collection<Trabajo>("cola_trabajos").find()).sort((a, b) => a.id.localeCompare(b.id));
const idsDe = async (store: Store) => (await todos(store)).map((x) => x.id);

let db: PGlite;
const dirs: string[] = [];

beforeAll(async () => {
  db = await PGlite.create();
  await new PostgresStore(db).ensureSchema();
}, 60_000);
afterAll(async () => {
  await db.close();
});
afterEach(async () => {
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

/** Los tres almacenes vacíos; `otro` es la misma base vista por un segundo servidor */
async function tresAlmacenes(): Promise<Array<{ nombre: string; store: Store; otro: Store }>> {
  await db.query(`delete from ${POSTGRES_TABLE}`);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cola-"));
  dirs.push(dir);
  const memoria = new MemoryStore();
  const archivo = new FileStore(dir);
  return [
    { nombre: "MemoryStore", store: memoria, otro: memoria },
    { nombre: "FileStore", store: archivo, otro: archivo },
    { nombre: "PostgresStore", store: new PostgresStore(db), otro: new PostgresStore(db) },
  ];
}

describe("RF-79 · cola en los tres almacenes", () => {
  it("C1 · encolar es idempotente en los tres almacenes", async () => {
    for (const { nombre, store } of await tresAlmacenes()) {
      const c = cola(store, "s1");
      const pedido = { tipo: "leer" as const, orgId: "org_a", jobId: "job_1", por: "admin@a.prueba.test" };
      await c.encolar(pedido, t());
      await c.encolar(pedido, t());
      const filas = await todos(store);
      expect(filas, nombre).toHaveLength(1);
      expect(filas[0], nombre).toMatchObject({ id: "leer:job_1", ...pedido, estado: "pendiente", intentos: 0, creado: "2026-12-26T15:00:00.000Z" });
    }
  });

  it("C2 · dos servidores no toman el mismo trabajo", async () => {
    expect(CAPACIDAD_POR_SERVIDOR).toBe(2);
    for (const { nombre, store, otro } of await tresAlmacenes()) {
      const s1 = cola(store, "s1");
      const s2 = cola(otro, "s2");
      for (let i = 1; i <= 5; i++) await encolar(s1, `org_${i}`, `job_${i}`, i);
      const respuestas = await Promise.all([
        ...Array.from({ length: 5 }, () => s1.tomar(t(10)).then((x) => ({ servidor: "s1", x }))),
        ...Array.from({ length: 5 }, () => s2.tomar(t(10)).then((x) => ({ servidor: "s2", x }))),
      ]);
      const tomados = respuestas.filter((r) => r.x !== undefined);
      expect(tomados, nombre).toHaveLength(5);
      expect(respuestas.filter((r) => r.x === undefined), nombre).toHaveLength(5);
      expect(new Set(tomados.map((r) => r.x!.id)).size, nombre).toBe(5);
      const filas = await todos(store);
      expect(filas, nombre).toHaveLength(5);
      for (const r of tomados) {
        expect(filas.find((f) => f.id === r.x!.id), `${nombre} ${r.x!.id}`).toMatchObject({ estado: "en_curso", servidor: r.servidor, intentos: 1 });
      }
    }
  }, 30_000);

  it("C3 · una empresa tiene un solo trabajo en curso", async () => {
    for (const { nombre, store } of await tresAlmacenes()) {
      const c = cola(store, "s1");
      await encolar(c, "org_a", "job_a1", 0);
      await encolar(c, "org_a", "job_a2", 1);
      await encolar(c, "org_a", "job_a3", 2);
      await encolar(c, "org_b", "job_b1", 3);
      expect((await c.tomar(t(10)))?.id, nombre).toBe("leer:job_a1");
      expect((await c.tomar(t(10)))?.id, nombre).toBe("leer:job_b1");
      expect(await c.tomar(t(10)), nombre).toBeUndefined();
      await c.terminar("leer:job_a1");
      expect((await c.tomar(t(10)))?.id, nombre).toBe("leer:job_a2");
      expect(await idsDe(store), nombre).toEqual(["leer:job_a2", "leer:job_a3", "leer:job_b1"]);
    }
  });

  it("C4 · un intento más 3 reintentos", async () => {
    expect(MAX_REINTENTOS).toBe(3);
    for (const { nombre, store } of await tresAlmacenes()) {
      const c = cola(store, "s1");
      await encolar(c, "org_a", "job_1");
      for (const vuelta of [1, 2, 3, 4]) {
        expect((await c.tomar(t()))?.intentos, `${nombre} toma ${vuelta}`).toBe(vuelta);
        const r = await c.soltar("leer:job_1", t());
        if (vuelta < 4) {
          expect(r, `${nombre} soltar ${vuelta}`).toBe("reintentar");
          const [fila] = await todos(store);
          expect(fila, `${nombre} fila ${vuelta}`).toMatchObject({ id: "leer:job_1", estado: "pendiente", intentos: vuelta });
          expect(fila.servidor, nombre).toBeFalsy();
          expect(fila.vence, nombre).toBeFalsy();
        } else {
          expect(r, `${nombre} soltar ${vuelta}`).toBe("agotado");
          expect(await todos(store), nombre).toEqual([]);
        }
      }
      expect(await c.tomar(t()), nombre).toBeUndefined();
    }
  });

  it("C5 · un trabajo vencido se retoma y uno renovado no", async () => {
    // S4 de la spec: 15 minutos (las pruebas del motor usan este mismo número)
    expect(PLAZO_TOMA_MS).toBe(15 * 60_000);
    for (const { nombre, store, otro } of await tresAlmacenes()) {
      const s1 = cola(store, "s1");
      const s2 = cola(otro, "s2");
      await encolar(s1, "org_a", "job_1");
      expect((await s1.tomar(t()))?.id, nombre).toBe("leer:job_1");
      expect(await s2.tomar(t(PLAZO_TOMA_MS - 1)), nombre).toBeUndefined();
      const retomado = await s2.tomar(t(PLAZO_TOMA_MS + 1));
      expect(retomado, nombre).toMatchObject({ id: "leer:job_1", servidor: "s2", intentos: 2 });
      expect(retomado!.agotado, nombre).toBeFalsy();
    }
    for (const { nombre, store, otro } of await tresAlmacenes()) {
      const s1 = cola(store, "s1");
      const s2 = cola(otro, "s2");
      await encolar(s1, "org_a", "job_1");
      expect((await s1.tomar(t()))?.id, nombre).toBe("leer:job_1");
      await s1.renovar("leer:job_1", t(60_000));
      expect(await s2.tomar(t(PLAZO_TOMA_MS + 1)), nombre).toBeUndefined();
      expect((await todos(store))[0], nombre).toMatchObject({ estado: "en_curso", servidor: "s1", intentos: 1 });
    }
  });

  it("C6 · vencido sin reintentos queda agotado", async () => {
    for (const { nombre, store, otro } of await tresAlmacenes()) {
      const s1 = cola(store, "s1");
      const s2 = cola(otro, "s2");
      await encolar(s1, "org_a", "job_1", -PLAZO_TOMA_MS);
      for (let i = 0; i < 3; i++) {
        await s1.tomar(t(-PLAZO_TOMA_MS));
        await s1.soltar("leer:job_1", t(-PLAZO_TOMA_MS));
      }
      // la cuarta toma queda con `vence` = T0 y nadie la suelta
      expect((await s1.tomar(t(-PLAZO_TOMA_MS)))?.intentos, nombre).toBe(4);
      expect(await s2.tomar(t(1)), nombre).toMatchObject({ id: "leer:job_1", agotado: true, servidor: "s2", intentos: 5 });
    }
  });

  it("C7 · quitar los trabajos de un documento y de una empresa", async () => {
    for (const { nombre, store } of await tresAlmacenes()) {
      const c = cola(store, "s1");
      await encolar(c, "org_a", "job_a1", 0);
      await encolar(c, "org_a", "job_a2", 1, "generar");
      await encolar(c, "org_b", "job_b1", 2);
      expect(await c.quitarDeTrabajo("org_a", "job_a1"), nombre).toBe(1);
      expect(await idsDe(store), nombre).toEqual(["generar:job_a2", "leer:job_b1"]);
      expect(await c.quitarDeEmpresa("org_a"), nombre).toBe(1);
      expect(await idsDe(store), nombre).toEqual(["leer:job_b1"]);
    }
    // la colección se abre en un solo archivo del núcleo
    const src = path.resolve(__dirname, "../src");
    const conLiteral: string[] = [];
    for (const rel of (await fs.readdir(src, { recursive: true })) as string[]) {
      if (rel.endsWith(".ts") && /["'`]cola_trabajos["'`]/.test(await fs.readFile(path.join(src, rel), "utf8"))) conLiteral.push(rel.split(path.sep).join("/"));
    }
    expect(conLiteral).toEqual(["cola/cola.ts"]);
  });
});
