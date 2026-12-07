/**
 * RF-41 · C7: el módulo de ruta `/plataforma/**` resuelve la pantalla o responde no encontrado. No dibuja nada:
 * recorre el árbol que devuelve. Sin red. Datos inventados.
 */
import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound,
}));

import { ContenedorPlataforma } from "../plataforma/contenedor";
import Plataforma from "./plataforma";

type Nodo = { type?: unknown; props?: Record<string, unknown> };

function buscar(nodo: unknown, tipo: unknown): Nodo | null {
  if (Array.isArray(nodo)) {
    for (const hijo of nodo) {
      const r = buscar(hijo, tipo);
      if (r) return r;
    }
    return null;
  }
  if (!React.isValidElement(nodo)) return null;
  const el = nodo as Nodo;
  if (el.type === tipo) return el;
  return buscar(el.props?.children, tipo);
}

const llamar = (ruta: string[]) => Promise.resolve((Plataforma as unknown as (p: unknown) => unknown)({ hrefInicio: "/inicio-prueba", params: Promise.resolve({ ruta }) }));

beforeEach(() => { notFound.mockClear(); });

describe("RF-41 · módulo de ruta de la consola", () => {
  it("C7 · el módulo de ruta resuelve o responde no encontrado", async () => {
    await expect(llamar(["desconocida"])).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalledTimes(1);
    await expect(llamar(["empresas", "org_1", "otra"])).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalledTimes(2);

    const arbol = await llamar(["alta"]);
    expect(notFound).toHaveBeenCalledTimes(2);
    const contenedor = buscar(arbol, ContenedorPlataforma);
    expect(contenedor).not.toBeNull();
    expect(contenedor!.props!.pantalla).toEqual({ tipo: "alta" });
    expect(contenedor!.props!.hrefInicio).toBe("/inicio-prueba");
  });
});
