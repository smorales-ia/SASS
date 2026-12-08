// @vitest-environment jsdom
/**
 * RF-42 · Ruta `/precios` (C19), con `@capabase/core/client` simulado (promesas pendientes). Sin red ni base real.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/precios",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  const pendiente = () => new Promise(() => {});
  return { ...real, api: { pack: vi.fn(pendiente), plans: vi.fn(pendiente), trialDays: vi.fn(pendiente) } };
});

import Precios from "./precios";

afterEach(cleanup);

describe("RF-42 · ruta /precios", () => {
  it("C19 · la ruta /precios dibuja la página", () => {
    const Pagina = Precios as unknown as () => React.ReactElement;
    const { container } = render(<Pagina />);
    const t = container.textContent ?? "";
    for (const s of ["Planes", "Cargando planes", "Entrar", "Crear cuenta"]) expect(t).toContain(s);
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/entrar");
    expect(hrefs).toContain("/crear-cuenta");

    const ruta = readFileSync(path.resolve(__dirname, "./precios.tsx"), "utf8");
    expect(ruta).not.toContain("notFound");
    const conectada = readFileSync(path.resolve(__dirname, "../publico/precios-conectada.tsx"), "utf8");
    const primera = conectada.split("\n").find((l) => l.trim() !== "") ?? "";
    expect(primera.trim()).toMatch(/^(["'])use client\1;?$/);
  });
});
