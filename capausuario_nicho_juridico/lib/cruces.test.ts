/**
 * RF-64 · lógica y textos de la sección de cruces de la revisión (C17 y C18). Datos inventados (RN-12); sin red.
 */
import { describe, expect, it } from "vitest";
import type { Job } from "@capabase/core/client";
import { shownValue, toEditable, toSubmit, type PackField } from "./field-values";
import { pack } from "./pack";

interface Modulo {
  diferenciasPendientes: (job: Job, campos: PackField[]) => unknown;
  valorParaGuardar: (campo: PackField, valor: string) => string | null;
  insumosDeOtraPersona: (job: Job) => unknown;
  TEXTOS_CRUCES: Record<string, string>;
}

// La ruta va en una variable para que el tipado no dependa de un módulo que este cambio crea
const RUTA = "./cruces";
const modulo = async () => (await import(/* @vite-ignore */ RUTA)) as Modulo;

const campo = (key: string) => pack.fields.find((f) => f.key === key)! as PackField;
const lectura = (value: string, fileName: string) => ({ value, fileId: `fil_${fileName}`, fileName, quote: `cita inventada ${value}` });

describe("RF-64 · sección de cruces", () => {
  it("C17 · agrupa los valores de cada diferencia sin elegir", async () => {
    const { diferenciasPendientes, valorParaGuardar } = await modulo();
    const job = {
      crossChecks: [
        { field: "precio", values: [lectura("2400", "ODE.xlsx"), lectura("2450", "Hoja.pdf"), lectura("2400", "Resolución.pdf")] },
        { field: "credito.plazo", values: [lectura("240", "ODE.xlsx"), lectura("300", "Hoja.pdf")], chosen: { value: "240", by: "ana@example.com", at: "2026-12-23T12:00:00.000Z" } },
      ],
    } as unknown as Job;
    const precio = campo("precio");
    expect(diferenciasPendientes(job, pack.fields as PackField[])).toEqual([
      {
        campo: "precio",
        etiqueta: "Precio de compraventa",
        opciones: [
          { valor: "2400", mostrado: shownValue(precio, "2400"), archivos: ["ODE.xlsx", "Resolución.pdf"] },
          { valor: "2450", mostrado: shownValue(precio, "2450"), archivos: ["Hoja.pdf"] },
        ],
      },
    ]);
    const casos: Array<[string, string]> = [
      ["precio", "2400"],
      ["credito.tasa", "0.5"],
      ["comprador.rut", "12.345.678-5"],
    ];
    for (const [key, valor] of casos) expect(valorParaGuardar(campo(key), valor), key).toBe(toSubmit(campo(key), toEditable(campo(key), valor)));
    expect(valorParaGuardar(campo("credito.tasa"), "0.5")).toMatch(/%$/);
  });

  it("C18 · insumos de otra persona y textos de la sección", async () => {
    const { insumosDeOtraPersona, TEXTOS_CRUCES } = await modulo();
    const job = {
      issues: [
        { level: "error", code: "cruce", field: "precio", message: "…" },
        { level: "error", code: "otra-persona", fileId: "fil_2", message: "…" },
      ],
      files: [
        { id: "fil_1", name: "ode.pdf", identityValue: "12.345.678-5" },
        { id: "fil_2", name: "certificado.pdf", identityValue: "11.111.111-1" },
      ],
    } as unknown as Job;
    expect(insumosDeOtraPersona(job)).toEqual([{ fileId: "fil_2", archivo: "certificado.pdf", rut: "11.111.111-1" }]);
    expect(TEXTOS_CRUCES).toEqual({
      tituloDiferencias: "Diferencias entre documentos",
      ayudaDiferencias: "Los documentos no dicen lo mismo. Elige el valor que corresponde para cada dato.",
      usar: "Usar este valor",
      usando: "Guardando…",
      tituloOtraPersona: "Insumos de otra persona",
      ayudaOtraPersona: "Quítalos en Insumos o confirma que corresponden, con el motivo.",
      irInsumos: "Ir a los insumos",
      confirmarAbrir: "Confirmar que corresponde",
      dialogoTitulo: "Confirmar que el archivo corresponde",
      motivo: "Motivo",
      confirmar: "Confirmar",
      confirmando: "Confirmando…",
      cancelar: "Cancelar",
    });
  });
});
