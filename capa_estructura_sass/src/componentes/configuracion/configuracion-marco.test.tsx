// @vitest-environment jsdom
/**
 * RF-38 · marco de Configuración (C4 y C5). `next/navigation` simulado. Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

const { pathname } = vi.hoisted(() => ({ pathname: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import { AvisoSoloAdmin, ConfiguracionMarco } from "./configuracion-marco";

const SECCIONES = ["Perfil", "Empresa", "Equipo", "Seguridad", "Avisos", "Plan", "Privacidad"];

function enlacesDelMenu() {
  const nav = screen.getByRole("navigation");
  return within(nav).getAllByRole("link") as HTMLAnchorElement[];
}

beforeEach(() => pathname.mockReset());
afterEach(() => cleanup());

describe("RF-38 · marco de Configuración", () => {
  it("C4 · menú fijo", () => {
    pathname.mockReturnValue("/configuracion/equipo");
    render(
      <ConfiguracionMarco>
        <p>Contenido</p>
      </ConfiguracionMarco>,
    );
    expect(screen.getByRole("heading", { name: "Configuración" })).toBeTruthy();
    expect(screen.getByText("Contenido")).toBeTruthy();
    const enlaces = enlacesDelMenu();
    expect(enlaces).toHaveLength(7);
    expect(enlaces.map((a) => a.textContent?.trim())).toEqual(SECCIONES);
    expect(enlaces.map((a) => a.getAttribute("href"))).toEqual([
      "/configuracion/perfil",
      "/configuracion/empresa",
      "/configuracion/equipo",
      "/configuracion/seguridad",
      "/configuracion/avisos",
      "/configuracion/plan",
      "/configuracion/privacidad",
    ]);
    const activos = enlaces.filter((a) => a.getAttribute("aria-current") === "page");
    expect(activos).toHaveLength(1);
    expect(activos[0].textContent?.trim()).toBe("Equipo");
  });

  it("C5 · entradas del nicho", () => {
    const extra = [{ etiqueta: "Documentos", href: "/configuracion/documentos" }];

    pathname.mockReturnValue("/configuracion/documentos");
    const primera = render(
      <ConfiguracionMarco entradasExtra={extra}>
        <p>Contenido</p>
      </ConfiguracionMarco>,
    );
    let enlaces = enlacesDelMenu();
    expect(enlaces).toHaveLength(8);
    expect(enlaces[7].textContent?.trim()).toBe("Documentos");
    expect(enlaces[7].getAttribute("href")).toBe("/configuracion/documentos");
    let activos = enlaces.filter((a) => a.getAttribute("aria-current") === "page");
    expect(activos.map((a) => a.textContent?.trim())).toEqual(["Documentos"]);
    primera.unmount();

    pathname.mockReturnValue("/configuracion/perfil");
    render(
      <ConfiguracionMarco entradasExtra={extra}>
        <p>Contenido</p>
      </ConfiguracionMarco>,
    );
    enlaces = enlacesDelMenu();
    expect(enlaces).toHaveLength(8);
    activos = enlaces.filter((a) => a.getAttribute("aria-current") === "page");
    expect(activos.map((a) => a.textContent?.trim())).toEqual(["Perfil"]);
    cleanup();

    render(<AvisoSoloAdmin />);
    const nota = screen.getByRole("note");
    expect(nota.textContent).toContain("Solo un administrador puede cambiar esto.");
  });
});
