/**
 * Tarea 82 · C15: la política de privacidad dice el aviso al sitio de ventas (texto de la Respuesta P1).
 */
import { describe, expect, it } from "vitest";
import { TEXTOS_LEGALES } from "./legal";

const AVISO =
  "Si llegaste desde nuestro sitio de ventas, le avisamos a ese sitio cuando creas la cuenta, contratas un plan o se cierra tu cancelación. Enviamos tu correo, el plan, el identificador de la cuenta y la fecha en que aceptaste la política, para unirlo con el contacto que ya nos habías dejado. No enviamos documentos, operaciones ni datos de tus clientes. Si no llegaste desde ahí, no se envía nada.";
const PROCESAN = "Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos.";

const parrafosDe = (parte: string) => {
  const secciones = TEXTOS_LEGALES.privacidad.filter((s) => s.titulo.includes(parte));
  expect(secciones, `secciones con «${parte}»`).toHaveLength(1);
  return secciones[0].parrafos;
};

describe("tarea 82 · política de privacidad y embudo", () => {
  it("C15 · la política dice el aviso al sitio de ventas", () => {
    expect(parrafosDe("Para qué")).toContain(AVISO);
    expect(parrafosDe("Quién más").some((p) => p.includes(PROCESAN))).toBe(true);

    const todos = TEXTOS_LEGALES.privacidad.flatMap((s) => s.parrafos);
    for (const p of todos.filter((x) => x.includes("otro fin"))) expect(p).toContain("sitio de ventas");
    for (const p of todos) {
      expect(p).not.toContain("HubSpot");
      expect(p).not.toContain("Supabase");
    }
    expect(TEXTOS_LEGALES.preliminar).toBe(true);
  });
});
