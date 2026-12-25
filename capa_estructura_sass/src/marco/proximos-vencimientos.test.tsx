// @vitest-environment jsdom
/**
 * Tarea 66 · bloque 4 · RF-72 · «Próximos vencimientos» de Inicio (C17 y C18), con el SDK simulado. Sin red. Datos
 * inventados.
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { proximosVencimientos: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";
import { ProximosVencimientos } from "./proximos-vencimientos";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const VACIA = "No hay fechas que venzan en los próximos 14 días.";
const item = (n: number, fecha: string, dias: number) => ({ jobId: `job_${n}`, trabajo: `Operación ${n}`, plazoId: `p${n}`, nombre: `Plazo ${n}`, fecha, dias });

const texto = () => document.body.textContent ?? "";
const montar = () => render(<ProximosVencimientos hrefOperacion={(id: string) => "/op/" + id} />);

beforeEach(() => {
  mock.proximosVencimientos.mockReset();
});
afterEach(() => cleanup());

describe("RF-72 · próximos vencimientos", () => {
  it("C17 · lista de los próximos 14 días", async () => {
    mock.proximosVencimientos.mockResolvedValue({ items: [item(1, "2027-03-01", 0), item(2, "2027-03-02", 1), item(3, "2027-03-15", 14)] });
    montar();
    await screen.findByRole("link", { name: /Plazo 3/ });
    expect(screen.getByText("Próximos vencimientos")).toBeTruthy();
    expect(screen.getByText("Fechas que vencen en los próximos 14 días.")).toBeTruthy();
    for (const n of [1, 2, 3]) {
      expect(texto()).toContain(`Plazo ${n}`);
      expect(texto()).toContain(`Operación ${n}`);
    }
    expect(texto()).toContain("Vence hoy");
    expect(texto()).toContain("Vence el 2 de marzo de 2027 · en 1 día");
    expect(texto()).not.toContain("en 1 días");
    expect(texto()).toContain("Vence el 15 de marzo de 2027 · en 14 días");
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/op/job_1", "/op/job_2", "/op/job_3"]);
    expect(document.querySelector("table")).toBeNull();
  });

  it("C18 · vacía y error sin resumen falso", async () => {
    mock.proximosVencimientos.mockResolvedValue({ items: [] });
    montar();
    await waitFor(() => expect(texto()).toContain(VACIA));
    cleanup();

    mock.proximosVencimientos.mockRejectedValue(new ApiError(0, RED));
    montar();
    await screen.findByRole("button", { name: "Reintentar" });
    expect(texto()).toContain("No pudimos cargar los vencimientos");
    expect(texto()).toContain(RED);
    expect(texto()).not.toContain(VACIA);
  });
});
