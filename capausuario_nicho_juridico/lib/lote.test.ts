/**
 * Tarea 65 · RF-66 · lógica del lote y de la propuesta en el formulario (C15 a C20). Funciones puras de `lib/lote.ts`,
 * con el SDK simulado y datos inventados (RN-12). El módulo se carga en cada caso: así cada uno falla por su cuenta.
 */
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@capabase/core/client";
import { pack } from "./pack";

/** Lo que las pantallas usan */
type Requires = Array<{ catalog: string; label: string; required?: boolean }>;
type Propuesta = { fileName: string; group: string | null; title: string | null; selections: Record<string, string>; unmatched?: "unreadable" | "missing" | "ambiguous" };
/** Una lectura es la propuesta del archivo o, si el servidor lo rechazó, su nombre y el mensaje */
type Lectura = Propuesta | { fileName: string; error: string };
type Grupo = { rut: string; nombre: string; selections: Record<string, string>; archivos: string[] };
type Catalogos = Record<string, Array<{ id: string }>>;
interface Api {
  createJob(input: { templateId: string; name: string; selections: Record<string, string> }): Promise<{ id: string }>;
  uploadFiles(id: string, files: File[]): Promise<{ rejected: Array<{ name: string; reason: string }> }>;
}
interface Lote {
  LIMITE_LOTE: number;
  agruparLote(lecturas: Lectura[]): { grupos: Grupo[]; sinAsociar: Array<{ archivo: string; motivo: string }> };
  grupoListo(grupo: Grupo, requires: Requires): boolean;
  puedeCrearLote(grupos: Grupo[], requires: Requires): boolean;
  textoExcesoLote(total: number): string;
  textoMotivo(motivo: "unreadable" | "missing" | "ambiguous"): string;
  textoBotonCrear(total: number): string;
  textoLeyendo(actual: number, total: number): string;
  textoResultadoLote(creadas: number, total: number): string;
  aplicarPropuesta(p: Propuesta, requires: Requires, catalogos: Catalogos): { name: string; selections: Record<string, string> };
  pendientesPropuesta(p: Propuesta, requires: Requires, catalogos: Catalogos): string[];
  textoPendientesPropuesta(pendientes: string[]): string | null;
  crearLote(entrada: { templateId: string; grupos: Grupo[]; archivos: Map<string, File>; api: Api }): Promise<{
    creadas: Array<{ rut: string; jobId: string; noSubidos: Array<{ archivo: string; motivo: string }> }>;
    error: string | null;
  }>;
}

const MODULO: string = "./lote";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Lote;

const requires = (pack.templates.find((t) => t.id === "escritura")?.requires ?? []) as Requires;

const FORMATO = "Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto.";
const SIN_RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const LIMITE_PLAN = "Llegaste al límite de 10 operaciones de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.";

const lectura = (fileName: string, group: string | null, title: string | null, selections: Record<string, string>, unmatched?: Propuesta["unmatched"]): Propuesta => ({
  fileName,
  group,
  title,
  selections,
  ...(unmatched ? { unmatched } : {}),
});

const LECTURAS: Lectura[] = [
  lectura("ode-a.xlsx", "11.111.111-1", "Persona Prueba Uno", { mutuarias: "m1", proyectos: "p1" }),
  lectura("hoja-b.pdf", "22.222.222-2", "Persona Prueba Dos", { mutuarias: "m1" }),
  lectura("resolucion-a.pdf", "11.111.111-1", null, { mutuarias: "m2" }),
  lectura("foto.jpg", null, null, {}, "unreadable"),
  { fileName: "raro.docx", error: FORMATO },
];

/** Los dos grupos de C15 ya con mutuaria y proyecto elegidos */
const grupos = (): Grupo[] => [
  { rut: "11.111.111-1", nombre: "Persona Prueba Uno", selections: { mutuarias: "m1", proyectos: "p1" }, archivos: ["ode-a.xlsx", "resolucion-a.pdf"] },
  { rut: "22.222.222-2", nombre: "Persona Prueba Dos", selections: { mutuarias: "m1", proyectos: "p1" }, archivos: ["hoja-b.pdf"] },
];

function apiSimulada() {
  const llamadas: unknown[][] = [];
  let n = 0;
  const createJob = vi.fn(async (input: Parameters<Api["createJob"]>[0]) => {
    llamadas.push(["createJob", input]);
    return { id: `job_${++n}` };
  });
  const uploadFiles = vi.fn(async (id: string, files: File[]): Promise<{ rejected: Array<{ name: string; reason: string }> }> => {
    llamadas.push(["uploadFiles", id, Array.from(files).map((f) => f.name)]);
    return { rejected: [] };
  });
  const archivos = new Map(["ode-a.xlsx", "resolucion-a.pdf", "hoja-b.pdf"].map((nombre) => [nombre, new File([`contenido de ${nombre}`], nombre)]));
  return { api: { createJob, uploadFiles }, createJob, uploadFiles, llamadas, archivos };
}

describe("RF-66 · lote y propuesta", () => {
  it("C15 · agrupa por RUT y deja a la vista lo que no asocia", async () => {
    const { agruparLote } = await cargar();
    const r = agruparLote(LECTURAS);
    expect(r.grupos).toEqual([
      { rut: "11.111.111-1", nombre: "Persona Prueba Uno", selections: { proyectos: "p1" }, archivos: ["ode-a.xlsx", "resolucion-a.pdf"] },
      { rut: "22.222.222-2", nombre: "Persona Prueba Dos", selections: { mutuarias: "m1" }, archivos: ["hoja-b.pdf"] },
    ]);
    expect(r.sinAsociar).toEqual([
      { archivo: "foto.jpg", motivo: "No pudimos leer este archivo." },
      { archivo: "raro.docx", motivo: FORMATO },
    ]);
  });

  it("C16 · hasta 30 grupos completos", async () => {
    const { LIMITE_LOTE, grupoListo, puedeCrearLote, textoExcesoLote } = await cargar();
    expect(LIMITE_LOTE).toBe(30);
    // RO-99: las dos primeras son las obligatorias; las opcionales van después
    expect(requires.slice(0, 2).map((r) => r.catalog)).toEqual(["mutuarias", "proyectos"]);
    const listo = grupos()[0];
    expect(grupoListo(listo, requires)).toBe(true);
    expect(grupoListo({ ...listo, nombre: "Al" }, requires)).toBe(true);
    expect(grupoListo({ ...listo, nombre: "A" }, requires)).toBe(false);
    expect(grupoListo({ ...listo, selections: { proyectos: "p1" } }, requires)).toBe(false);
    expect(grupoListo({ ...listo, selections: { mutuarias: "m1" } }, requires)).toBe(false);
    const varios = (n: number) => Array.from({ length: n }, (_, i) => ({ ...listo, rut: `rut-${i}` }));
    expect(puedeCrearLote([], requires)).toBe(false);
    expect(puedeCrearLote(varios(1), requires)).toBe(true);
    expect(puedeCrearLote(varios(30), requires)).toBe(true);
    expect(puedeCrearLote(varios(31), requires)).toBe(false);
    expect(puedeCrearLote([...varios(2), { ...listo, selections: {} }], requires)).toBe(false);
    expect(textoExcesoLote(31)).toBe("Puedes crear hasta 30 operaciones por lote y este trae 31 compradores. Empieza de nuevo con menos archivos.");
  });

  it("C17 · textos del lote", async () => {
    const { textoMotivo, textoBotonCrear, textoLeyendo, textoResultadoLote } = await cargar();
    expect(textoMotivo("unreadable")).toBe("No pudimos leer este archivo.");
    expect(textoMotivo("missing")).toBe("No encontramos el RUT del comprador.");
    expect(textoMotivo("ambiguous")).toBe("Trae más de un RUT de comprador y no sabemos a cuál corresponde.");
    expect(textoBotonCrear(1)).toBe("Crear 1 operación");
    expect(textoBotonCrear(3)).toBe("Crear 3 operaciones");
    expect(textoLeyendo(2, 5)).toBe("Leyendo 2 de 5 archivos…");
    expect(textoResultadoLote(3, 3)).toBe("Se crearon 3 operaciones.");
    expect(textoResultadoLote(1, 1)).toBe("Se creó 1 operación.");
    expect(textoResultadoLote(2, 5)).toBe("Se crearon 2 de 5 operaciones.");
    expect(textoResultadoLote(1, 5)).toBe("Se creó 1 de 5 operaciones.");
    expect(textoResultadoLote(0, 5)).toBe("No se creó ninguna operación.");
  });

  it("C18 · crea una a una y sube cada archivo a su operación", async () => {
    const { crearLote } = await cargar();
    const s = apiSimulada();
    const r = await crearLote({ templateId: "escritura", grupos: grupos(), archivos: s.archivos, api: s.api });
    expect(s.llamadas).toStrictEqual([
      ["createJob", { templateId: "escritura", name: "Persona Prueba Uno", selections: { mutuarias: "m1", proyectos: "p1" } }],
      ["uploadFiles", "job_1", ["ode-a.xlsx"]],
      ["uploadFiles", "job_1", ["resolucion-a.pdf"]],
      ["createJob", { templateId: "escritura", name: "Persona Prueba Dos", selections: { mutuarias: "m1", proyectos: "p1" } }],
      ["uploadFiles", "job_2", ["hoja-b.pdf"]],
    ]);
    expect(Array.from(s.uploadFiles.mock.calls[0][1])[0]).toBe(s.archivos.get("ode-a.xlsx"));
    expect(r).toEqual({
      creadas: [
        { rut: "11.111.111-1", jobId: "job_1", noSubidos: [] },
        { rut: "22.222.222-2", jobId: "job_2", noSubidos: [] },
      ],
      error: null,
    });
  });

  it("C19 · se detiene en el primer error y dice qué quedó sin subir", async () => {
    const { crearLote } = await cargar();
    const correr = (s: ReturnType<typeof apiSimulada>) => crearLote({ templateId: "escritura", grupos: grupos(), archivos: s.archivos, api: s.api });

    // (a) el segundo createJob rechaza
    const a = apiSimulada();
    a.createJob.mockImplementationOnce(async () => ({ id: "job_1" })).mockImplementationOnce(async () => {
      throw new ApiError(402, LIMITE_PLAN);
    });
    expect(await correr(a)).toEqual({ creadas: [{ rut: "11.111.111-1", jobId: "job_1", noSubidos: [] }], error: LIMITE_PLAN });
    expect(a.createJob).toHaveBeenCalledTimes(2);
    expect(a.uploadFiles.mock.calls.map((c) => c[0])).toEqual(["job_1", "job_1"]);

    // (b) un archivo rechazado no detiene el lote
    const b = apiSimulada();
    b.uploadFiles.mockImplementation(async (_id, files) => ({
      rejected: Array.from(files)
        .filter((f) => f.name === "resolucion-a.pdf")
        .map((f) => ({ name: f.name, reason: "Motivo de prueba" })),
    }));
    expect(await correr(b)).toEqual({
      creadas: [
        { rut: "11.111.111-1", jobId: "job_1", noSubidos: [{ archivo: "resolucion-a.pdf", motivo: "Motivo de prueba" }] },
        { rut: "22.222.222-2", jobId: "job_2", noSubidos: [] },
      ],
      error: null,
    });
    expect(b.uploadFiles).toHaveBeenCalledTimes(3);

    // (c) se cae la conexión al subir el primer archivo
    const c = apiSimulada();
    c.uploadFiles.mockImplementation(async () => {
      throw new ApiError(0, SIN_RED);
    });
    expect(await correr(c)).toEqual({
      creadas: [
        {
          rut: "11.111.111-1",
          jobId: "job_1",
          noSubidos: [
            { archivo: "ode-a.xlsx", motivo: SIN_RED },
            { archivo: "resolucion-a.pdf", motivo: SIN_RED },
          ],
        },
      ],
      error: SIN_RED,
    });
    expect(c.createJob).toHaveBeenCalledTimes(1);
    expect(c.uploadFiles).toHaveBeenCalledTimes(1);
  });

  it("C20 · la propuesta de la ODE en el formulario", async () => {
    const { aplicarPropuesta, pendientesPropuesta, textoPendientesPropuesta } = await cargar();
    const catalogos: Catalogos = { mutuarias: [{ id: "m1" }], proyectos: [{ id: "p1" }] };
    const propuesta = lectura("ODE prueba.xlsx", "12.345.678-5", "Persona Prueba", { mutuarias: "m1", proyectos: "p9" });
    expect(aplicarPropuesta(propuesta, requires, catalogos)).toEqual({ name: "Persona Prueba", selections: { mutuarias: "m1" } });
    expect(pendientesPropuesta(propuesta, requires, catalogos)).toEqual(["Proyecto"]);
    const vacia = lectura("ODE prueba.xlsx", "12.345.678-5", null, {});
    expect(pendientesPropuesta(vacia, requires, catalogos)).toEqual(["Nombre del comprador", "Mutuaria", "Proyecto"]);
    expect(textoPendientesPropuesta(["Proyecto"])).toBe("Completa a mano lo que no encontramos en la ODE: Proyecto.");
    expect(textoPendientesPropuesta(["Nombre del comprador", "Mutuaria", "Proyecto"])).toBe("Completa a mano lo que no encontramos en la ODE: Nombre del comprador, Mutuaria y Proyecto.");
    expect(textoPendientesPropuesta([])).toBeNull();
  });
});

describe("Tarea 96 · mantenedores opcionales", () => {
  it("C17 · lo opcional no falta", async () => {
    const { mantenedoresFaltantes, pendientesPropuesta } = (await import(/* @vite-ignore */ MODULO)) as Lote & {
      mantenedoresFaltantes(requires: Requires, catalogos: Catalogos | undefined): Requires;
    };
    const conOpcional: Requires = [
      { catalog: "mutuarias", label: "Mutuaria" },
      { catalog: "bancos-alzantes", label: "Banco alzante", required: false },
    ];
    const catalogos: Catalogos = { mutuarias: [{ id: "m1" }], "bancos-alzantes": [] };
    const propuesta = lectura("ODE prueba.xlsx", "12.345.678-5", "Persona Prueba", { mutuarias: "m1" });
    expect(mantenedoresFaltantes(conOpcional, catalogos)).toEqual([]);
    expect(pendientesPropuesta(propuesta, conOpcional, catalogos)).toEqual([]);

    const sinMutuaria: Catalogos = { mutuarias: [], "bancos-alzantes": [] };
    expect(mantenedoresFaltantes(conOpcional, sinMutuaria)).toEqual([conOpcional[0]]);
    expect(pendientesPropuesta(propuesta, conOpcional, sinMutuaria)).toEqual(["Mutuaria"]);
  });
});
