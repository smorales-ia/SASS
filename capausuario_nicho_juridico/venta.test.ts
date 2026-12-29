/**
 * #64 · RF-53 · textos de la portada de venta del nicho jurídico (C2 y C3).
 */
import { describe, expect, it } from "vitest";
import { TEXTOS_LEGALES } from "./lib/legal";
import { pack } from "./lib/pack";

const llenos = (textos: string[]) => textos.forEach((t) => expect(t.trim(), "texto vacío").not.toBe(""));

/** Todos los textos de un objeto, a cualquier profundidad */
function textos(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (v && typeof v === "object") return Object.values(v).flatMap(textos);
  return [];
}

describe("RF-53 · textos de venta del jurídico", () => {
  it("C2 · textos de venta del pack", () => {
    const venta = pack.branding.venta;
    expect(venta, "pack.branding.venta").toBeDefined();
    const v = venta!;
    llenos([v.titulo, v.bajada]);
    expect(v.entregables.items).toHaveLength(3);
    const titulos = v.entregables.items.map((i) => i.titulo.toLocaleLowerCase("es-CL"));
    expect(titulos[0]).toContain("escritura");
    expect(titulos[1]).toContain("visto bueno");
    expect(titulos[2]).toContain("informe final");
    expect(v.pasos.items.length).toBeGreaterThanOrEqual(2);
    expect(v.resguardo.items.length).toBeGreaterThanOrEqual(1);
    expect(v.preguntas.length).toBeGreaterThanOrEqual(1);
    for (const s of [v.entregables, v.pasos, v.resguardo]) llenos(s.items.flatMap((i) => [i.titulo, i.texto]));
    llenos(v.preguntas.flatMap((p) => [p.pregunta, p.respuesta]));
    expect(v.regla.toLocaleLowerCase("es-CL")).toContain("la escritura sale de tu matriz; nada se envía sin tu aprobación");
  });

  it("C3 · sin cifras, testimonios ni proveedores", () => {
    const todos = textos(pack.branding.venta);
    expect(todos.length, "no hay textos de venta que revisar").toBeGreaterThan(10);
    for (const t of todos) {
      expect(t).not.toMatch(/[0-9]/);
      for (const signo of ["%", "!", "¡"]) expect(t.includes(signo), `«${signo}» en: ${t}`).toBe(false);
      expect(t).not.toMatch(/testimoni|openai|anthropic|claude|chatgpt|gpt|gemini|mistral|deepseek|copilot/i);
    }
  });

  // Tarea 89
  it("C8 · portada sin promesas que el código no cumple", () => {
    expect(pack.branding.tagline).toBe("Tus escrituras de compraventa, leídas y revisadas por ti, sobre la matriz de tu estudio");
    const v = pack.branding.venta!;
    expect(v.titulo).toBe("Tus escrituras de compraventa, leídas, revisadas por ti y listas para enviar a la notaría");
    expect(v.resguardo.items[2]).toMatchObject({
      titulo: "Tus datos siguen siendo tuyos",
      texto:
        "Descargas cada documento cuando quieras y nos pides un archivo con todos los datos de tu estudio. Si te vas, pides la baja y los borramos del servicio; la política de privacidad detalla qué se conserva por un tiempo. Lo que quedó en tu carpeta de OneDrive o Google Drive lo administras tú.",
    });
    const publicos = [...textos(pack), ...textos(TEXTOS_LEGALES)].join("\n");
    for (const frase of ["listas para firmar", "listas en minutos", "la baja los borra", "exportar todo", "transferencia con factura"]) {
      expect(publicos, frase).not.toContain(frase);
    }
  });
});
