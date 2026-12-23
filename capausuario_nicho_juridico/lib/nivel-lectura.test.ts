/**
 * RF-65 · nivel, página y fragmento de cada dato en la revisión (C9 a C13). Datos inventados (RN-12); sin red.
 */
import { describe, expect, it } from "vitest";
import type { FieldState, Job } from "@capabase/core/client";
import type { PackField } from "./field-values";

type Nivel = "alto" | "medio" | "bajo";
interface Modulo {
  nivelDe: (state: FieldState | undefined) => Nivel | undefined;
  ordenarPorNivel: (campos: PackField[], job: Job) => PackField[];
  rangoDeCita: (text: string, quote: string | undefined, page: number | undefined) => [number, number] | null;
  enlaceOriginal: (url: string, nombre: string, page: number | undefined) => string;
  esImagen: (nombre: string) => boolean;
  TEXTOS_NIVEL: Record<Nivel, string>;
  etiquetaPagina: (page: number) => string;
  textoImagen: (nombre: string) => string;
}

// La ruta va en una variable para que el tipado no dependa de un módulo que este cambio crea
const RUTA = "./nivel-lectura";
const modulo = async () => (await import(/* @vite-ignore */ RUTA)) as Modulo;

const estado = (parcial: Partial<FieldState> & { level?: Nivel }) =>
  ({ confidence: 0.9, requiresConfirmation: false, confirmed: false, history: [], ...parcial }) as FieldState;

describe("RF-65 · nivel de lectura en la revisión", () => {
  it("C9 · solo un dato leído tiene nivel", async () => {
    const { nivelDe } = await modulo();
    expect(nivelDe(estado({ origin: "heuristic", value: "2400", level: "bajo" }))).toBe("bajo");
    expect(nivelDe(estado({ origin: "ai", value: "2400", level: "alto" }))).toBe("alto");
    expect(nivelDe(estado({ origin: "user", value: "2400", level: "bajo" }))).toBeUndefined();
    expect(nivelDe(estado({ origin: "ai", value: null, level: "bajo" }))).toBeUndefined();
    expect(nivelDe(estado({ origin: "heuristic", value: "2400" }))).toBeUndefined();
    expect(nivelDe(undefined)).toBeUndefined();
  });

  it("C10 · la revisión ordena primero los de nivel bajo", async () => {
    const { ordenarPorNivel } = await modulo();
    const claves = ["a", "b", "c", "d", "e"];
    const campos = claves.map((key) => ({ key, label: key, type: "text" }) as PackField);
    const job = {
      fields: {
        a: estado({ origin: "heuristic", value: "1", level: "alto" }),
        b: estado({ origin: "catalog", value: "1" }),
        c: estado({ origin: "heuristic", value: "1", level: "bajo" }),
        d: estado({ origin: "ai", value: "1", level: "medio" }),
        e: estado({ origin: "ai", value: "1", level: "bajo" }),
      },
    } as unknown as Job;
    expect(ordenarPorNivel(campos, job).map((f) => f.key)).toEqual(["c", "e", "d", "a", "b"]);
    expect(campos.map((f) => f.key)).toEqual(claves);

    const sinNivel = { fields: Object.fromEntries(claves.map((k) => [k, estado({ origin: "heuristic", value: "1" })])) } as unknown as Job;
    expect(ordenarPorNivel(campos, sinNivel).map((f) => f.key)).toEqual(claves);
    expect(campos.map((f) => f.key)).toEqual(claves);
  });

  it("C11 · el fragmento se resalta en su página", async () => {
    const { rangoDeCita } = await modulo();
    const T = "[Página 1]\nPrecio: 2.400,00 UF\n\n[Página 2]\nPrecio: 2.400,00 UF";
    const q = "Precio: 2.400,00 UF";
    const primero = [T.indexOf("Precio"), T.indexOf("Precio") + 19];
    expect(rangoDeCita(T, q, 2)).toEqual([T.lastIndexOf("Precio"), T.lastIndexOf("Precio") + 19]);
    expect(rangoDeCita(T, q, undefined)).toEqual(primero);
    expect(rangoDeCita(T, q, 3)).toEqual(primero);
    expect(rangoDeCita(T, "precio:\n  2.400,00   uf", undefined)).toEqual(primero);
    expect(rangoDeCita(T, "Precio: 9.999,00 UF", 2)).toBeNull();
    expect(rangoDeCita(T, undefined, 2)).toBeNull();
  });

  it("C12 · el original abre en la página y la imagen se reconoce", async () => {
    const { enlaceOriginal, esImagen } = await modulo();
    const u = "/api/jobs/job_1/files/fil_1";
    expect(enlaceOriginal(u, "orden.pdf", 2)).toBe(`${u}#page=2`);
    expect(enlaceOriginal(u, "ORDEN.PDF", 2)).toBe(`${u}#page=2`);
    expect(enlaceOriginal(u, "orden.docx", 2)).toBe(u);
    expect(enlaceOriginal(u, "orden.pdf", undefined)).toBe(u);
    for (const nombre of ["foto.jpg", "foto.JPEG", "foto.png", "foto.webp"]) expect(esImagen(nombre), nombre).toBe(true);
    for (const nombre of ["orden.pdf", "orden.txt"]) expect(esImagen(nombre), nombre).toBe(false);
  });

  it("C13 · textos del nivel, la página y la imagen", async () => {
    const { TEXTOS_NIVEL, etiquetaPagina, textoImagen } = await modulo();
    expect(TEXTOS_NIVEL).toEqual({ alto: "Nivel alto", medio: "Nivel medio", bajo: "Nivel bajo" });
    expect(etiquetaPagina(2)).toBe("Página 2");
    expect(textoImagen("foto.jpg")).toBe("Imagen de foto.jpg");
  });
});
