// @vitest-environment jsdom
/**
 * #64 · RF-53 · portada de venta (C4 a C13, C18 y C19), con el SDK y `next/navigation` simulados. Sin red. Datos
 * inventados. Los módulos que la spec crea se cargan dentro de cada prueba.
 */
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import path from "node:path";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { me: vi.fn(), plans: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";

type Componente = ComponentType<Record<string, unknown>>;
async function cargar(ruta: string, nombre: string): Promise<Componente> {
  const modulo = (await import(/* @vite-ignore */ ruta)) as Record<string, Componente>;
  return modulo[nombre];
}
const pagina = () => cargar("./pagina-venta", "PaginaVenta");
const rutaVenta = () => cargar("../rutas/venta", "default");

const venta = {
  titulo: "Título de prueba",
  bajada: "Bajada de prueba",
  entregables: {
    titulo: "Entregables de prueba",
    items: [
      { titulo: "Entregable uno", texto: "Texto uno" },
      { titulo: "Entregable dos", texto: "Texto dos" },
      { titulo: "Entregable tres", texto: "Texto tres" },
    ],
  },
  pasos: { titulo: "Pasos de prueba", items: [{ titulo: "Paso uno", texto: "Detalle uno" }, { titulo: "Paso dos", texto: "Detalle dos" }] },
  regla: "Regla de prueba",
  resguardo: { titulo: "Resguardo de prueba", items: [{ titulo: "Punto uno", texto: "Detalle del punto" }] },
  preguntas: [{ pregunta: "¿Pregunta uno?", respuesta: "Respuesta uno" }],
};

const plan = (id: string, nombre: string, precioMensual: string, orden: number, trabajosMes: number, miembros: number, visible = true) => ({
  id,
  nombre,
  descripcion: "Descripción de prueba",
  precioMensual,
  limites: { trabajosMes, miembros },
  visible,
  orden,
});
const A = plan("a", "Plan A", "49000", 2, 30, 3);
const B = plan("b", "Plan B", "", 1, 10, 1);
const C = plan("c", "Plan C", "1000", 0, 5, 1, false);

async function dibujar(props: Record<string, unknown> = {}) {
  const Pagina = await pagina();
  return render(<Pagina productName="Producto Prueba" venta={venta} planes={[A, B]} {...props} />);
}

const h2s = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const h2 = (nombre: string) => screen.getByRole("heading", { level: 2, name: nombre });
const antes = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const botones = () => {
  const main = within(screen.getByRole("main"));
  return { crear: main.getByRole("link", { name: "Crear cuenta" }), contactar: main.getByRole("link", { name: "Contactar" }) };
};
const articulo = (nombre: string) => screen.getByRole("article", { name: nombre });
const texto = (e: Element) => (e.textContent ?? "").replace(/\s+/g, " ");

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  replace.mockReset();
});
afterEach(cleanup);

describe("RF-53 · página de venta", () => {
  it("C4 · portada con título y botones", async () => {
    await dibujar();
    const h1 = screen.getAllByRole("heading", { level: 1 });
    expect(h1.map((h) => h.textContent)).toEqual(["Título de prueba"]);
    expect(screen.getByText("Bajada de prueba")).toBeTruthy();
    const { crear, contactar } = botones();
    expect(crear.getAttribute("href")).toBe("/crear-cuenta");
    expect(contactar.getAttribute("href")).toBe("/contacto");
    for (const e of [crear, contactar]) expect(antes(e, h2("Entregables de prueba"))).toBe(true);
  });

  it("C5 · secciones de la portada", async () => {
    await dibujar();
    for (const t of ["Entregables de prueba", "Pasos de prueba", "Resguardo de prueba", "Planes", "Preguntas frecuentes"]) expect(h2(t)).toBeTruthy();
    for (const t of ["Entregable uno", "Texto uno", "Entregable dos", "Entregable tres", "Regla de prueba", "Punto uno"]) expect(screen.getByText(t)).toBeTruthy();
    const uno = screen.getByText("Paso uno").closest("li")!;
    const dos = screen.getByText("Paso dos").closest("li")!;
    expect(uno.parentElement!.tagName).toBe("OL");
    expect(dos.parentElement).toBe(uno.parentElement);
    expect(uno.parentElement!.querySelectorAll(":scope > li")).toHaveLength(2);
    expect(screen.queryByText("Respuesta uno")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "¿Pregunta uno?" }));
    expect(await screen.findByText("Respuesta uno")).toBeTruthy();
  });

  it("C6 · orden de las secciones", async () => {
    await dibujar();
    const orden = [
      screen.getByRole("heading", { level: 1, name: "Título de prueba" }),
      h2("Entregables de prueba"),
      h2("Pasos de prueba"),
      screen.getByText("Regla de prueba"),
      h2("Resguardo de prueba"),
      h2("Planes"),
      h2("Preguntas frecuentes"),
    ];
    for (let i = 1; i < orden.length; i++) expect(antes(orden[i - 1], orden[i]), `posición ${i}`).toBe(true);
  });

  it("C7 · planes visibles por orden", async () => {
    await dibujar({ planes: [A, B, C] });
    const articulos = screen.getAllByRole("article");
    expect(articulos).toHaveLength(2);
    expect(articulos[0]).toBe(articulo("Plan B"));
    expect(articulos[1]).toBe(articulo("Plan A"));
    expect(within(articulos[0]).getByRole("link", { name: "Contactar por el plan Plan B" }).getAttribute("href")).toBe("/contacto");
    expect(within(articulos[1]).getByRole("link", { name: "Crear cuenta con el plan Plan A" }).getAttribute("href")).toBe("/crear-cuenta");
    expect(document.body.textContent).not.toContain("Plan C");
  });

  it("C8 · sin planes visibles", async () => {
    await dibujar({ planes: [C] });
    expect(screen.queryByRole("heading", { level: 2, name: "Planes" })).toBeNull();
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Título de prueba" })).toBeTruthy();
    const { crear, contactar } = botones();
    expect(crear.getAttribute("href")).toBe("/crear-cuenta");
    expect(contactar.getAttribute("href")).toBe("/contacto");
    expect(h2("Preguntas frecuentes")).toBeTruthy();
  });

  it("C9 · planes cargando", async () => {
    await dibujar({ planes: [], cargando: true });
    expect(h2("Planes")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Cargando planes");
    expect(screen.getByRole("heading", { level: 1, name: "Título de prueba" })).toBeTruthy();
    expect(h2("Preguntas frecuentes")).toBeTruthy();
  });

  it("C10 · error al leer los planes", async () => {
    const u = userEvent.setup();
    const onReintentar = vi.fn(() => new Promise<void>(() => {}));
    await dibujar({ planes: [], error: CONEXION, onReintentar });
    const alerta = screen.getByRole("alert");
    expect(alerta.textContent).toContain("No pudimos mostrar los planes");
    expect(alerta.textContent).toContain(CONEXION);
    await u.click(screen.getByRole("button", { name: "Reintentar" }));
    const enVuelo = screen.getByRole("button", { name: "Reintentando…" }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    await u.click(enVuelo);
    expect(onReintentar).toHaveBeenCalledTimes(1);
  });

  it("C11 · pack sin textos de venta", async () => {
    await dibujar({ venta: undefined, tagline: "Lema de prueba", planes: [A] });
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Producto Prueba"]);
    expect(screen.getByText("Lema de prueba")).toBeTruthy();
    const { crear, contactar } = botones();
    expect(crear.getAttribute("href")).toBe("/crear-cuenta");
    expect(contactar.getAttribute("href")).toBe("/contacto");
    expect(h2s()).toEqual(["Planes", "Plan A"]);
  });

  it("C12 · contenedor lee y reintenta los planes", async () => {
    mock.me.mockRejectedValue(new ApiError(401, "Tu sesión terminó. Vuelve a entrar."));
    mock.plans.mockRejectedValueOnce(new ApiError(0, CONEXION)).mockResolvedValue([A]);
    const Venta = await rutaVenta();
    render(<Venta productName="Producto Prueba" venta={venta} hrefConSesion="/inicio" />);
    expect((await screen.findByRole("alert")).textContent).toContain(CONEXION);
    await userEvent.setup().click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("article", { name: "Plan A" })).toBeTruthy();
    expect(mock.plans).toHaveBeenCalledTimes(2);
    expect(replace).not.toHaveBeenCalled();
  });

  it("C13 · con sesión va al inicio", async () => {
    mock.me.mockResolvedValue({ user: {}, org: {} });
    mock.plans.mockResolvedValue([]);
    const Venta = await rutaVenta();
    render(<Venta productName="Producto Prueba" venta={venta} hrefConSesion="/inicio" />);
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/inicio");
    const fuente = readFileSync(path.join(process.cwd(), "src", "publico", "venta-conectada.tsx"), "utf8");
    expect(fuente.split(/\r?\n/).find((l) => l.trim() !== "")).toBe('"use client";');
  });

  it("C18 · tarjetas con la unidad del pack y + IVA", async () => {
    await dibujar({ jobNounPlural: "operaciones" });
    expect(texto(articulo("Plan A"))).toContain("30 operaciones al mes");
    expect(within(articulo("Plan A")).getByText("+ IVA")).toBeTruthy();
    expect(texto(articulo("Plan B"))).toContain("10 operaciones al mes");
    expect(texto(articulo("Plan B"))).toContain("A convenir");
    expect(texto(articulo("Plan B"))).not.toContain("+ IVA");
    cleanup();
    await dibujar();
    expect(texto(articulo("Plan A"))).toContain("30 trabajos al mes");
  });

  it("C19 · la ruta pasa la unidad del pack", async () => {
    mock.me.mockRejectedValue(new ApiError(401, "Tu sesión terminó. Vuelve a entrar."));
    mock.plans.mockResolvedValue([A]);
    const Venta = await rutaVenta();
    render(<Venta productName="Producto Prueba" venta={venta} hrefConSesion="/inicio" jobNounPlural="operaciones" />);
    expect(texto(await screen.findByRole("article", { name: "Plan A" }))).toContain("30 operaciones al mes");
  });
});
