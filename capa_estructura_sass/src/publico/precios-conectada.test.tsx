// @vitest-environment jsdom
/**
 * RF-42 · Contenedor de la página de precios (C16 a C18), con `@capabase/core/client` simulado.
 * Sin red ni base real. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { pack: vi.fn(), plans: vi.fn(), trialDays: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaPreciosConectada } from "./precios-conectada";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";

const plan = (id: string, nombre: string, precioMensual: string, orden: number, visible = true) => ({
  id,
  nombre,
  descripcion: "Descripción de prueba",
  precioMensual,
  limites: { trabajosMes: 10, miembros: 2 },
  visible,
  orden,
});
const cuatro = () => [plan("inicial", "Inicial", "", 1), plan("profesional", "Profesional", "49000", 2), plan("empresa", "Empresa", "190000", 3), plan("oculto", "Oculto", "9000", 0, false)];

function controlada<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((ok) => {
    resolver = ok;
  });
  return { promesa, resolver };
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  mock.pack.mockResolvedValue({ branding: { productName: "Producto Prueba", correoSoporte: "soporte@prueba.test" } });
  mock.trialDays.mockResolvedValue(14);
});
afterEach(cleanup);

describe("RF-42 · contenedor de precios", () => {
  it("C16 · carga y muestra los planes", async () => {
    const c = controlada<ReturnType<typeof cuatro>>();
    mock.plans.mockReturnValue(c.promesa);
    const { container } = render(<PaginaPreciosConectada />);

    expect(await screen.findByRole("status")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Cargando planes");
    expect(container.querySelectorAll("article")).toHaveLength(0);

    c.resolver(cuatro());
    await waitFor(() => expect(container.querySelectorAll("article")).toHaveLength(3));
    const marca = screen.getAllByRole("link").find((a) => a.getAttribute("href") === "/" && a.textContent === "Producto Prueba");
    expect(marca).toBeTruthy();
    expect(container.textContent).toContain("Empieza con 14 días de prueba con todas las funciones. No pedimos tarjeta.");
    expect(screen.getByRole("link", { name: "Contactar por el plan Inicial" }).getAttribute("href")).toBe("mailto:soporte@prueba.test");
    expect(mock.pack).toHaveBeenCalledTimes(1);
    expect(mock.plans).toHaveBeenCalledTimes(1);
    expect(mock.trialDays).toHaveBeenCalledTimes(1);
  });

  it("C17 · sin correo de soporte ni días de prueba", async () => {
    mock.pack.mockResolvedValue({ branding: { productName: "Producto Prueba" } });
    mock.trialDays.mockResolvedValue(0);
    mock.plans.mockResolvedValue(cuatro());
    const { container } = render(<PaginaPreciosConectada />);

    await waitFor(() => expect(container.querySelectorAll("article")).toHaveLength(3));
    expect(screen.getByRole("link", { name: "Contactar por el plan Inicial" }).getAttribute("href")).toBe("/crear-cuenta");
    expect(container.textContent).not.toContain("No pedimos tarjeta");
  });

  it("C18 · error y reintento con el SDK", async () => {
    const user = userEvent.setup();
    const c = controlada<ReturnType<typeof cuatro>>();
    mock.plans.mockRejectedValueOnce(new ApiError(0, CONEXION)).mockReturnValueOnce(c.promesa);
    const { container } = render(<PaginaPreciosConectada />);

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("No pudimos mostrar los planes");
    expect(alerta.textContent).toContain(CONEXION);

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    const enVuelo = await screen.findByRole("button", { name: "Reintentando…" });
    expect((enVuelo as HTMLButtonElement).disabled).toBe(true);

    c.resolver(cuatro());
    await waitFor(() => expect(container.querySelectorAll("article")).toHaveLength(3));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(mock.plans).toHaveBeenCalledTimes(2);
  });
});
