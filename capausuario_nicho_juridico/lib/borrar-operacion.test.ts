/**
 * #64 · RF-56 (respuesta P1) · el texto del diálogo de borrar una operación. Sin red. Datos inventados.
 */
import { describe, expect, it } from "vitest";
import { descripcionBorrarOperacion } from "./borrar-operacion";

// #66 RF-75 · C22: el texto cuenta lo que la baja borra
const BASE =
  "Se borran de la app sus insumos, datos revisados, versiones, cotejos, correos asociados y enlaces de seguimiento, y los archivos que la app guardó en su carpeta. Esta acción no se puede deshacer.";

describe("RF-56 · diálogo de borrar", () => {
  it("C19 · el diálogo avisa el cupo solo si la operación se procesó", () => {
    expect(descripcionBorrarOperacion({ startedAt: "2026-12-15T15:00:00.000Z" })).toBe(`${BASE} Borrarla no devuelve el cupo del mes.`);
    expect(descripcionBorrarOperacion({})).toBe(BASE);
  });
});
