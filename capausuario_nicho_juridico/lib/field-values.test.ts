/**
 * Tarea #95 · `toEditable` respeta `keepDecimals`: la revisión muestra el dividendo con los ceros a la derecha con que se
 * guardó, y «Usar este valor» de un cruce lo vuelve a guardar igual (ADR-010). Datos inventados (RN-12); sin red.
 */
import { describe, expect, it } from "vitest";
import { toEditable, type PackField } from "./field-values";
import { valorParaGuardar } from "./cruces";
import { pack } from "./pack";

const campo = (key: string) => pack.fields.find((f) => f.key === key)! as PackField;

describe("tarea #95 · toEditable con keepDecimals", () => {
  it("el dividendo del pack se ve con todos sus ceros", () => {
    const dividendo = campo("credito.dividendo");
    expect(dividendo.keepDecimals).toBe(true);
    expect(toEditable(dividendo, "10.02566400")).toBe("10,02566400");
    expect(toEditable(campo("credito.ultimoDividendo"), "9.50000000")).toBe("9,50000000");
  });

  it("«Usar este valor» de un cruce conserva los ceros del dividendo", () => {
    expect(valorParaGuardar(campo("credito.dividendo"), "10.02566400")).toBe("10,02566400");
  });

  it("sin keepDecimals un monto se ve como hoy", () => {
    const sinCeros = { ...campo("credito.dividendo"), keepDecimals: undefined } as PackField;
    expect(toEditable(sinCeros, "10.02566400")).toBe("10,025664");
    expect(valorParaGuardar(sinCeros, "10.02566400")).toBe("10,025664");
    const monto = campo("credito.monto");
    expect(monto.keepDecimals).toBeUndefined();
    expect(toEditable(monto, "1500.5000")).toBe(toEditable(monto, "1500.5"));
  });

  it("un porcentaje no cambia", () => {
    const tasa = campo("credito.tasa");
    expect(toEditable(tasa, "4.5")).toBe(toEditable({ ...tasa, keepDecimals: true } as PackField, "4.5"));
  });
});
