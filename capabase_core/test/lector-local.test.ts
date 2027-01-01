/**
 * Tarea 94 · lector local (sin IA): un valor de signos, el rótulo de otro campo o el dato de un rótulo más largo no son
 * dato (C1 a C10). Datos inventados; base MemoryStore, archivos en una carpeta temporal y `LocalGateway`: nunca red ni
 * base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { findField, type Found, type SourceDoc } from "../src/ai/heuristic";
import { crossCheck } from "../src/engine/cross-check";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { FieldDef, FieldState, Job, Pack, Session } from "../src/types";

// El tercer parámetro (los campos de la plantilla) lo crea esta tarea; la forma la fija la spec
const buscar: (field: FieldDef, docs: SourceDoc[], fields?: FieldDef[]) => Found | null = findField;

// ───────────── campos de la prueba (spec §5) ─────────────
const money = (key: string, aliases: string[]): FieldDef => ({ key, label: key, type: "money", unit: "UF", decimals: 2, aliases });
const texto = (key: string, aliases: string[]): FieldDef => ({ key, label: key, type: "text", aliases });

const estado: FieldDef = { key: "estado", label: "estado", type: "enum", options: ["Soltero", "Casado"], aliases: ["Estado Civil"] };
const nacionalidad = texto("nacionalidad", ["Nacionalidad"]);
const nombre = texto("nombre", ["Nombre", "Nombre Cliente"]);
const resolucion = texto("resolucion", ["No. Resolución del Subsidio", "N° Resolución"]);
const subsidio = money("subsidio", ["Monto Subsidio", "Subsidio"]);
const dividendo = money("dividendo", ["Valor Dividendo n° 1", "Dividendo"]);
const ultimo = money("ultimo", ["Valor Último Dividendo", "Último Dividendo"]);
const campos: FieldDef[] = [estado, nacionalidad, nombre, resolucion, subsidio, dividendo, ultimo];

const enTexto = (text: string): SourceDoc => ({ fileId: "d1", name: "datos.txt", text });
const enPlanilla = (...filas: string[][]): SourceDoc => ({ fileId: "p1", name: "datos.xlsx", text: "", tables: [filas] });
const leer = (campo: FieldDef, doc: SourceDoc) => buscar(campo, [doc], campos);

describe("tarea 94 · lector local", () => {
  it("C1 · una celda de signos se salta y vale la siguiente", () => {
    const doc = enPlanilla(["Estado civil", ":", "Soltero"]);
    expect(leer(estado, doc)?.value).toBe("Soltero");
    for (const campo of campos) expect(leer(campo, doc)?.value, campo.key).not.toBe(":");
    expect(leer(estado, enPlanilla(["Estado civil", " ", "-", "Soltero"]))?.value).toBe("Soltero");

    // el invariante de signos, barrido por todos los campos
    const casos: Array<[FieldDef, string, string, string]> = [
      [estado, "Estado civil", "Casado", "Casado"],
      [nacionalidad, "Nacionalidad", "chilena", "chilena"],
      [nombre, "Nombre", "Ana Ejemplo", "Ana Ejemplo"],
      [resolucion, "N° Resolución", "795", "795"],
      [subsidio, "Monto Subsidio", "400", "400"],
      [dividendo, "Dividendo", "9,50", "9.5"],
      [ultimo, "Último Dividendo", "10,02", "10.02"],
    ];
    for (const [campo, rotulo, celda, valor] of casos) {
      for (const signo of [":", "·", "*", "-"]) {
        expect(leer(campo, enPlanilla([rotulo, signo, celda]))?.value, `${campo.key} «${signo}»`).toBe(valor);
      }
    }
  });

  it("C2 · un tramo de signos en una línea se salta", () => {
    const doc = enTexto("Estado civil\t·\tSoltero");
    expect(leer(estado, doc)?.value).toBe("Soltero");
    expect(buscar(estado, [doc])?.value).toBe("Soltero");
    // sin otro tramo en la línea, vale la línea siguiente
    expect(leer(nombre, enTexto("Nombre\t·\nAna Ejemplo"))?.value).toBe("Ana Ejemplo");
  });

  it("C3 · el rótulo de resolución no llena un monto", () => {
    const doc = enTexto("No. Resolución del Subsidio 795");
    expect(leer(resolucion, doc)?.value).toBe("795");
    expect(leer(subsidio, doc)).toBeNull();
  });

  it("C4 · gana el rótulo más largo en cualquier orden", () => {
    const textos = ["Valor Dividendo 9,50\nValor Último Dividendo 10,02", "Valor Último Dividendo 10,02\nValor Dividendo 9,50"];
    for (const t of textos) {
      expect(leer(dividendo, enTexto(t)), t).toMatchObject({ value: "9.5", confidence: 0.6 });
      expect(leer(ultimo, enTexto(t))?.value, t).toBe("10.02");
    }
  });

  it("C5 · el rótulo extendido hasta los dos puntos no es dato", () => {
    const doc = enTexto("Nombre titular: Ana Ejemplo");
    // con los campos y sin ellos: la regla no depende de conocer los demás rótulos
    for (const found of [leer(nombre, doc), buscar(nombre, [doc])]) {
      expect(found?.value).toBe("Ana Ejemplo");
      expect(found?.confidence).toBeLessThan(0.7);
    }
  });

  it("C6 · un rótulo seguido de otro rótulo deja el campo vacío", () => {
    const docs = [
      enTexto("Estado civil\nNacionalidad: chilena"),
      enTexto("Estado civil      Nacionalidad: chilena"),
      enPlanilla(["Estado civil", "Nacionalidad", "chilena"]),
    ];
    for (const [i, doc] of docs.entries()) {
      expect(leer(estado, doc), `documento ${i + 1}`).toBeNull();
      expect(leer(nacionalidad, doc)?.value, `documento ${i + 1}`).toBe("chilena");
    }
  });

  it("C7 · las lecturas normales siguen igual", () => {
    const casos: Array<[FieldDef, SourceDoc, { value: string; confidence: number }]> = [
      [subsidio, enTexto("Monto Subsidio: 400 UF"), { value: "400", confidence: 0.7 }],
      [nombre, enTexto("Nombre: Ana Ejemplo"), { value: "Ana Ejemplo", confidence: 0.7 }],
      [estado, enPlanilla(["Estado civil", "Casado"]), { value: "Casado", confidence: 0.75 }],
    ];
    for (const [campo, doc, esperado] of casos) {
      expect(leer(campo, doc), campo.key).toMatchObject(esperado);
      expect(buscar(campo, [doc]), `${campo.key} sin campos`).toMatchObject(esperado);
    }
  });

  it("C10 · los cruces no comparan el rótulo de otro campo", () => {
    const a: SourceDoc = { fileId: "a1", name: "a.txt", documentType: "a", text: "Monto Subsidio: 400 UF" };
    const b = (text: string): SourceDoc => ({ fileId: "b1", name: "b.txt", documentType: "b", text });
    const cruzar = (otro: SourceDoc) =>
      crossCheck({ fields: [{ key: "subsidio", documentTypes: ["a", "b"] }] }, campos, [a, otro], { subsidio: "400" }).checks.filter((c) => c.field === "subsidio");

    // una diferencia real se sigue avisando
    expect(cruzar(b("Monto Subsidio: 500 UF")).map((c) => c.values.map((v) => v.value))).toEqual([["400", "500"]]);
    expect(cruzar(b("No. Resolución del Subsidio: 795"))).toEqual([]);
  });
});

// ───────────── el núcleo completo (C8 y C9) ─────────────
const pack: Pack = {
  id: "lector",
  name: "Pack del lector",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [{ id: "orden", name: "orden", keywords: ["orden"] }],
  fields: campos,
  templates: [
    {
      id: "fija",
      name: "Plantilla de prueba",
      description: "Plantilla fija",
      category: "Escrituras",
      mode: "fixed",
      review: "required",
      fields: campos.map((f) => f.key),
      renderBlocks: () => [{ type: "paragraph", text: "Prueba" }] as never,
      fileName: () => "Prueba",
    },
  ],
};

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

/** Un trabajo con esos archivos, procesado sin IA hasta `pendiente_revision` */
async function procesar(docs: Array<[nombre: string, contenido: string]>): Promise<Job> {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "lector-local-"));
  carpetas.push(tmp);
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" });
  const [admin] = await store.collection<any>("users").find({ email: "admin@prueba.test" });
  await store.collection<any>("users").update(admin.id, (u) => {
    u.correoVerificado = true;
  });
  const session = (await app.login("admin@prueba.test", "secreta123")).session as Session;
  const job = await app.createJob(session, { templateId: "fija", name: "Operación de prueba" });
  await app.addFiles(session, job.id, docs.map(([name, contenido]) => ({ name, data: Buffer.from(contenido) })));
  await app.process(session, job.id);
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(session, job.id);
    if (j.status === "pendiente_revision") return j;
    if (j.status === "error_extraccion" || Date.now() - t0 > 20_000) throw new Error(`no llegó a revisión (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 25));
  }
}

const dato = (j: Job, key: string) => j.fields[key] as FieldState & { level?: string };

describe("tarea 94 · el núcleo y el lector local", () => {
  it("C8 · el núcleo pasa los campos de la plantilla al lector", async () => {
    const j = await procesar([["datos.txt", "No. Resolución del Subsidio 795\nValor Último Dividendo 10,02\nValor Dividendo 9,50\nNombre titular: Ana Ejemplo"]]);
    const leidos = Object.fromEntries(["resolucion", "subsidio", "dividendo", "ultimo", "nombre"].map((k) => [k, dato(j, k).value]));
    expect(leidos).toEqual({ resolucion: "795", subsidio: null, dividendo: "9.5", ultimo: "10.02", nombre: "Ana Ejemplo" });
    expect(dato(j, "nombre").requiresConfirmation).toBe(true);
  });

  it("C9 · el rótulo de otro campo no rompe el acuerdo entre documentos", async () => {
    const j = await procesar([
      ["a.txt", "Valor Dividendo: 9,50"],
      ["b.txt", "Valor Último Dividendo: 10,02"],
    ]);
    expect(dato(j, "dividendo")).toMatchObject({ value: "9.5", sourceName: "a.txt", level: "alto" });
  });
});
