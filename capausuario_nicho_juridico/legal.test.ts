/**
 * #64 · RF-55 · textos de partida, páginas públicas y enlaces en el nicho jurídico (C27 a C29).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "./middleware";
import { pack } from "./lib/pack";

function leer(...partes: string[]): string {
  const ruta = path.join(__dirname, ...partes);
  expect(existsSync(ruta), `falta ${partes.join("/")}`).toBe(true);
  return readFileSync(ruta, "utf8");
}

/** Todos los textos de un objeto, a cualquier profundidad */
function textos(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (v && typeof v === "object") return Object.values(v).flatMap(textos);
  return [];
}

describe("RF-55 · términos y privacidad en el jurídico", () => {
  it("C27 · textos de partida en borrador", () => {
    const legal = pack.legal;
    expect(legal, "pack.legal").toBeDefined();
    const l = legal!;
    expect(l.preliminar).toBe(true);
    expect(l.version.trim()).not.toBe("");
    expect(l.fecha).toBe("2026-12-22");
    for (const documento of [l.terminos, l.privacidad]) {
      expect(documento.length).toBeGreaterThanOrEqual(1);
      const unido = textos(documento).join("\n");
      for (const dato of ["Razón social: ______", "RUT: ______", "Domicilio: ______"]) expect(unido).toContain(dato);
      for (const signo of ["!", "¡"]) expect(unido.includes(signo), signo).toBe(false);
      expect(unido).not.toMatch(/\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Llama|Copilot|DeepSeek)\b/i);
    }
  });

  it("C28 · páginas de términos y privacidad públicas", () => {
    const intercepta = (ruta: string) => unstable_doesMiddlewareMatch({ config, url: `http://localhost${ruta}` });
    expect(intercepta("/terminos")).toBe(false);
    expect(intercepta("/privacidad")).toBe(false);
    expect(intercepta("/inicio")).toBe(true);
  });

  it("C29 · enlaces desde el pie, crear cuenta, invitación y contacto", () => {
    for (const documento of ["terminos", "privacidad"]) {
      const pagina = leer("app", documento, "page.tsx");
      expect(pagina).toMatch(/from\s+["']@capabase\/estructura\/rutas\/condiciones["']/);
      expect(pagina).toContain("pack.legal");
    }
    for (const archivo of ["crear-cuenta/page.tsx", "entrar/page.tsx", "acceso/[...ruta]/page.tsx", "precios/page.tsx", "page.tsx", "contacto/page.tsx"]) {
      const pagina = leer("app", ...archivo.split("/"));
      expect(pagina, archivo).toContain('hrefTerminos="/terminos"');
      expect(pagina, archivo).toContain('hrefPrivacidad="/privacidad"');
    }
  });
});
