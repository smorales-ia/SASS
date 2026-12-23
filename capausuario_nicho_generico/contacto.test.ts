/**
 * #64 · RF-54 · C18 (genérico): `/contacto` montada con la pantalla común y sin interceptar.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "./middleware";

function leer(...partes: string[]): string {
  const ruta = path.join(__dirname, ...partes);
  expect(existsSync(ruta), `falta ${partes.join("/")}`).toBe(true);
  return readFileSync(ruta, "utf8");
}

describe("RF-54 · contacto en el nicho genérico", () => {
  it("C18 · contacto montado y público", () => {
    expect(leer("..", "capa_estructura_sass", "src", "rutas", "contacto.tsx")).toMatch(/export\s+default\b/);
    const pagina = leer("app", "contacto", "page.tsx");
    expect(pagina).toMatch(/export\s+default\b/);
    expect(pagina).toMatch(/from\s+["']@capabase\/estructura\/rutas\/contacto["']/);
    for (const prohibido of ['"use client"', "@capabase/core"]) expect(pagina.includes(prohibido), prohibido).toBe(false);
    expect(unstable_doesMiddlewareMatch({ config, url: "http://localhost/contacto" })).toBe(false);
  });
});
