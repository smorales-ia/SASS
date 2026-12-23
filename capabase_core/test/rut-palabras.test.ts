/**
 * RF-60 · C9: `{<campo rut>_palabras}` en los datos de una plantilla. Datos inventados; función pura, sin red ni base.
 */
import { describe, expect, it } from "vitest";
import { buildTemplateData } from "../src/engine/data";
import type { FieldDef, Job, RenderContext } from "../src/types";

const campo: FieldDef = { key: "persona.rut", label: "RUT de la persona", type: "rut" };

function datos(valor: string | null) {
  const job = {
    id: "trabajo_prueba",
    name: "Trabajo de prueba",
    templateId: "plantilla",
    fields: { "persona.rut": { value: valor, origin: "user", confidence: 1, requiresConfirmation: false, confirmed: true, history: [] } },
  } as unknown as Job;
  const ctx: RenderContext = { job, fields: [campo], catalogs: {}, now: new Date("2026-12-23T12:00:00Z") };
  return buildTemplateData(job, [campo], ctx).persona as { rut: unknown; rut_palabras: unknown };
}

describe("RF-60 · RUT en palabras", () => {
  it("C9 · RUT en palabras", () => {
    const casos: Array<[string | null, string | null, string | null]> = [
      ["11.111.111-1", "once millones ciento once mil ciento once guion uno", "11.111.111-1"],
      ["10.000.030-K", "diez millones treinta guion k", "10.000.030-K"],
      [null, null, null],
      ["11.111.111-2", null, "11.111.111-2"],
    ];
    for (const [valor, palabras, formateado] of casos) {
      const persona = datos(valor);
      expect(persona.rut, `rut de ${valor}`).toBe(formateado);
      expect(persona.rut_palabras, `palabras de ${valor}`).toBe(palabras);
    }
  });
});
