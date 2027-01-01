/**
 * Tarea 136 (RO-99): el ayudante que busca un correo enviado por asunto y destinatario, nunca por su posición.
 * Datos inventados.
 */
import { describe, expect, it } from "vitest";
import { correoCon, correosCon } from "./correos";

const unoParaA = { para: "a@prueba.test", asunto: "Uno" };
const dosParaB = { para: "b@prueba.test", asunto: "Dos" };
const dosParaA = { para: "a@prueba.test", asunto: "Dos" };
const lista = [unoParaA, dosParaB, dosParaA];

/** El error que lanza `fn`; falla si no lanza */
function errorDe(fn: () => unknown): Error {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(Error);
    return e as Error;
  }
  throw new Error("se esperaba un error y no hubo ninguno");
}

describe("ayudante de correos", () => {
  it("C1 · encuentra el correo por asunto y destinatario aunque se agregue otro antes", () => {
    const buscado = { asunto: "Dos", para: "a@prueba.test" };
    const conOtroAntes = [{ para: "c@prueba.test", asunto: "Nuevo" }, ...lista];

    expect(correoCon(lista, buscado)).toBe(dosParaA);
    expect(correoCon(conOtroAntes, buscado)).toBe(dosParaA);
  });

  it("C2 · sin coincidencia o con dos coincidencias lanza un error que nombra lo buscado", () => {
    const ninguno = errorDe(() => correoCon(lista, { asunto: "Tres", para: "a@prueba.test" }));
    expect(ninguno.message).toContain("Tres");
    expect(ninguno.message).toContain("a@prueba.test");

    const repetida = [...lista, { para: "a@prueba.test", asunto: "Dos" }];
    const dos = errorDe(() => correoCon(repetida, { asunto: "Dos", para: "a@prueba.test" }));
    expect(dos.message).toContain("Dos");
    expect(dos.message).toContain("a@prueba.test");
  });

  it("C3 · correosCon devuelve todos los que coinciden en el orden de envío", () => {
    const reenvio = { para: "a@prueba.test", asunto: "Dos" };
    const enviados = [...lista, reenvio];

    const todos = correosCon(enviados, { asunto: "Dos", para: "a@prueba.test" });
    expect(todos).toHaveLength(2);
    expect(todos[0]).toBe(dosParaA);
    expect(todos[1]).toBe(reenvio);
    expect(correosCon(enviados, { asunto: "Tres", para: "a@prueba.test" })).toEqual([]);
  });
});
