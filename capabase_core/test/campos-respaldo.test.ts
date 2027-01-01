/**
 * Tarea 96 · RF-61 · campo de respaldo (`fromCatalog.field` con una lista de claves) y vacío opcional (`blankOk`),
 * C1 y C2. Pack de prueba sin términos de un rubro y datos inventados; base en memoria, carpeta temporal y modo local
 * (sin IA): nunca red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { Job, Pack, Session } from "../src/types";

const pack: Pack = {
  id: "respaldo",
  name: "Pack de respaldo",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [
    { key: "x.medida", label: "Medida", type: "number", fromCatalog: { catalog: "sitios", field: ["filas.medida", "medida"] } },
    { key: "x.a", label: "Dato A", type: "text", aliases: ["Dato A"], blankOk: true },
    { key: "x.b", label: "Dato B", type: "text", aliases: ["Dato B"] },
  ],
  catalogs: [
    {
      id: "sitios",
      name: "Sitios",
      singular: "Sitio",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Nombre", type: "text", required: true },
        { key: "medida", label: "Medida", type: "number" },
        {
          key: "filas",
          label: "Filas",
          type: "rows",
          columns: [
            { key: "codigo", label: "Código", type: "text", required: true },
            { key: "medida", label: "Medida", type: "number" },
          ],
        },
      ],
    },
  ],
  templates: [
    {
      id: "plantilla",
      name: "Plantilla de prueba",
      description: "Plantilla fija",
      category: "Pruebas",
      mode: "fixed",
      review: "required",
      fields: ["x.medida", "x.a", "x.b"],
      requires: [{ catalog: "sitios", label: "Sitio" }],
      renderBlocks: () => [],
      fileName: () => "Prueba",
      deliveryPath: () => "entrega-prueba",
    },
  ],
};

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "core-respaldo-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const { session: s } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const sitio = await app.createCatalogItem(s, "sitios", { nombre: "S", medida: "50", filas: [{ codigo: "A", medida: "10" }, { codigo: "B" }] });
  return { app, s: s as Session, sitio };
}

async function procesar(app: Capabase, s: Session, sitio: string, texto: string, fila?: string): Promise<Job> {
  let job = await app.createJob(s, { templateId: "plantilla", name: "Operación de prueba", selections: { sitios: sitio }, ...(fila ? { selectionRows: { "sitios.filas": fila } } : {}) });
  ({ job } = await app.addFiles(s, job.id, [{ name: "insumo.txt", data: Buffer.from(texto) }]));
  await app.process(s, job.id);
  for (let i = 0; i < 400; i++) {
    job = await app.getJob(s, job.id);
    if (job.status === "pendiente_revision") return job;
    if (job.status.startsWith("error")) break;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`no quedó en revisión (estado ${job.status}, error ${job.error})`);
}

describe("RF-61 · campos de respaldo", () => {
  it("C1 · la primera clave con valor", async () => {
    const m = await mundo();
    const casos: Array<[string | undefined, string]> = [
      ["A", "10"],
      ["B", "50"],
      [undefined, "50"],
    ];
    for (const [fila, esperado] of casos) {
      const job = await procesar(m.app, m.s, m.sitio.id, "Nota sin datos", fila);
      expect(job.fields["x.medida"], `fila ${fila ?? "sin elegir"}`).toMatchObject({ value: esperado, origin: "catalog" });
    }
  }, 60_000);

  it("C2 · un vacío opcional no pide confirmación", async () => {
    const m = await mundo();
    const vacia = await procesar(m.app, m.s, m.sitio.id, "Nota sin datos");
    expect(vacia.fields["x.a"]).toMatchObject({ value: null, requiresConfirmation: false });
    expect(vacia.fields["x.b"]).toMatchObject({ value: null, requiresConfirmation: true });

    const llena = await procesar(m.app, m.s, m.sitio.id, "Dato A: algo\nDato B: algo");
    const { "x.a": a, "x.b": b } = llena.fields;
    expect(a.value).toBe("algo");
    expect(b.value).toBe("algo");
    expect(a.requiresConfirmation).toBe(b.requiresConfirmation);
    expect(a.level).toBe(b.level);
  }, 60_000);
});
