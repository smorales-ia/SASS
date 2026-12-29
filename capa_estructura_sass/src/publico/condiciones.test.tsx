// @vitest-environment jsdom
/**
 * #64 · RF-55 · páginas de términos y privacidad y sus enlaces en el pie (C13 a C17), con el SDK y `next/navigation`
 * simulados. Sin red. Datos inventados. Los módulos que la spec crea se cargan dentro de cada prueba.
 */
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { pack: vi.fn(), plans: vi.fn(), trialDays: vi.fn(), me: vi.fn(), contact: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

type Componente = ComponentType<Record<string, unknown>>;
async function cargar(ruta: string, nombre = "default"): Promise<Componente> {
  const modulo = (await import(/* @vite-ignore */ ruta)) as Record<string, Componente>;
  return modulo[nombre];
}

const textos = {
  version: "0.2",
  fecha: "2026-12-01",
  preliminar: true,
  terminos: [{ titulo: "Uso del servicio", parrafos: ["Texto de prueba de términos."] }],
  privacidad: [{ titulo: "Datos que guardamos", parrafos: ["Texto de prueba de privacidad."] }],
};
const venta = {
  titulo: "Título de prueba",
  bajada: "Bajada de prueba",
  entregables: { titulo: "Entregables de prueba", items: [{ titulo: "Entregable uno", texto: "Texto uno" }] },
  pasos: { titulo: "Pasos de prueba", items: [{ titulo: "Paso uno", texto: "Detalle uno" }] },
  regla: "Regla de prueba",
  resguardo: { titulo: "Resguardo de prueba", items: [{ titulo: "Punto uno", texto: "Detalle del punto" }] },
  preguntas: [{ pregunta: "¿Pregunta uno?", respuesta: "Respuesta uno" }],
};
const HREFS = { hrefTerminos: "/terminos", hrefPrivacidad: "/privacidad" };

const pie = () => {
  const e = document.querySelector("footer");
  expect(e, "footer").toBeTruthy();
  return e as HTMLElement;
};
function conEnlaces() {
  const nav = within(pie()).getByRole("navigation", { name: "Términos y privacidad" });
  expect(within(nav).getByRole("link", { name: "Términos de servicio" }).getAttribute("href")).toBe("/terminos");
  expect(within(nav).getByRole("link", { name: "Política de privacidad" }).getAttribute("href")).toBe("/privacidad");
}
function sinEnlaces() {
  expect(pie().textContent).not.toContain("Términos");
  expect(pie().textContent).not.toContain("Política de privacidad");
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  mock.pack.mockResolvedValue({ branding: { productName: "Producto Prueba" } });
  mock.plans.mockResolvedValue([]);
  mock.trialDays.mockResolvedValue(0);
  mock.me.mockRejectedValue(new ApiError(401, "Tu sesión terminó. Vuelve a entrar."));
});
afterEach(cleanup);

describe("RF-55 · términos y privacidad públicos", () => {
  it("C13 · página de términos o privacidad", async () => {
    const Ruta = await cargar("../rutas/condiciones");
    const dibujar = (documento: string, t: typeof textos = textos) => render(<Ruta documento={documento} productName="Producto Prueba" textos={t} />);

    dibujar("terminos");
    expect(screen.getByRole("heading", { level: 1, name: "Términos de servicio" })).toBeTruthy();
    expect(document.body.textContent).toContain("Versión 0.2 · 1 de diciembre de 2026");
    expect(screen.getByText("Versión preliminar")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Uso del servicio" })).toBeTruthy();
    expect(screen.getByText("Texto de prueba de términos.")).toBeTruthy();
    expect(screen.queryByText("Texto de prueba de privacidad.")).toBeNull();
    cleanup();

    dibujar("privacidad");
    expect(screen.getByRole("heading", { level: 1, name: "Política de privacidad" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Datos que guardamos" })).toBeTruthy();
    expect(screen.getByText("Texto de prueba de privacidad.")).toBeTruthy();
    expect(screen.queryByText("Texto de prueba de términos.")).toBeNull();
    cleanup();

    for (const documento of ["terminos", "privacidad"]) {
      dibujar(documento, { ...textos, preliminar: false });
      expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
      expect(screen.queryByText("Versión preliminar")).toBeNull();
      cleanup();
    }
  });

  it("C14 · pie con los dos enlaces", async () => {
    const Pie = await cargar("./pie-publico", "PiePublico");
    render(<Pie productName="Producto Prueba" {...HREFS} />);
    conEnlaces();
    cleanup();
    render(<Pie productName="Producto Prueba" />);
    sinEnlaces();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("C15 · precios pasa los enlaces al pie", async () => {
    const Precios = await cargar("../rutas/precios");
    render(<Precios {...HREFS} />);
    await waitFor(() => expect(document.body.textContent).toContain("Producto Prueba"));
    conEnlaces();
  });

  it("C16 · la portada enlaza los dos textos", async () => {
    const Venta = await cargar("../rutas/venta");
    const props = { productName: "Producto Prueba", venta, hrefConSesion: "/inicio" };
    render(<Venta {...props} {...HREFS} />);
    conEnlaces();
    cleanup();
    render(<Venta {...props} />);
    sinEnlaces();
  });

  it("C17 · contacto enlaza los dos textos", async () => {
    const Contacto = await cargar("../rutas/contacto");
    render(<Contacto {...HREFS} />);
    expect(await screen.findByRole("heading", { level: 1, name: "Contacto" })).toBeTruthy();
    conEnlaces();
    cleanup();
    render(<Contacto />);
    expect(screen.getByRole("heading", { level: 1, name: "Contacto" })).toBeTruthy();
    sinEnlaces();
  });
});
