/**
 * RF-61 en el nicho jurídico (C10–C15 y C22). Datos inventados y documentos de `muestras/`; `MemoryStore` y modo
 * local (sin IA). Sin red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "@capabase/core/server";
import type { CatalogDef, Job, Session } from "@capabase/core";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-mant-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const { session: s } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
  const [mutuaria] = await app.listCatalog(s, "mutuarias");
  const [proyecto] = await app.listCatalog(s, "proyectos");
  return { app, s, mutuaria, proyecto };
}

async function leer(app: Capabase, s: Session, selections: Record<string, string>, selectionRows?: Record<string, string>): Promise<Job> {
  let job = await app.createJob(s, { templateId: "escritura", name: "Operación de prueba", selections, ...(selectionRows ? { selectionRows } : {}) });
  const files = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  ({ job } = await app.addFiles(s, job.id, await Promise.all(files.map(async (f) => ({ name: f, data: await fs.readFile(path.join(MUESTRAS, f)) })))));
  expect(job.files).toHaveLength(4);
  await app.process(s, job.id);
  for (let i = 0; i < 400; i++) {
    job = await app.getJob(s, job.id);
    if (job.status === "pendiente_revision") return job;
    if (job.status.startsWith("error")) break;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`no quedó en revisión (estado ${job.status}, error ${job.error})`);
}

const catalogo = (id: string) => (pack.catalogs ?? []).find((c) => c.id === id) as CatalogDef;
const forma = (f: { key: string; label: string; type: string; required?: boolean }) => [f.key, f.label, f.type, !!f.required];

describe("RF-61 · nicho jurídico", () => {
  it("C10 · mantenedores del nicho", () => {
    expect((pack.catalogs ?? []).map((c) => c.id)).toEqual(["mutuarias", "proyectos", "bancos-alzantes", "apoderados", "notarias"]);

    const bancos = catalogo("bancos-alzantes");
    expect([bancos.name, bancos.singular, bancos.titleField, bancos.seed]).toEqual(["Bancos alzantes", "Banco alzante", "nombre", undefined]);
    expect(bancos.fields.map(forma)).toEqual([
      ["nombre", "Razón social", "text", true],
      ["rut", "RUT", "rut", true],
      ["representante", "Representante", "text", true],
      ["personeria", "Personería del representante", "longtext", false],
    ]);

    const apoderados = catalogo("apoderados");
    expect([apoderados.name, apoderados.singular, apoderados.titleField, apoderados.seed]).toEqual(["Apoderados", "Apoderado", "nombre", undefined]);
    expect(apoderados.fields.map(forma)).toEqual([
      ["nombre", "Nombre", "text", true],
      ["rut", "RUT", "rut", true],
      ["representa", "Mutuaria o vendedor que representa", "text", true],
      ["personeria", "Personería", "longtext", false],
      ["vigencia", "Vigencia", "date", false],
    ]);

    const proyectos = catalogo("proyectos");
    const anteriores = ["nombre", "comuna", "conservador", "antecedentes", "deslindes", "superficieTerreno", "superficieConstruida", "representanteVendedor", "representanteVendedorRut", "personeriaVendedor"];
    // RO-99: las 14 claves anteriores, en orden; lo que se agrega después lo prueba su tarea
    expect(proyectos.fields.slice(0, 14).map((f) => f.key)).toEqual([...anteriores, "mutuarias", "vendedor", "vendedorRut", "unidades"]);
    expect(proyectos.fields.slice(10, 14).map(forma)).toEqual([
      ["mutuarias", "Mutuarias asociadas", "refs", false],
      ["vendedor", "Vendedor (razón social)", "text", false],
      ["vendedorRut", "RUT del vendedor", "rut", false],
      ["unidades", "Unidades", "rows", false],
    ]);
    expect(proyectos.fields[10].ref?.catalog).toBe("mutuarias");
    expect(proyectos.fields[13].columns?.slice(0, 3).map(forma)).toEqual([
      ["unidad", "Unidad", "text", true],
      ["direccion", "Dirección", "text", false],
      ["rol", "Rol de avalúo", "text", false],
    ]);
    expect(proyectos.seed?.map((x) => Object.keys(x))).toEqual([anteriores]);
    expect(catalogo("mutuarias").seed?.map((x) => x.nombre)).toEqual(["Administradora de Mutuos Ejemplo S.A."]);
  });

  it("C11 · apoderado con vigencia", async () => {
    const m = await mundo();
    const base = { nombre: "Apoderado Prueba", rut: "12.345.678-5" };
    const uno = await m.app.createCatalogItem(m.s, "apoderados", { ...base, representa: "Administradora de Mutuos Ejemplo S.A.", vigencia: "31-12-2027" });
    expect(uno.data.vigencia).toBe("2027-12-31");
    expect(uno.version).toBe(1);
    await expect(m.app.createCatalogItem(m.s, "apoderados", base)).rejects.toMatchObject({ status: 400, message: "Falta completar: Mutuaria o vendedor que representa" });
  });

  it("C12 · banco alzante versionado", async () => {
    const m = await mundo();
    const base = { nombre: "Banco Prueba S.A.", rut: "96.555.555-2" };
    const banco = await m.app.createCatalogItem(m.s, "bancos-alzantes", { ...base, representante: "Representante Prueba" });
    const editado = await m.app.updateCatalogItem(m.s, "bancos-alzantes", banco.id, { representante: "Otro Representante" });
    expect(editado.version).toBe(2);
    const { items } = await m.app.audit(m.s);
    expect(items.filter((e) => e.action === "mantenedor: edición").map((e) => e.detail)).toEqual(["Banco alzante: Banco Prueba S.A. (v2; campos: Representante)"]);
    await expect(m.app.createCatalogItem(m.s, "bancos-alzantes", base)).rejects.toMatchObject({ status: 400, message: "Falta completar: Representante" });
  });

  it("C13 · mutuarias asociadas solo de la empresa", async () => {
    const m = await mundo();
    const { session: otra } = await m.app.register({ orgName: "Otro Estudio", name: "Otra", email: "b@example.com", password: "clave-segura" });
    const [ajena] = await m.app.listCatalog(otra, "mutuarias");
    const uno = await m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, { mutuarias: [m.mutuaria.id] });
    expect(uno.data.mutuarias).toBe(JSON.stringify([m.mutuaria.id]));
    await expect(m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, { mutuarias: [ajena.id] })).rejects.toMatchObject({
      status: 400,
      message: "Mutuarias asociadas: la opción elegida no existe",
    });
    expect((await m.app.listCatalog(m.s, "proyectos"))[0].version).toBe(uno.version);
  });

  it("C14 · proyecto y unidad proponen sus datos", async () => {
    const m = await mundo();
    await m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, {
      vendedor: "Inmobiliaria Prueba SpA",
      vendedorRut: "76.111.111-6",
      unidades: [{ unidad: "Lote 55", direccion: "Pasaje Prueba 123", rol: "999-55" }],
    });
    const job = await leer(m.app, m.s, { mutuarias: m.mutuaria.id, proyectos: m.proyecto.id }, { "proyectos.unidades": "Lote 55" });
    const esperado = {
      "vendedor.nombre": "Inmobiliaria Prueba SpA",
      "vendedor.rut": "76.111.111-6",
      "inmueble.unidad": "Lote 55",
      "inmueble.direccion": "Pasaje Prueba 123",
      "inmueble.rol": "999-55",
    };
    for (const [k, value] of Object.entries(esperado)) expect(job.fields[k], k).toMatchObject({ value, origin: "catalog", sourceName: "Mantenedor: Proyecto" });
  }, 60_000);

  it("C15 · sin dato del mantenedor se lee como hoy", async () => {
    const m = await mundo();
    const selections = { mutuarias: m.mutuaria.id, proyectos: m.proyecto.id };
    const a = await leer(m.app, m.s, selections);
    expect(a.fields["inmueble.rol"]).toMatchObject({ value: "670-55", origin: "heuristic" });
    expect(a.fields["vendedor.nombre"].value).not.toBeNull();
    expect(a.fields["vendedor.nombre"].origin).toBe("heuristic");

    await m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, { unidades: [{ unidad: "Lote 55", direccion: "Pasaje Prueba 123" }] });
    const b = await leer(m.app, m.s, selections, { "proyectos.unidades": "Lote 55" });
    expect(b.fields["inmueble.rol"]).toMatchObject({ value: "670-55", origin: "heuristic" });
    expect(b.fields["inmueble.direccion"]).toMatchObject({ value: "Pasaje Prueba 123", origin: "catalog" });
  }, 60_000);

  it("C22 · bancos y apoderados se eligen solo en la escritura", () => {
    const opcionales = ["bancos-alzantes", "apoderados"];
    expect((pack.catalogs ?? []).map((c) => c.id)).toEqual(expect.arrayContaining(opcionales));
    const requiere = (id: string) => pack.templates.find((t) => t.id === id)?.requires?.map((r) => [r.catalog, r.required !== false]);
    expect(requiere("escritura")).toEqual([
      ["mutuarias", true],
      ["proyectos", true],
      ["bancos-alzantes", false],
      ["apoderados", false],
    ]);
    expect(requiere("informe-final-cierre")).toEqual([
      ["mutuarias", true],
      ["proyectos", true],
    ]);
    for (const t of pack.templates.filter((x) => x.id !== "escritura")) {
      for (const r of t.requires ?? []) expect(opcionales, t.id).not.toContain(r.catalog);
    }
  });
});
