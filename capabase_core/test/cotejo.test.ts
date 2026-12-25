/**
 * Tarea 66 · RF-68 · cotejo por mutuaria en el núcleo (C1 a C9): qué datos se cotejan, «calza» solo con el dato completo
 * y lo no comprobado como `unreadable`. Datos inventados (RO-86); base MemoryStore, archivos en una carpeta temporal y
 * `LocalGateway`: nunca red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import * as client from "../src/client";
import type { CompareConfig, FieldDef, Pack, Session } from "../src/types";

/** El módulo nuevo se carga por caso, así cada caso que no depende de él falla por su propia aserción */
const RUTA_COTEJO = "../src/engine/cotejo";
const cotejo = async () => (await import(/* @vite-ignore */ RUTA_COTEJO)) as typeof import("../src/engine/cotejo");

const APROBACION = "Visto bueno de prueba.";

const pack: Pack = {
  id: "cotejo",
  name: "Pack de cotejo",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [{ id: "ficha", name: "Ficha de prueba" }],
  fields: [
    { key: "cliente.rut", label: "RUT del cliente", type: "rut" },
    { key: "precio", label: "Precio", type: "money", decimals: 2 },
    { key: "credito", label: "Crédito", type: "money", decimals: 2 },
  ],
  catalogs: [
    {
      id: "entidades",
      name: "Entidades",
      singular: "Entidad",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Nombre", type: "text", required: true },
        { key: "camposCotejo", label: "Datos que se cotejan", type: "text" },
      ],
    },
  ],
  templates: [
    { id: "con-entidad", name: "Con entidad", description: "Prueba", category: "Pruebas", mode: "fixed", review: "required", fields: ["cliente.rut", "precio", "credito"], requires: [{ catalog: "entidades", label: "Entidad" }] },
    { id: "sin-entidad", name: "Sin entidad", description: "Prueba", category: "Pruebas", mode: "fixed", review: "required", fields: ["cliente.rut", "precio", "credito"] },
  ],
  compare: [
    {
      id: "vb",
      name: "Cotejo de prueba",
      fields: ["cliente.rut", "precio", "credito"],
      fieldsBy: { catalog: "entidades", field: "camposCotejo" },
      approvalText: APROBACION,
    },
  ],
};

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cotejo-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "secreto-de-prueba" });
  const { session } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  return { app, session };
}

/** Un trabajo leído y con sus tres datos aprobados a mano */
async function aprobado(app: Capabase, s: Session, templateId: string, selections?: Record<string, string>) {
  const creado = await app.createJob(s, { templateId, name: "Juan Prueba", selections });
  await app.addFiles(s, creado.id, [{ name: "ficha.txt", data: Buffer.from("Ficha inventada.") }]);
  await app.process(s, creado.id);
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, creado.id);
    if (j.status === "pendiente_revision") break;
    if (j.status === "error_extraccion") throw new Error(`lectura fallida: ${j.error}`);
    await new Promise((r) => setTimeout(r, 25));
  }
  const job = await app.reviewFields(s, creado.id, { "cliente.rut": { value: "1111111-1" }, precio: { value: "2400" }, credito: { value: "821.25" } });
  expect(job.fields["precio"]?.value).toBe("2400");
  expect(job.fields["credito"]?.value).toBe("821.25");
  return job;
}

const documento = (texto: string) => ({ name: "borrador.txt", data: Buffer.from(texto) });

const RUT: FieldDef = { key: "cliente.rut", label: "RUT", type: "rut" };
const MONTO: FieldDef = { key: "precio", label: "Precio", type: "money", decimals: 2 };
const FECHA: FieldDef = { key: "fecha", label: "Fecha", type: "date" };
const NOMBRE: FieldDef = { key: "cliente.nombre", label: "Nombre del cliente", type: "text" };
const ESTADO: FieldDef = { key: "estadoCivil", label: "Estado civil", type: "enum", options: ["Soltero(a)", "Casado(a)"] };

describe("RF-68 · cotejo por mutuaria", () => {
  it("C1 · lista de datos a cotejar y su omisión", () => {
    const cfg: CompareConfig = { id: "x", name: "x", fields: ["a", "b", "c"], approvalText: "ok" };
    expect(client.compareFieldList("b, a,,")).toEqual(["b", "a"]);
    expect(client.compareFieldList(undefined)).toEqual([]);
    for (const vacio of [undefined, "", "zzz"]) expect(client.compareFieldsFor(cfg, vacio), String(vacio)).toEqual(["a", "b", "c"]);
    expect(client.compareFieldsFor(cfg, "b, a")).toEqual(["a", "b"]);
    expect(client.compareFieldsFor(cfg, "a,zzz")).toEqual(["a"]);
  });

  it("C2 · el ítem elegido define qué se coteja", async () => {
    const { app, session } = await mundo();
    const entidad = await app.createCatalogItem(session, "entidades", { nombre: "Entidad Inventada", camposCotejo: "precio" });
    const job = await aprobado(app, session, "con-entidad", { entidades: entidad.id });
    const texto = "RUT 1.111.111-1. Precio 2.400,00 UF. Crédito 821,25 UF.";
    const claves = async (jobId: string) => (await app.compare(session, jobId, "vb", documento(texto))).items.map((i) => i.key);

    expect(await claves(job.id)).toEqual(["precio"]);
    await app.updateCatalogItem(session, "entidades", entidad.id, { camposCotejo: "" });
    expect(await claves(job.id)).toEqual(["cliente.rut", "precio", "credito"]);

    const otro = await aprobado(app, session, "sin-entidad");
    expect(await claves(otro.id)).toEqual(["cliente.rut", "precio", "credito"]);
  });

  it("C3 · un RUT dentro de otro no calza", async () => {
    const { compareItem } = await cotejo();
    const contenido = compareItem(RUT, "1111111-1", "Comparece don Juan Prueba, cédula número 11.111.111-1.");
    expect(contenido).toMatchObject({ status: "unreadable", found: null });
    expect(compareItem(RUT, "1111111-1", "Comparece don Juan Prueba, cédula número 1.111.111-1.").status).toBe("match");
  });

  it("C3 · lector por rótulo: RUT y opción a medias no calzan", async () => {
    const { compareItem } = await cotejo();
    const rut: FieldDef = { ...RUT, aliases: ["RUT"] };
    const regimen: FieldDef = { key: "regimen", label: "Régimen", type: "enum", options: ["Sociedad conyugal", "Separación total de bienes"], aliases: ["Régimen"] };
    const aMedias: Array<[FieldDef, string, string]> = [
      [rut, "11111111-1", "RUT: 911.111.111-1"],
      [rut, "11111111-1", "RUT: 11.111.111-12"],
      [rut, "1111111-1", "RUT: 1.111.111-12"],
      [regimen, "Separación total de bienes", "Régimen: Separación"],
    ];
    const pasanPorBuenos = aMedias.filter(([def, valor, texto]) => compareItem(def, valor, texto).status === "match").map(([, , texto]) => texto);
    expect(pasanPorBuenos).toEqual([]);

    // gemelo de presencia: con el mismo rótulo, el dato completo sí calza
    expect(compareItem(rut, "11111111-1", "RUT: 11.111.111-1").status).toBe("match");
    expect(compareItem(rut, "1111111-1", "RUT: 1.111.111-1").status).toBe("match");
    expect(compareItem(regimen, "Separación total de bienes", "Régimen: Separación total de bienes").status).toBe("match");
  });

  it("C4 · un monto dentro de otro no calza", async () => {
    const { compareItem } = await cotejo();
    expect(compareItem(MONTO, "2400", "Precio 2.400,50 UF.").status).toBe("unreadable");
    expect(compareItem(MONTO, "2400", "Precio 12.400,00 UF.").status).toBe("unreadable");
    expect(compareItem(MONTO, "2400", "Precio 2.400,00 UF.").status).toBe("match");
  });

  it("C5 · una fecha exige igualdad exacta", async () => {
    const { compareItem } = await cotejo();
    expect(compareItem(FECHA, "2024-03-05", "Resolución de fecha 15 de marzo de 2024.").status).toBe("unreadable");
    expect(compareItem(FECHA, "2024-03-05", "Resolución de fecha 5 de marzo de 2024.").status).toBe("match");
  });

  it("C6 · un nombre parcial no calza", async () => {
    const { compareItem } = await cotejo();
    expect(compareItem(NOMBRE, "Juan Prueba", "Comparece don Juan Prueba Soto, chileno.").status).toBe("unreadable");
    expect(compareItem(NOMBRE, "Juan Prueba", "Comparece don Juan Prueba, chileno.").status).toBe("match");
    expect(compareItem(NOMBRE, "Juan Prueba", "Deudor: Juan Prueba\nRUT Deudor: 1.111.111-1").status).toBe("match");
    const rotulado = compareItem({ ...NOMBRE, aliases: ["Nombre"] }, "Juan Prueba", "Nombre: Juan Prueba Soto");
    expect(rotulado).toMatchObject({ status: "mismatch", found: "Juan Prueba Soto" });
  });

  it("C7 · una opción calza solo como palabra entera", async () => {
    const { compareItem } = await cotejo();
    expect(compareItem(ESTADO, "Soltero(a)", "doña Ana Prueba, soltera, empleada.")).toMatchObject({ status: "match", found: "soltera" });
    expect(compareItem(ESTADO, "Soltero(a)", "estado civil: soltería declarada.").status).not.toBe("match");
  });

  it("C8 · lo que dice la IA se comprueba en el documento", async () => {
    const { compareItem } = await cotejo();
    const completo = "Comparece don Juan Prueba, chileno.";
    expect(compareItem(NOMBRE, "Juan Prueba", completo, { found: "Juan Prueba Soto" }).status).toBe("mismatch");
    expect(compareItem(NOMBRE, "Juan Prueba", completo, { found: "Prueba" }).status).toBe("mismatch");
    expect(compareItem(NOMBRE, "Juan Prueba", "Comparece don Juan Prueba Soto.", { found: "Juan Prueba" })).toMatchObject({ status: "unreadable", found: null });
    expect(compareItem(NOMBRE, "Juan Prueba", completo, { found: "Juan Prueba" }).status).toBe("match");
    expect(compareItem(RUT, "1111111-1", "número 11.111.111-1", { found: "1.111.111-1" }).status).toBe("unreadable");
  });

  it("C9 · lo no comprobado nunca da visto bueno", async () => {
    const { app, session } = await mundo();
    const job = await aprobado(app, session, "sin-entidad");
    const r = await app.compare(session, job.id, "vb", documento("RUT 11.111.111-1. Precio 2.400,00 UF. Crédito 821,25 UF."));
    expect(Object.fromEntries(r.items.map((i) => [i.key, i.status]))).toEqual({ "cliente.rut": "unreadable", precio: "match", credito: "match" });
    expect(r.allMatch).toBe(false);
    expect(r.reply).not.toBe(APROBACION);
    expect(r.reply).toContain("no permite leer este dato");
  });
});
