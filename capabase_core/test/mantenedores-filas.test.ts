/**
 * RF-61 · campos de mantenedor `refs` y `rows`, unidad elegida y lectura de respaldo (C1–C9). Datos inventados:
 * `MemoryStore`, carpeta temporal y `LocalGateway` (sin IA). Sin red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import ExcelJS from "exceljs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { Job, Pack, Session } from "../src/types";

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

function packPrueba(): Pack {
  return {
    id: "filas",
    name: "Pack de filas",
    branding: { productName: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" } },
    documentTypes: [],
    fields: [
      { key: "x.codigo", label: "Código", type: "text", aliases: ["Código"], fromCatalog: { catalog: "sitios", field: "filas.codigo", readIfMissing: true } },
      { key: "x.calle", label: "Calle", type: "text", aliases: ["Calle"], fromCatalog: { catalog: "sitios", field: "filas.calle", readIfMissing: true } },
      { key: "x.extra", label: "Extra", type: "text", aliases: ["Extra"], fromCatalog: { catalog: "sitios", field: "extra" } },
    ],
    catalogs: [
      { id: "entidades", name: "Entidades", singular: "Entidad", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }] },
      {
        id: "sitios",
        name: "Sitios",
        singular: "Sitio",
        titleField: "nombre",
        fields: [
          { key: "nombre", label: "Nombre", type: "text", required: true },
          { key: "extra", label: "Extra", type: "text" },
          { key: "entidades", label: "Entidades asociadas", type: "refs", ref: { catalog: "entidades" } },
          {
            key: "filas",
            label: "Filas",
            type: "rows",
            columns: [
              { key: "codigo", label: "Código", type: "text", required: true },
              { key: "calle", label: "Calle", type: "text" },
            ],
          },
        ],
      },
    ],
    templates: [
      {
        id: "doc",
        name: "Documento",
        description: "",
        category: "",
        mode: "fixed",
        review: "required",
        fields: ["x.codigo", "x.calle", "x.extra"],
        requires: [{ catalog: "sitios", label: "Sitio" }],
      },
    ],
  };
}

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "filas-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack: packPrueba(), dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s" });
  const { session: s } = await app.register({ orgName: "Empresa Prueba", name: "Admin", email: "admin@ejemplo.cl", password: "secreta123" });
  const entidad = async (nombre: string, sesion: Session = s) => (await app.createCatalogItem(sesion, "entidades", { nombre })).id;
  const sitio = (data: Record<string, unknown>) => app.createCatalogItem(s, "sitios", data);
  return { app, s, entidad, sitio };
}

async function planilla(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("ODE");
  ws.addRow(["Código", "B-2"]);
  ws.addRow(["Calle", "Calle Dos 20"]);
  ws.addRow(["Extra", "algo"]);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** Crea la operación con la planilla de insumo y la deja leída (`pendiente_revision`) */
async function leida(app: Capabase, s: Session, itemId: string, selectionRows?: Record<string, string>): Promise<Job> {
  let job = await app.createJob(s, { templateId: "doc", selections: { sitios: itemId }, ...(selectionRows ? { selectionRows } : {}) });
  ({ job } = await app.addFiles(s, job.id, [{ name: "ODE.xlsx", data: await planilla() }]));
  await app.process(s, job.id);
  const t0 = Date.now();
  while (job.status !== "pendiente_revision") {
    if (job.status.startsWith("error") || Date.now() - t0 > 15_000) throw new Error(`no quedó en revisión (estado ${job.status}, error ${job.error})`);
    await new Promise((r) => setTimeout(r, 30));
    job = await app.getJob(s, job.id);
  }
  return job;
}

describe("RF-61 · campos de mantenedor", () => {
  it("C1 · referencias sin repetidos, como lista o texto", async () => {
    const m = await mundo();
    const e1 = await m.entidad("Entidad Uno");
    const e2 = await m.entidad("Entidad Dos");
    const uno = await m.sitio({ nombre: "Sitio Uno", entidades: [e1, e2, e1] });
    expect(uno.version).toBe(1);
    expect(uno.data.entidades).toBe(JSON.stringify([e1, e2]));
    const dos = await m.sitio({ nombre: "Sitio Dos", entidades: JSON.stringify([e2]) });
    expect(dos.data.entidades).toBe(JSON.stringify([e2]));
  });

  it("C2 · referencia ajena o inexistente se rechaza", async () => {
    const m = await mundo();
    const e1 = await m.entidad("Entidad Uno");
    const { session: otra } = await m.app.register({ orgName: "Empresa Ajena", name: "Otra", email: "otra@ejemplo.cl", password: "secreta123" });
    const ex = await m.entidad("Entidad Ajena", otra);
    const esperado = { status: 400, message: "Entidades asociadas: la opción elegida no existe" };
    await expect(m.sitio({ nombre: "A", entidades: [e1, ex] })).rejects.toMatchObject(esperado);
    await expect(m.sitio({ nombre: "B", entidades: ["cat_no_existe"] })).rejects.toMatchObject(esperado);
    expect(await m.app.listCatalog(m.s, "sitios")).toEqual([]);
  });

  it("C3 · filas limpias y completas", async () => {
    const m = await mundo();
    const uno = await m.sitio({
      nombre: "Sitio Uno",
      filas: [
        { codigo: " A-1 ", calle: "Calle Uno 10", otra: "x" },
        { codigo: "", calle: "" },
      ],
    });
    expect(uno.data.filas).toBe(JSON.stringify([{ codigo: "A-1", calle: "Calle Uno 10" }]));
    const filas = Array.from({ length: 20 }, (_, i) => ({ codigo: `L-${i + 1}`, calle: `Calle Larga número ${i + 1} de la comuna de prueba` }));
    const largo = await m.sitio({ nombre: "Sitio Largo", filas });
    expect(JSON.parse(largo.data.filas)).toEqual(filas);
  });

  it("C4 · fila sin su columna obligatoria", async () => {
    const m = await mundo();
    await expect(m.sitio({ nombre: "Sitio Uno", filas: [{ codigo: "", calle: "Calle Uno 10" }] })).rejects.toMatchObject({ status: 400, message: "Falta completar: Código" });
    expect(await m.app.listCatalog(m.s, "sitios")).toEqual([]);
  });

  it("C5 · cambiar filas versiona como hoy", async () => {
    const m = await mundo();
    const uno = await m.sitio({ nombre: "Sitio Uno", filas: [{ codigo: "A-1", calle: "Calle Uno 10" }] });
    const editado = await m.app.updateCatalogItem(m.s, "sitios", uno.id, { filas: [{ codigo: "A-1", calle: "Calle Nueva 30" }] });
    expect(editado.version).toBe(2);
    const { items } = await m.app.audit(m.s);
    expect(items.filter((e) => e.action === "mantenedor: edición").map((e) => e.detail)).toEqual(["Sitio: Sitio Uno (v2; campos: Filas)"]);
  });
});

describe("RF-61 · unidad elegida y lectura de respaldo", () => {
  const FILAS = [
    { codigo: "A-1", calle: "Calle Uno 10" },
    { codigo: "A-2", calle: "Calle Dos 22" },
  ];

  it("C6 · unidad elegida al crear", async () => {
    const m = await mundo();
    const uno = await m.sitio({ nombre: "Sitio Uno", filas: FILAS });
    const job = await m.app.createJob(m.s, { templateId: "doc", selections: { sitios: uno.id }, selectionRows: { "sitios.filas": "A-1", "otros.cosas": "z" } });
    expect(job.selectionRows).toEqual({ "sitios.filas": "A-1" });
    await expect(m.app.createJob(m.s, { templateId: "doc", selections: { sitios: uno.id }, selectionRows: { "sitios.filas": "Z-9" } })).rejects.toMatchObject({
      status: 400,
      message: "Código: la opción elegida no existe",
    });
    expect((await m.app.listJobs(m.s)).total).toBe(1);
  });

  it("C7 · la fila elegida se propone con origen mantenedor", async () => {
    const m = await mundo();
    const uno = await m.sitio({ nombre: "Sitio Uno", extra: "valor del sitio", filas: [FILAS[0]] });
    const job = await leida(m.app, m.s, uno.id, { "sitios.filas": "A-1" });
    expect(job.selectionSnapshots?.sitios["filas.codigo"]).toBe("A-1");
    const origen = { origin: "catalog", sourceName: "Mantenedor: Sitio" };
    expect(job.fields["x.codigo"]).toMatchObject({ value: "A-1", ...origen });
    expect(job.fields["x.calle"]).toMatchObject({ value: "Calle Uno 10", ...origen });
    expect(job.fields["x.extra"]).toMatchObject({ value: "valor del sitio", ...origen });
  });

  it("C8 · sin dato del mantenedor se lee de los insumos", async () => {
    const m = await mundo();
    const uno = await m.sitio({ nombre: "Sitio Uno", filas: [FILAS[0]] });
    const job = await leida(m.app, m.s, uno.id);
    expect(job.fields["x.codigo"]).toMatchObject({ value: "B-2", origin: "heuristic" });
    expect(job.fields["x.calle"]).toMatchObject({ value: "Calle Dos 20", origin: "heuristic" });
    expect(job.fields["x.extra"].value).toBeNull();
  });

  it("C9 · la operación conserva su versión", async () => {
    const m = await mundo();
    const uno = await m.sitio({ nombre: "Sitio Uno", filas: [FILAS[0]] });
    const job = await leida(m.app, m.s, uno.id, { "sitios.filas": "A-1" });
    await m.app.updateCatalogItem(m.s, "sitios", uno.id, { filas: [{ codigo: "A-1", calle: "Calle Nueva 30" }] });
    const despues = await m.app.getJob(m.s, job.id);
    expect(despues.fields["x.calle"].value).toBe("Calle Uno 10");
    expect(despues.selectionSnapshots?.sitios["filas.calle"]).toBe("Calle Uno 10");
  });
});
