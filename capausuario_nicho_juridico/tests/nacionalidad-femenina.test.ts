/**
 * La escritura dice «de nacionalidad {…}»: el gentilicio va siempre en femenino (tarea #95). Los campos de nacionalidad
 * que sumó #96 (mandatario, representantes de la vendedora y del acreedor, estos dos desde un mantenedor) quedaron sin
 * esa equivalencia y una escritura podía decir «de nacionalidad chileno». Sin red ni IA.
 */
import { describe, expect, it } from "vitest";
import { normalizeValue } from "@capabase/core";
import { pack } from "../lib/pack";

const deNacionalidad = pack.fields.filter((f) => /nacionalidad$/i.test(f.key));
const campo = (key: string) => pack.fields.find((f) => f.key === key)!;

describe("nacionalidad en femenino en toda persona de la escritura", () => {
  it("hay campos de nacionalidad para revisar, entre ellos los de #96", () => {
    const claves = deNacionalidad.map((f) => f.key);
    for (const k of [
      "comprador.nacionalidad",
      "comprador2.nacionalidad",
      "fiador.nacionalidad",
      "mandatario.nacionalidad",
      "mutuaria.representanteNacionalidad",
      "proyecto.representanteVendedorNacionalidad",
      "proyecto.representanteVendedor2Nacionalidad",
    ]) expect(claves).toContain(k);
  });

  it.each(deNacionalidad.map((f) => [f.key]))("%s pasa «Chileno» y «venezolano» a femenino", (key) => {
    const f = campo(key);
    expect(normalizeValue(f, "Chileno")).toBe("chilena");
    expect(normalizeValue(f, " venezolano ")).toBe("venezolana");
  });

  it("lo que ya viene en femenino o no tiene equivalencia queda como está", () => {
    const f = campo("mandatario.nacionalidad");
    expect(normalizeValue(f, "chilena")).toBe("chilena");
    expect(normalizeValue(f, "peruana")).toBe("peruana");
  });
});
