/** Tarea 66 · bloque 3 · RF-69 · textos de la pantalla «Por asociar» (C28). */
import { describe, expect, it } from "vitest";
import { textoAsociando, textoBotonAsociar, textoMotivo } from "./por-asociar";

describe("RF-69 · Por asociar", () => {
  it("C28 · textos de Por asociar", () => {
    expect(textoMotivo("sin_adjunto")).toBe("Llegó sin un borrador adjunto.");
    expect(textoMotivo("sin_coincidencia")).toBe("No encontramos la operación a la que corresponde.");
    expect(textoMotivo("varias")).toBe("Coincide con más de una operación.");
    expect(textoBotonAsociar(true)).toBe("Asociar y cotejar");
    expect(textoBotonAsociar(false)).toBe("Asociar");
    expect(textoAsociando(true)).toBe("Cotejando…");
    expect(textoAsociando(false)).toBe("Asociando…");
  });
});
