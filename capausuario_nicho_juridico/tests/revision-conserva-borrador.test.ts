/**
 * Tarea 93 · C22: si guardar un dato falla, el borrador queda en el campo y el error se ve en la fila. El nicho no tiene
 * DOM de prueba (sería una dependencia nueva): se comprueba la fuente.
 */
import { describe, expect, it } from "vitest";
import path from "node:path";
import { readFileSync } from "node:fs";

const fuente = (ruta: string) => readFileSync(path.join(__dirname, "..", ruta), "utf8");

/** El `<div … id={descId} …>` completo, contando sus `div` anidados */
function bloqueDescripcion(src: string): string {
  const id = src.indexOf("id={descId}");
  expect(id, "el elemento con id={descId}").toBeGreaterThan(-1);
  const desde = src.lastIndexOf("<div", id);
  let abiertos = 0;
  for (const m of src.slice(desde).matchAll(/<div\b[^>]*?(\/?)>|<\/div>/g)) {
    if (m[0] === "</div>") abiertos--;
    else if (m[1] !== "/") abiertos++;
    if (abiertos === 0) return src.slice(desde, desde + m.index! + m[0].length);
  }
  throw new Error("el elemento con id={descId} no cierra");
}

describe("revisión y datos del informe", () => {
  it("C22 · un error al guardar deja el borrador y el mensaje en la fila del dato", () => {
    const fila = fuente("components/review/field-row.tsx");
    const props = /export interface FieldRowProps \{[\s\S]*?\n\}/.exec(fila)?.[0] ?? "";
    expect(props).toMatch(/\bsaveError\?: string/);
    expect(bloqueDescripcion(fila)).toMatch(/\bsaveError\b/);

    const revision = fuente("app/(app)/operaciones/[id]/revision/page.tsx");
    const informe = fuente("app/(app)/operaciones/[id]/informe-final/page.tsx");
    for (const [nombre, src] of [["revision", revision], ["informe-final", informe]] as const) {
      expect(src, nombre).toMatch(/<FieldRow\b[\s\S]*?\bsaveError=/);
      expect(src, nombre).toContain("api.reviewFields(");
      expect(src, nombre).not.toContain(".finally(() => after?.())");
    }
    expect(revision).toContain("Guardando…");
    expect(revision).toContain("Aprobando…");
  });
});
