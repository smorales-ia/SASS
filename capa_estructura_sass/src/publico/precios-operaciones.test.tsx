// @vitest-environment jsdom
/**
 * #64 · RF-56 · `/precios` nombra la unidad del cupo con la del pack. SDK simulado. Sin red. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { pack: vi.fn(), plans: vi.fn(), trialDays: vi.fn() } };
});

import { api } from "@capabase/core/client";
import { PaginaPreciosConectada } from "./precios-conectada";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
afterEach(cleanup);

describe("RF-56 · precios", () => {
  it("C15 · precios con la unidad del pack", async () => {
    mock.pack.mockResolvedValue({ branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } } });
    mock.plans.mockResolvedValue([{ id: "estudio", nombre: "Estudio", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1 }]);
    mock.trialDays.mockResolvedValue(14);
    const { container } = render(<PaginaPreciosConectada />);
    await waitFor(() => expect(container.querySelectorAll("article")).toHaveLength(1));
    const tarjeta = (container.querySelector("article")!.textContent ?? "").replace(/\s+/g, " ");
    expect(tarjeta).toContain("30 operaciones al mes");
    expect(tarjeta).not.toContain("trabajos");
  });
});
