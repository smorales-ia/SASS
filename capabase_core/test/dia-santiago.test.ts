/**
 * RF-28 (tarea 63, bloque 1) · el día de America/Santiago se calcula en un solo lugar: `util/chile.ts`.
 * C3, C4 y C9 se miden con comandos (ver `.fabrica/tareas/63/02-pruebas.md`).
 */
import { describe, expect, it } from "vitest";
import * as chile from "../src/util/chile";

type Instante = Date | string | number;
// `santiagoDay` y `santiagoDateTime` los crea esta tarea: se leen del módulo así para que cada caso mida su comportamiento.
const util = chile as unknown as {
  santiagoDay: (at: Instante) => string | null;
  santiagoDateTime: (at: Instante) => { dia: string; hora: string; minuto: string } | null;
};

describe("RF-28 · día de Santiago", () => {
  it("C1 · día de Santiago en verano e invierno", () => {
    expect(typeof util.santiagoDay, "util/chile.ts exporta santiagoDay").toBe("function");
    expect(util.santiagoDay(new Date("2026-11-21T02:30:00.000Z"))).toBe("2026-11-20");
    expect(util.santiagoDay("2026-11-21T03:00:00.000Z")).toBe("2026-11-21");
    expect(util.santiagoDay(new Date("2026-07-15T03:30:00.000Z"))).toBe("2026-07-14");
    expect(util.santiagoDay(Date.parse("2026-07-15T04:00:00.000Z"))).toBe("2026-07-15");
    expect(util.santiagoDay("no es fecha")).toBeNull();
    expect(chile.santiagoMonth(new Date("2026-12-01T02:30:00.000Z"))).toBe("2026-11");
  });

  it("C2 · día, hora y minuto de Santiago", () => {
    expect(typeof util.santiagoDateTime, "util/chile.ts exporta santiagoDateTime").toBe("function");
    expect(util.santiagoDateTime(new Date("2026-11-21T02:30:00.000Z"))).toEqual({ dia: "2026-11-20", hora: "23", minuto: "30" });
    expect(util.santiagoDateTime(new Date("2026-11-21T03:00:00.000Z"))).toEqual({ dia: "2026-11-21", hora: "00", minuto: "00" });
    expect(util.santiagoDateTime(new Date("2026-07-15T03:30:00.000Z"))).toEqual({ dia: "2026-07-14", hora: "23", minuto: "30" });
    expect(util.santiagoDateTime("no es fecha")).toBeNull();
  });
});
