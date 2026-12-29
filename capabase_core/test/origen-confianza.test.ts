/**
 * Tarea 65 · RF-65 · origen y confianza por dato en el núcleo (C1 a C8 y C16). Datos inventados (RN-12); base
 * MemoryStore, archivos en una carpeta temporal y `LocalGateway` (sin IA) o un gateway doble: nunca red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, type LlmGateway } from "../src/server";
import type { FieldDef, FieldState, FieldValue, Job, Pack, Session } from "../src/types";

// ───────────── lo que RF-65 agrega (forma fijada por la spec) ─────────────
type Nivel = "alto" | "medio" | "bajo";
type Dato = FieldState & { page?: number; level?: Nivel };
interface Modulo {
  pageOf: (text: string, quote: string | undefined) => number | undefined;
  validFormat: (field: FieldDef, value: FieldValue) => boolean;
  sameValue: (field: FieldDef, a: string, b: string) => boolean;
  readingLevel: (r: { literal: boolean; validFormat: boolean; agreement: boolean }) => Nivel;
}

// La ruta va en una variable para que el tipado no dependa de un módulo que este cambio crea
const RUTA = "../src/engine/provenance";
const modulo = async () => (await import(/* @vite-ignore */ RUTA)) as Modulo;

// ───────────── pack de prueba de la spec ─────────────
const campos: FieldDef[] = [
  { key: "cliente.nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
  { key: "cliente.rut", label: "RUT del cliente", type: "rut", aliases: ["RUT"] },
  { key: "precio", label: "Precio", type: "money", unit: "UF", decimals: 2, aliases: ["Precio"] },
  { key: "tasa", label: "Tasa", type: "percent", aliases: ["Tasa"] },
  { key: "tieneFiador", label: "¿Tiene fiador?", type: "boolean", aliases: ["Fiador"], defaultValue: "false" },
  { key: "fiador.rut", label: "RUT del fiador", type: "rut", aliases: ["RUT Fiador"], showIf: { key: "tieneFiador", equals: "true" } },
];

const pack: Pack = {
  id: "origen",
  name: "Pack de origen",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: ["orden", "resumen"].map((id) => ({ id, name: id, keywords: [id] })),
  fields: campos,
  templates: [
    {
      id: "escritura",
      name: "Escritura de prueba",
      description: "Plantilla fija",
      category: "Escrituras",
      mode: "fixed",
      review: "required",
      fields: campos.map((f) => f.key),
      renderBlocks: () => [{ type: "paragraph", text: "Escritura de prueba" }] as never,
      fileName: () => "Escritura de prueba",
    },
  ],
};

// ───────────── documentos inventados ─────────────
type Fuente = [nombre: string, contenido: string | Buffer];

const ORDEN: Fuente = ["orden.txt", "[Página 1]\nRUT: 12.345.678-5\n\n[Página 2]\nPrecio: 2.400,00 UF\nTasa: 4,5%"];
const RESUMEN: Fuente = ["resumen.txt", "Nombre: Ana Prueba\nPrecio: 2.400,00 UF"];
const FIRMA_JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const FOTO: Fuente = ["foto.jpg", FIRMA_JPG];

/** Gateway doble: responde siempre los mismos datos */
const doble = (fields: unknown): LlmGateway => ({ provider: "doble", configured: true, chat: async () => JSON.stringify({ fields }) });

// ───────────── mundo ─────────────
const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function mundo(gateway: LlmGateway = new LocalGateway()) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "origen-confianza-"));
  carpetas.push(tmp);
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway, secret: "s", correo });
  await app.whenReady();
  await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" });
  const [admin] = await store.collection<any>("users").find({ email: "admin@prueba.test" });
  await store.collection<any>("users").update(admin.id, (u) => {
    u.correoVerificado = true;
  });
  const { session } = await app.login("admin@prueba.test", "secreta123");
  const jobs = store.paraEmpresa(admin.orgId as string).collection<any>("jobs");
  return { app, session: session as Session, jobs };
}

type Mundo = Awaited<ReturnType<typeof mundo>>;

async function operacion(m: Mundo, docs: Fuente[]): Promise<Job> {
  const job = await m.app.createJob(m.session, { templateId: "escritura", name: "Operación de prueba" });
  await m.app.addFiles(
    m.session,
    job.id,
    docs.map(([name, contenido]) => ({ name, data: Buffer.from(contenido) })),
  );
  await m.app.process(m.session, job.id);
  const t0 = Date.now();
  for (;;) {
    const j = await m.app.getJob(m.session, job.id);
    if (j.status === "pendiente_revision") return j;
    if (j.status === "error_extraccion" || Date.now() - t0 > 20_000) throw new Error(`no llegó a revisión (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 25));
  }
}

const dato = (j: Job, key: string) => j.fields[key] as Dato;

describe("RF-65 · origen y confianza por dato", () => {
  it("C1 · la página sale de la marca previa a la cita", async () => {
    const { pageOf } = await modulo();
    const T = "[Página 1]\nNombre: Ana\n\n[Página 2]\nPrecio: 2.400,00 UF";
    expect(pageOf(T, "Precio: 2.400,00 UF")).toBe(2);
    expect(pageOf(T, "precio:   2.400,00 uf")).toBe(2);
    expect(pageOf(T, "Nombre: Ana")).toBe(1);
    expect(pageOf(T, "Precio: 9.999,00 UF")).toBeUndefined();
    expect(pageOf(T, undefined)).toBeUndefined();
    expect(pageOf(T, "")).toBeUndefined();
    expect(pageOf("Precio: 2.400,00 UF", "Precio: 2.400,00 UF")).toBeUndefined();
  });

  it("C2 · formato válido e igualdad por tipo", async () => {
    const { validFormat, sameValue } = await modulo();
    const def = (type: FieldDef["type"]): FieldDef => ({ key: "x", label: "X", type, ...(type === "enum" ? { options: ["Soltero(a)", "Casado(a)"] } : {}) });
    const validos: Array<[FieldDef["type"], string]> = [
      ["rut", "12.345.678-5"],
      ["money", "2400.5"],
      ["percent", "4.5"],
      ["date", "2026-01-23"],
      ["enum", "Casado(a)"],
      ["boolean", "true"],
      ["text", "Ana Prueba"],
    ];
    for (const [type, value] of validos) expect(validFormat(def(type), value), `${type} ${value}`).toBe(true);
    const invalidos: Array<[FieldDef["type"], FieldValue]> = [
      ["rut", "12.345.678-9"],
      ["money", "2400 UF"],
      ["date", "fecha por definir"],
      ["enum", "Viudo"],
      ["boolean", "quizá"],
      ["text", "   "],
      ["text", null],
    ];
    for (const [type, value] of invalidos) expect(validFormat(def(type), value), `${type} ${value}`).toBe(false);

    expect(sameValue(def("rut"), "12.345.678-5", "12345678-5")).toBe(true);
    expect(sameValue(def("money"), "2400", "2400.00")).toBe(true);
    expect(sameValue(def("text"), "MARÍA  Pérez", "maria perez")).toBe(true);
    expect(sameValue(def("money"), "2400", "2450")).toBe(false);
    expect(sameValue(def("date"), "2026-01-23", "2026-01-24")).toBe(false);
  });

  it("C3 · el nivel cuenta las tres reglas", async () => {
    const { readingLevel } = await modulo();
    for (const literal of [true, false])
      for (const validFormat of [true, false])
        for (const agreement of [true, false]) {
          const fallas = [literal, validFormat, agreement].filter((x) => !x).length;
          const esperado = fallas === 0 ? "alto" : fallas === 1 ? "medio" : "bajo";
          expect(readingLevel({ literal, validFormat, agreement }), `${literal} ${validFormat} ${agreement}`).toBe(esperado);
        }
  });

  it("C4 · cada dato leído guarda documento, página, fragmento y nivel", async () => {
    const job = await operacion(await mundo(), [ORDEN, RESUMEN]);
    expect(dato(job, "precio")).toMatchObject({ value: "2400", origin: "heuristic", sourceName: "orden.txt", quote: "Precio: 2.400,00 UF", page: 2, level: "alto" });
    expect(dato(job, "cliente.rut")).toMatchObject({ page: 1, level: "alto" });
    expect(dato(job, "cliente.nombre")).toMatchObject({ sourceName: "resumen.txt", level: "alto" });
    expect(dato(job, "cliente.nombre").page).toBeUndefined();
    expect(dato(job, "tieneFiador").origin).toBe("default");
    // barrido: solo un dato leído con valor tiene nivel o página
    for (const [key, st] of Object.entries(job.fields) as Array<[string, Dato]>) {
      const leido = (st.origin === "ai" || st.origin === "heuristic") && st.value !== null;
      if (leido) expect(st.level, key).toBeDefined();
      else {
        expect(st.level, key).toBeUndefined();
        expect(st.page, key).toBeUndefined();
      }
    }
  }, 30_000);

  it("C5 · un desacuerdo entre documentos baja a medio", async () => {
    const job = await operacion(await mundo(), [ORDEN, ["resumen.txt", "Nombre: Ana Prueba\nPrecio: 2.450,00 UF"]]);
    expect(dato(job, "precio")).toMatchObject({ value: "2400", sourceName: "orden.txt", page: 2, level: "medio" });
  }, 30_000);

  it("C6 · formato inválido y desacuerdo dan bajo", async () => {
    const orden: Fuente = ["orden.txt", "[Página 1]\nRUT: 12.345.678-9"];
    const a = await operacion(await mundo(), [orden, ["resumen.txt", "RUT: 11.111.111-1"]]);
    expect(dato(a, "cliente.rut")).toMatchObject({ value: "12.345.678-9", level: "bajo", requiresConfirmation: true });
    const b = await operacion(await mundo(), [orden]);
    expect(dato(b, "cliente.rut")).toMatchObject({ value: "12.345.678-9", level: "medio" });
  }, 30_000);

  it("C7 · lectura con IA: página, nivel y la imagen como documento", async () => {
    const gateway = doble({
      precio: { value: "2.400,00", source: "orden.txt", quote: "Precio: 2.400,00 UF", confidence: 0.9 },
      "cliente.nombre": { value: "Ana Prueba", source: "orden.txt", quote: "Nombre: Ana Inventada", confidence: 0.9 },
      "cliente.rut": { value: "12.345.678-5", source: "foto.jpg", quote: "RUT 12.345.678-5", confidence: 0.8 },
    });
    const job = await operacion(await mundo(gateway), [["orden.txt", "[Página 1]\nNombre: Ana Prueba\n\n[Página 2]\nPrecio: 2.400,00 UF"], FOTO]);
    expect(dato(job, "precio")).toMatchObject({ origin: "ai", page: 2, level: "alto" });
    expect(dato(job, "cliente.nombre").level).toBe("medio");
    expect(dato(job, "cliente.nombre").page).toBeUndefined();
    const foto = job.files.find((f) => f.name === "foto.jpg")!;
    expect(dato(job, "cliente.rut")).toMatchObject({ sourceFileId: foto.id, page: 1, level: "medio" });
  }, 30_000);

  it("C8 · los datos guardados abren sin migración", async () => {
    const m = await mundo();
    const leida = await operacion(m, [ORDEN, RESUMEN]);
    // gemelo de presencia: la lectura de hoy sí trae nivel; luego se deja como un registro anterior a RF-65
    expect(dato(leida, "precio").level).toBe("alto");
    await m.jobs.update(leida.id, (x) => {
      for (const st of Object.values(x.fields) as Dato[]) {
        delete st.level;
        delete st.page;
      }
      x.fields.precio.requiresConfirmation = false;
    });
    const sinNivel = (j: Job) => {
      for (const [key, st] of Object.entries(j.fields) as Array<[string, Dato]>) {
        expect(st.level, key).toBeUndefined();
        expect(st.page, key).toBeUndefined();
      }
      expect(j.fields.precio.requiresConfirmation).toBe(false);
    };
    sinNivel(await m.app.getJob(m.session, leida.id));
    const revisada = await m.app.reviewFields(m.session, leida.id, { tasa: { value: "5" } });
    expect(revisada.fields.tasa.value).toBe("5");
    sinNivel(revisada);
  }, 30_000);

  it("C16 · un dato de nivel bajo exige confirmación aunque su confidence sea 0.7 o más", async () => {
    const gateway = doble({
      precio: { value: "2.400,00", source: "orden.txt", quote: "Precio: 2.400,00 UF", confidence: 0.9 },
      "cliente.rut": { value: "12.345.678-9", source: "foto.jpg", quote: "RUT 12.345.678-9", confidence: 0.7 },
      "fiador.rut": { value: "12.345.678-9", source: "foto.jpg", quote: "RUT Fiador 12.345.678-9", confidence: 0.9 },
    });
    const m = await mundo(gateway);
    const job = await operacion(m, [["orden.txt", "[Página 1]\nPrecio: 2.400,00 UF"], FOTO]);
    expect(dato(job, "cliente.rut").confidence).toBe(0.7);
    expect(dato(job, "cliente.rut")).toMatchObject({ level: "bajo", requiresConfirmation: true, confirmed: false });
    expect(dato(job, "precio")).toMatchObject({ level: "alto", requiresConfirmation: false });
    expect(dato(job, "fiador.rut")).toMatchObject({ level: "bajo", requiresConfirmation: false });
    const { unconfirmed } = m.app.pendingApproval(job);
    expect(unconfirmed).toContain("RUT del cliente");
    expect(unconfirmed).not.toContain("Precio");
    expect(unconfirmed).not.toContain("RUT del fiador");
  }, 30_000);
});
