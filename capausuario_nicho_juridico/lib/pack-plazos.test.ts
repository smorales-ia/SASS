/** Tarea 66 · bloque 4 · RF-72 · tipos de plazo que declara el nicho jurídico (C23). */
import { describe, expect, it } from "vitest";
import { pack } from "./pack";

describe("RF-72 · plazos del nicho jurídico", () => {
  it("C23 · tipos de plazo del nicho jurídico", () => {
    const plazos = (pack as unknown as { plazos?: { tipos: Array<{ id: string; nombre: string }>; enlace: string } }).plazos;
    expect(plazos?.tipos.map((t) => t.nombre)).toEqual(["Certificados del Conservador", "Resolución del subsidio", "Personerías"]);
    const ids = plazos!.tipos.map((t) => t.id);
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(3);
    expect(plazos!.enlace).toBe("/inicio");
  });
});
