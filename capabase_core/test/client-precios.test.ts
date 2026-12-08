/**
 * RF-42 · SDK de la lectura pública de planes (C1). `fetch` simulado: sin red ni base real. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../src/client";

const respuesta = (cuerpo: unknown = {}, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

const planProfesional = {
  id: "profesional",
  nombre: "Profesional",
  descripcion: "Descripción de prueba",
  precioMensual: "49000",
  limites: { trabajosMes: 150, miembros: 10 },
  visible: true,
  orden: 2,
};

afterEach(() => vi.unstubAllGlobals());

describe("RF-42 · SDK de precios", () => {
  it("C1 · lectura pública de planes", async () => {
    const fn = vi.fn(async () => respuesta({ items: [planProfesional], diasPrueba: 14 }));
    vi.stubGlobal("fetch", fn);

    const planes = await api.plans();

    expect(fn).toHaveBeenCalledTimes(1);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit | undefined];
    expect(url).toBe("/api/plans");
    expect(init?.method ?? "GET").toBe("GET");
    expect(init?.credentials).toBe("same-origin");
    expect(planes).toHaveLength(1);
    expect(planes[0]?.id).toBe("profesional");

    const mensaje = "Algo no salió bien. Inténtalo de nuevo.";
    vi.stubGlobal("fetch", vi.fn(async () => respuesta({ error: mensaje }, 500)));
    const error = await api.plans().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(500);
    expect((error as ApiError).message).toBe(mensaje);
  });
});
