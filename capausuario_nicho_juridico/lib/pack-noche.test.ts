/**
 * Tarea 67 · bloque 4 · RF-80 · `pack.missingInputs` del nicho jurídico (C18). Datos inventados (RN-12).
 * `catalogos` va como `RenderContext.catalogs`: `{ <catálogo>: datos del ítem elegido }`.
 */
import { describe, expect, it } from "vitest";
import { pack } from "./pack";

type Faltantes = (job: unknown, catalogos: Record<string, Record<string, string> | undefined>) => string[];
const nombreDe = (id: string) => pack.documentTypes.find((t) => t.id === id)!.name;
const operacion = (archivos: Array<{ name: string; documentType?: string }>, selections: Record<string, string>) => ({
  id: "job_prueba",
  templateId: "escritura",
  name: "Cliente Prueba",
  selections,
  files: archivos,
  fields: {},
});

describe("RF-80 · pack jurídico", () => {
  it("C18 · insumos exigidos que faltan", () => {
    const faltan = (pack as unknown as { missingInputs?: Faltantes }).missingInputs;
    expect(faltan, "el pack declara missingInputs").toBeTypeOf("function");
    const mutuarias = { nombre: "Mutuaria Prueba", insumosExigidos: "ode,hoja-resumen" };
    const conOde = operacion([{ name: "ode.pdf", documentType: "ode" }], { mutuarias: "cat_prueba" });

    expect(faltan!(conOde, { mutuarias })).toEqual([nombreDe("hoja-resumen")]);
    expect(faltan!(operacion([], {}), {})).toEqual([nombreDe("ode")]);
    // gemelo: con todo lo exigido no falta nada
    const completa = operacion([{ name: "ode.pdf", documentType: "ode" }, { name: "hoja.pdf", documentType: "hoja-resumen" }], { mutuarias: "cat_prueba" });
    expect(faltan!(completa, { mutuarias })).toEqual([]);
  });
});
