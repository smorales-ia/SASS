/**
 * RF-10 · catálogo de planes. Datos inventados; sin red ni base real (MemoryStore, carpeta temporal, PGlite).
 * C11, C12 y C13 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import type { Collection, Entity, Store } from "../src/store/store";
import type { Pack } from "../src/types";

const GENERICO = "Algo no salió bien. Inténtalo de nuevo en unos segundos.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

interface PlanT {
  id: string;
  nombre: string;
  descripcion: string;
  precioMensual: string;
  limites: { trabajosMes: number; miembros: number };
  visible: boolean;
  orden: number;
}

const plan = (id: string, orden: number, extra: Partial<PlanT> = {}): PlanT => ({
  id,
  nombre: `Plan ${id}`,
  descripcion: "",
  precioMensual: "",
  limites: { trabajosMes: 1, miembros: 1 },
  visible: true,
  orden,
  ...extra,
});

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function tmp() {
  const d = await fs.mkdtemp(path.join(os.tmpdir(), "planes-"));
  carpetas.push(d);
  return d;
}

async function crear(store: Store, dir?: string) {
  const d = dir ?? (await tmp());
  return new Capabase({ pack, dataDir: d, store, storage: new LocalStorage(path.join(d, "f")), gateway: new LocalGateway(), secret: "s" });
}

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

const planesDe = (store: Store) => store.collection<PlanT>("planes").find();
const SEMILLA = [
  { id: "independiente", nombre: "Independiente", descripcion: "", precioMensual: "", limites: { trabajosMes: 10, miembros: 1 }, visible: true },
  { id: "estudio", nombre: "Estudio", descripcion: "", precioMensual: "", limites: { trabajosMes: 30, miembros: 3 }, visible: true },
  { id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "", limites: { trabajosMes: 100, miembros: 10 }, visible: true },
  { id: "empresa", nombre: "Empresa", descripcion: "", precioMensual: "", limites: { trabajosMes: 400, miembros: 50 }, visible: true },
];

describe("RF-10 · catálogo de planes", () => {
  it("C1 · al arrancar con planes vacía se siembran los cuatro", async () => {
    const store = new MemoryStore();
    const app = await crear(store);
    await app.whenReady();
    const planes = await planesDe(store);
    expect(planes).toHaveLength(4);
    for (const esperado of SEMILLA) {
      const p = planes.find((x) => x.id === esperado.id);
      expect(p, esperado.id).toBeDefined();
      expect(p).toMatchObject(esperado);
      expect(typeof p!.orden).toBe("number");
    }
    const orden = (id: string) => planes.find((x) => x.id === id)!.orden;
    expect(orden("independiente")).toBeLessThan(orden("estudio"));
    expect(orden("estudio")).toBeLessThan(orden("profesional"));
    expect(orden("profesional")).toBeLessThan(orden("empresa"));
  });

  it("C2 · con planes no vacía no se siembra nada", async () => {
    const store = new MemoryStore();
    const partida = plan("a_medida", 9, { nombre: "A medida", limites: { trabajosMes: 5, miembros: 1 }, visible: false });
    await store.collection<PlanT>("planes").insert(partida);
    const app = await crear(store);
    await app.whenReady();
    const planes = await planesDe(store);
    expect(planes).toHaveLength(1);
    expect(planes[0]).toEqual(partida);
  });

  it("C3 · reiniciar no vuelve a sembrar ni pisa lo editado", async () => {
    const dir = await tmp();
    const db = path.join(dir, "db");
    const store1 = new FileStore(db);
    const app1 = await crear(store1, dir);
    await app1.whenReady();
    expect(await planesDe(store1)).toHaveLength(4); // gemelo de presencia: la primera vez sí se sembró
    await store1.collection<PlanT>("planes").update("profesional", (p) => {
      p.nombre = "Profesional Plus";
      p.visible = false;
    });
    await store1.collection<PlanT>("planes").remove("independiente");

    const store2 = new FileStore(db);
    const app2 = await crear(store2, dir);
    await app2.whenReady();
    const planes = await planesDe(store2);
    expect(planes.map((p) => p.id).sort()).toEqual(["empresa", "estudio", "profesional"]);
    const pro = planes.find((p) => p.id === "profesional")!;
    expect(pro.nombre).toBe("Profesional Plus");
    expect(pro.visible).toBe(false);
    expect(planes.some((p) => p.id === "independiente")).toBe(false);
  });

  async function dosArranques(store: Store) {
    const a = await crear(store);
    const b = await crear(store);
    await expect(Promise.all([a.whenReady(), b.whenReady()])).resolves.toBeDefined();
    const planes = await planesDe(store);
    expect(planes).toHaveLength(4);
    expect(planes.map((p) => p.id).sort()).toEqual(["empresa", "estudio", "independiente", "profesional"]);
  }

  it("C4 · dos arranques a la vez siembran una sola vez (MemoryStore)", async () => {
    await dosArranques(new MemoryStore());
  });

  it("C4 · dos arranques a la vez siembran una sola vez (PostgresStore)", async () => {
    const db = await PGlite.create();
    try {
      await dosArranques(new PostgresStore(db));
    } finally {
      await db.close();
    }
  }, 60_000);

  it("C5 · GET plans sin sesión entrega los planes sembrados", async () => {
    const store = new MemoryStore();
    const app = await crear(store);
    await app.whenReady();
    const res = await llamar(createHandlers(app), "GET", "plans");
    expect(res.status).toBe(200);
    const { items } = await res.json();
    expect(items.map((p: PlanT) => p.id)).toEqual(["independiente", "estudio", "profesional", "empresa"]);
    // RF-57: `GET plans` suma `precioIva` y `precioTotal` a la respuesta
    for (const item of items) expect(Object.keys(item).sort()).toEqual(["descripcion", "id", "limites", "nombre", "orden", "precioIva", "precioMensual", "precioTotal", "visible"]);
  });

  it("C6 · solo los visibles, por orden, con el precio como texto", async () => {
    const store = new MemoryStore();
    const col = store.collection<PlanT>("planes");
    await col.insert(plan("a", 10, { nombre: "Plan A" }));
    await col.insert(plan("b", 2, { nombre: "Plan B", precioMensual: "49000" }));
    await col.insert(plan("oculto", 0, { nombre: "Plan Oculto", visible: false }));
    await col.insert(plan("c", 1, { nombre: "Plan C" }));
    const app = await crear(store);
    await app.whenReady();
    const res = await llamar(createHandlers(app), "GET", "plans");
    expect(res.status).toBe(200);
    const { items } = await res.json();
    expect(items.map((p: PlanT) => p.id)).toEqual(["c", "b", "a"]);
    expect(items.some((p: PlanT) => p.id === "oculto")).toBe(false);
    expect(items.find((p: PlanT) => p.id === "b").precioMensual === "49000").toBe(true);
  });

  it("C7 · GET plans con sesión entrega lo mismo", async () => {
    const store = new MemoryStore();
    const app = await crear(store);
    await app.whenReady();
    const h = createHandlers(app);
    const sin = await llamar(h, "GET", "plans");
    expect(sin.status).toBe(200);
    const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana", email: "admin@prueba.test", password: "secreta123" } });
    expect(reg.status).toBe(201);
    const cookie = (reg.headers.get("set-cookie") ?? "").split(";")[0];
    const con = await llamar(h, "GET", "plans", { cookie });
    expect(con.status).toBe(200);
    const cuerpoSin = await sin.json();
    expect(cuerpoSin.items).toHaveLength(4); // gemelo de presencia: la comparación no es de dos listas vacías
    expect(await con.json()).toEqual(cuerpoSin);
  });

  it("C8 · sin planes visibles la lista está vacía", async () => {
    const store = new MemoryStore();
    await store.collection<PlanT>("planes").insert(plan("solo", 1, { nombre: "Solo", visible: false }));
    const app = await crear(store);
    await app.whenReady();
    const res = await llamar(createHandlers(app), "GET", "plans");
    expect(res.status).toBe(200);
    expect((await res.json()).items).toEqual([]);
  });

  it("C9 · si falla la lectura responde el error genérico", async () => {
    const base = new MemoryStore();
    let romper = false;
    // #64 RF-49: `Store` suma `colecciones()`
    const listado: { colecciones: () => Promise<string[]> } = { colecciones: () => (base as unknown as { colecciones: () => Promise<string[]> }).colecciones() };
    const rompible: Store = {
      ...listado,
      collection: <T extends Entity>(name: string): Collection<T> => {
        const c = base.collection<T>(name);
        if (name !== "planes") return c;
        return {
          get: (id) => c.get(id),
          insert: (item) => c.insert(item),
          update: (id, mutate) => c.update(id, mutate),
          remove: (id) => c.remove(id),
          find: (...args: Parameters<Collection<T>["find"]>) => (romper ? Promise.reject(new Error("fallo de prueba")) : c.find(...args)),
          findOne: (...args: Parameters<Collection<T>["findOne"]>) => (romper ? Promise.reject(new Error("fallo de prueba")) : c.findOne(...args)),
        };
      },
      paraEmpresa: (orgId) => base.paraEmpresa(orgId),
    };
    const app = await crear(rompible);
    await app.whenReady();
    expect(await planesDe(base)).toHaveLength(4); // gemelo de presencia: sin el fallo la lectura funciona
    romper = true;
    const res = await llamar(createHandlers(app), "GET", "plans");
    expect(res.status).toBe(500);
    const texto = await res.text();
    expect(JSON.parse(texto)).toEqual({ error: GENERICO });
    expect(texto).not.toContain("fallo de prueba");
  });

  it("C10 · GET plans está en RUTAS sin sesión", () => {
    const entradas = RUTAS.filter((r) => r.patron === "plans");
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({ metodo: "GET", sesion: false });
    expect(entradas[0].operador).not.toBe(true);
  });
});
