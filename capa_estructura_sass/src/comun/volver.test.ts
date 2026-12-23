/**
 * RF-35 · C14: `destinoTrasEntrar` solo acepta rutas relativas del mismo sitio; lo demás se ignora y va al inicio.
 */
import { describe, expect, it } from "vitest";
import { destinoTrasEntrar, entradaPorInactividad } from "./volver";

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

describe("RF-52 · cierre por inactividad", () => {
  it("C11 · entrada por inactividad", () => {
    expect(entradaPorInactividad("sesion_inactiva", "/operaciones/abc?paso=2")).toBe(
      "/entrar?volver=%2Foperaciones%2Fabc%3Fpaso%3D2&motivo=inactividad",
    );
    expect(entradaPorInactividad("sesion_inactiva", "//otro.ejemplo/x")).toBe("/entrar?motivo=inactividad");
    expect(entradaPorInactividad(undefined, "/avisos")).toBeNull();
    expect(entradaPorInactividad("otro", "/avisos")).toBeNull();
  });
});
