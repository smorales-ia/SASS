/**
 * RF-36 · C5 y C7: `GET plans` entrega los días de prueba y `GET pack` la marca de acceso.
 * MemoryStore, carpeta temporal, sin red. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Pack } from "../src/types";

const base: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllEnvs();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function crear(pack: Pack, store = new MemoryStore()) {
  const d = await fs.mkdtemp(path.join(os.tmpdir(), "dias-prueba-"));
  carpetas.push(d);
  const app = new Capabase({ pack, dataDir: d, store, storage: new LocalStorage(path.join(d, "f")), gateway: new LocalGateway(), secret: "s" });
  await app.whenReady();
  return { app, store };
}

type Handlers = ReturnType<typeof createHandlers>;
async function get(h: Handlers, ruta: string) {
  const req = new Request(`http://localhost/api/${ruta}`, { method: "GET" });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>).GET(req, {
    params: Promise.resolve({ path: ruta.split("/") }),
  });
}

describe("RF-36 · días de prueba y marca de acceso", () => {
  it("C5 · GET plans entrega los días de prueba", async () => {
    vi.stubEnv("CAPABASE_DIAS_PRUEBA", "7");
    const { app } = await crear(base);
    const res = await get(createHandlers(app), "plans");
    expect(res.status).toBe(200);
    const cuerpo = await res.json();
    expect(cuerpo.diasPrueba).toBe(7);
    expect(cuerpo.items.map((p: { id: string }) => p.id)).toEqual(["independiente", "estudio", "profesional", "empresa"]);

    for (const valor of ["", "abc"]) {
      vi.stubEnv("CAPABASE_DIAS_PRUEBA", valor);
      const r = await get(createHandlers(app), "plans");
      expect(r.status, valor).toBe(200);
      expect((await r.json()).diasPrueba, valor).toBe(14);
    }

    vi.stubEnv("CAPABASE_DIAS_PRUEBA", "7");
    const store = new MemoryStore();
    await store.collection<{ id: string }>("planes").insert({
      id: "solo",
      nombre: "Solo",
      descripcion: "",
      precioMensual: "",
      limites: { trabajosMes: 1, miembros: 1 },
      visible: false,
      orden: 1,
    } as never);
    const { app: oculto } = await crear(base, store);
    const r = await get(createHandlers(oculto), "plans");
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ items: [], diasPrueba: 7 });
  });

  it("C7 · la marca lleva líneas de acceso y correo de soporte", async () => {
    const con: Pack = {
      ...base,
      branding: { ...base.branding, lineasAcceso: ["Línea uno"], correoSoporte: "soporte@prueba.test" },
    };
    const { app } = await crear(con);
    const res = await get(createHandlers(app), "pack");
    expect(res.status).toBe(200);
    const { branding } = await res.json();
    expect(branding.lineasAcceso).toEqual(["Línea uno"]);
    expect(branding.correoSoporte).toBe("soporte@prueba.test");

    const { app: sin } = await crear(base);
    const r2 = await get(createHandlers(sin), "pack");
    const b2 = (await r2.json()).branding;
    expect("lineasAcceso" in b2).toBe(false);
    expect("correoSoporte" in b2).toBe(false);
  });
});
