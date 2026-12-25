// @vitest-environment jsdom
/**
 * Tarea 66 · bloque 6 · RF-75 · la bitácora de la empresa en Privacidad (C16 a C18), con el SDK simulado. Sin red.
 * Datos inventados.
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, type ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { audit: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const VACIA = "No hay eventos con estos filtros.";
const ITEMS = [
  { at: "2027-03-10T15:00:00.000Z", by: "editora@prueba.test", action: "documento descargado", detail: "acta.txt", jobId: "job_prueba", jobName: "Operación Prueba", source: "organizacion" },
  { at: "2027-03-09T14:00:00.000Z", by: "admin@prueba.test", action: "inicio de sesión", source: "organizacion" },
];

const texto = () => document.body.textContent ?? "";
const MODULO: string = "./bitacora-privacidad";
const montar = async () => {
  const mod = (await import(/* @vite-ignore */ MODULO)) as { BitacoraPrivacidad: ComponentType };
  render(createElement(mod.BitacoraPrivacidad));
};
const boton = (nombre: RegExp) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;

beforeEach(() => {
  mock.audit.mockReset();
});
afterEach(() => cleanup());

describe("RF-75 · bitácora en Privacidad", () => {
  it("C16 · lista de la bitácora", async () => {
    mock.audit.mockResolvedValue({ items: ITEMS, total: 2, page: 1, limit: 50 });
    await montar();
    await waitFor(() => expect(texto()).toContain("2 eventos"));
    expect(screen.getByText("Bitácora")).toBeTruthy();
    for (const dato of ["editora@prueba.test", "documento descargado", "acta.txt", "Operación Prueba", "admin@prueba.test", "inicio de sesión"]) expect(texto()).toContain(dato);
    expect(texto().match(/\d{1,2}:\d{2}/g)?.length).toBeGreaterThanOrEqual(2);
    expect(document.querySelector("table")).toBeNull();
    expect(mock.audit).toHaveBeenCalledTimes(1);
    expect(mock.audit).toHaveBeenCalledWith({ page: 1, limit: 50 });
  });

  it("C17 · filtros y páginas", async () => {
    mock.audit.mockResolvedValue({ items: ITEMS, total: 120, page: 1, limit: 50 });
    await montar();
    await waitFor(() => expect(texto()).toContain("120 eventos"));
    expect(boton(/Anterior/).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2027-03-01" } });
    fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2027-03-31" } });
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "descargado" } });
    fireEvent.click(boton(/Filtrar/));
    const filtros = { from: "2027-03-01", to: "2027-03-31", q: "descargado", limit: 50 };
    await waitFor(() => expect(mock.audit).toHaveBeenLastCalledWith({ ...filtros, page: 1 }));
    await waitFor(() => expect(boton(/Siguiente/).disabled).toBe(false));
    fireEvent.click(boton(/Siguiente/));
    await waitFor(() => expect(mock.audit).toHaveBeenLastCalledWith({ ...filtros, page: 2 }));
  });

  it("C18 · vacía y error sin resumen falso", async () => {
    mock.audit.mockResolvedValue({ items: [], total: 0, page: 1, limit: 50 });
    await montar();
    await waitFor(() => expect(texto()).toContain(VACIA));
    cleanup();

    mock.audit.mockRejectedValue(new ApiError(0, RED));
    await montar();
    await screen.findByRole("button", { name: "Reintentar" });
    expect(texto()).toContain("No pudimos cargar la bitácora");
    expect(texto()).toContain(RED);
    expect(texto()).not.toContain(VACIA);
  });
});
