/**
 * #64 · RF-53 · `GET pack` entrega los textos de venta del pack (`branding.venta`) sin cambiar el motor. Datos inventados.
 */
import { afterAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Pack, PackBranding, PackVenta } from "../src/types";

const venta: PackVenta = {
  titulo: "Título de prueba",
  bajada: "Bajada de prueba",
  entregables: {
    titulo: "Entregables de prueba",
    items: [
      { titulo: "Entregable uno", texto: "Texto uno" },
      { titulo: "Entregable dos", texto: "Texto dos" },
      { titulo: "Entregable tres", texto: "Texto tres" },
    ],
  },
  pasos: { titulo: "Pasos de prueba", items: [{ titulo: "Paso uno", texto: "Detalle uno" }, { titulo: "Paso dos", texto: "Detalle dos" }] },
  regla: "Regla de prueba",
  resguardo: { titulo: "Resguardo de prueba", items: [{ titulo: "Punto uno", texto: "Detalle del punto" }] },
  preguntas: [{ pregunta: "¿Pregunta uno?", respuesta: "Respuesta uno" }],
};

const base: PackBranding = { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } };

const directorios: string[] = [];
afterAll(async () => {
  for (const d of directorios) await fs.rm(d, { recursive: true, force: true });
});

async function brandingDe(branding: PackBranding): Promise<Record<string, unknown>> {
  const pack: Pack = {
    id: "demo",
    name: "Demo",
    branding,
    documentTypes: [],
    fields: [],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
  };
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pack-venta-"));
  directorios.push(dir);
  const app = new Capabase({ pack, dataDir: dir, store: new MemoryStore(), storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "secreto-de-prueba", demo: false });
  await app.whenReady();
  const res = await createHandlers(app).GET(new Request("http://localhost/api/pack"), { params: Promise.resolve({ path: ["pack"] }) });
  expect(res.status).toBe(200);
  return ((await res.json()) as { branding: Record<string, unknown> }).branding;
}

describe("RF-53 · textos de venta en el pack", () => {
  it("C1 · GET pack entrega los textos de venta", async () => {
    const conVenta: PackBranding = { ...base, venta };
    expect((await brandingDe(conVenta)).venta).toEqual(venta);
    expect("venta" in (await brandingDe(base))).toBe(false);
  });
});
