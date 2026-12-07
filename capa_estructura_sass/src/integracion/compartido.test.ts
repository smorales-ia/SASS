/**
 * INT-1 · C13: una sola definición de lo compartido (el destino tras entrar) en toda la tanda. Entorno node, sin red.
 * El `grep` de los once nombres y `test -d` de la spec se miden además con su salida (no son vitest); aquí se repite el
 * recuento sobre el árbol real para que quede en la suite.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { destinoTrasEntrar as deAcceso } from "../acceso/index";
import { destinoTrasEntrar as deComun } from "../comun/volver";

const SRC = fileURLToPath(new URL("../", import.meta.url));

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

describe("INT-1 · lo compartido", () => {
  it("C13 · una sola definición del destino tras entrar", () => {
    expect(deAcceso).toBe(deComun);
    expect(deAcceso("/configuracion/plan?pago=confirmando", "/inicio-prueba")).toBe("/configuracion/plan?pago=confirmando");
    expect(deAcceso("https://otro.ejemplo/x", "/inicio-prueba")).toBe("/inicio-prueba");

    const nombres = [
      "destinoTrasEntrar",
      "useAccion",
      "BotonAccion",
      "MensajeError",
      "formatoCLP",
      "formatoFecha",
      "formatoNumero",
      "formatoFechaRelativa",
      "formatoHora",
      "formatoFechaHora",
      "formatoPeriodo",
    ];
    const regla = new RegExp(`(function|const) (${nombres.join("|")})\\b`);
    const definiciones: Record<string, string[]> = Object.fromEntries(nombres.map((n) => [n, []]));
    for (const archivo of archivos(SRC)) {
      if (/\.test\.tsx?$/.test(archivo)) continue;
      for (const linea of readFileSync(archivo, "utf8").split("\n")) {
        const m = regla.exec(linea);
        if (m) definiciones[m[2]].push(relative(SRC, archivo));
      }
    }
    expect(definiciones.destinoTrasEntrar).toEqual(["comun/volver.ts"]);
    for (const n of ["useAccion", "BotonAccion", "MensajeError"]) {
      expect(definiciones[n], n).toHaveLength(1);
      expect(definiciones[n][0].startsWith("comun/"), `${n} en ${definiciones[n][0]}`).toBe(true);
    }
    for (const n of nombres.filter((x) => x.startsWith("formato"))) expect(definiciones[n], n).toEqual(["lib/formato.ts"]);
    expect(existsSync(join(SRC, "componentes", "comun"))).toBe(false);
  });
});
