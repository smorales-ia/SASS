// @vitest-environment jsdom
/**
 * RF-38 · Privacidad con el SDK y `next/navigation` simulados (C28).
 * Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/privacidad",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { me: vi.fn(), pack: vi.fn(), exportOrgUrl: vi.fn(), deleteOrg: vi.fn() } };
});

import { api } from "@capabase/core/client";
import { PaginaPrivacidad } from "./pagina-privacidad";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function preparar(rol: string) {
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: rol, correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
});
afterEach(() => cleanup());

describe("RF-38 · Privacidad", () => {
  it("C28 · privacidad con el contenido del nicho", async () => {
    preparar("editor");
    render(
      <PaginaPrivacidad>
        <p>Contenido del nicho</p>
      </PaginaPrivacidad>,
    );
    expect(await screen.findByText("Contenido del nicho")).toBeTruthy();
    const nota = await screen.findByRole("note");
    expect(nota.textContent).toContain("Solo un administrador puede cambiar esto.");
    cleanup();

    preparar("admin");
    render(
      <PaginaPrivacidad>
        <p>Contenido del nicho</p>
      </PaginaPrivacidad>,
    );
    expect(await screen.findByText("Contenido del nicho")).toBeTruthy();
    expect(mock.me).toHaveBeenCalled();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(screen.queryByRole("note")).toBeNull();
  });
});
