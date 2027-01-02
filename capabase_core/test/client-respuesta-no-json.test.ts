/**
 * #157 · ningún texto técnico llega a la pantalla. Cuando el servidor responde 200 con algo que no es JSON (una página
 * del borde, una respuesta cortada), el SDK lanza `ApiError` con el mensaje canónico y nunca el `SyntaxError` crudo.
 * `fetch` simulado: sin red ni base real. Datos inventados (RO-86).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, RESPUESTA_INESPERADA, api } from "../src/client";

/** Lo que manda un borde o un proxy cuando devuelve su propia página con 200 */
const PAGINA_HTML = "<!DOCTYPE html><html><body>Service temporarily unavailable</body></html>";

afterEach(() => vi.unstubAllGlobals());

/** Un error técnico no debe verse nunca: ni el nombre de la excepción ni el prefijo del cuerpo */
function sinTextoTecnico(mensaje: string) {
  expect(mensaje).not.toMatch(/SyntaxError|Unexpected token|JSON|DOCTYPE|<html/i);
}

/** Lo que el SDK deja salir de una llamada, sea valor o error */
const fallo = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e,
  );

describe("#157 · una respuesta que no es JSON no deja salir el texto técnico", () => {
  it("C1 · un 200 con HTML lanza ApiError con el mensaje canónico", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(PAGINA_HTML, { status: 200, headers: { "Content-Type": "text/html" } })));

    const error = (await fallo(api.me())) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe(RESPUESTA_INESPERADA);
    expect(error.status).toBe(200);
    sinTextoTecnico(error.message);
  });

  it("C2 · un 200 con el cuerpo cortado a media lectura tampoco deja salir el detalle", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"user":', { status: 200, headers: { "Content-Type": "application/json" } })));

    const error = (await fallo(api.me())) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe(RESPUESTA_INESPERADA);
    sinTextoTecnico(error.message);
  });

  it("C3 · una descarga que se corta da el mensaje canónico, no el del navegador", async () => {
    const cortada = new Response(new Blob(["x"]), { status: 200 });
    vi.spyOn(cortada, "blob").mockRejectedValue(new TypeError("terminated"));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(cortada));

    const error = (await fallo(api.exportJobs())) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe(RESPUESTA_INESPERADA);
    sinTextoTecnico(error.message);
  });

  it("C4 · un corte de red sigue diciendo lo suyo, no el texto del navegador", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    const error = (await fallo(api.me())) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    sinTextoTecnico(error.message);
  });

  it("C5 · una respuesta correcta sigue llegando igual que antes", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ user: { id: "u1" } }), { status: 200, headers: { "Content-Type": "application/json" } })));

    await expect(api.me()).resolves.toEqual({ user: { id: "u1" } });
  });
});
