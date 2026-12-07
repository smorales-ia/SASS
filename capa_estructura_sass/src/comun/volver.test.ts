/**
 * RF-35 · C14: `destinoTrasEntrar` solo acepta rutas relativas del mismo sitio; lo demás se ignora y va al inicio.
 */
import { describe, expect, it } from "vitest";
import { destinoTrasEntrar } from "./volver";

describe("RF-35 · volver", () => {
  it("C14 · solo vuelve a rutas del mismo sitio", () => {
    const inicio = "/inicio-prueba";
    const validos = ["/avisos", "/configuracion/plan?pago=confirmando"];
    for (const v of validos) expect(destinoTrasEntrar(v, inicio), String(v)).toBe(v);

    const invalidos: unknown[] = [
      undefined,
      null,
      "",
      ["/avisos"],
      "avisos",
      "https://otro.ejemplo/x",
      "//otro.ejemplo/x",
      "/\\otro.ejemplo",
      "/\t/otro.ejemplo",
      "javascript:alert(1)",
    ];
    for (const v of invalidos) {
      expect(destinoTrasEntrar(v as never, inicio), JSON.stringify(v) ?? "undefined").toBe(inicio);
    }
  });
});
