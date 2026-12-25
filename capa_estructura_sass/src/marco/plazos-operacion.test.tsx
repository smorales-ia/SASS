// @vitest-environment jsdom
/**
 * Tarea 66 · bloque 4 · RF-72 · sección «Plazos y vencimientos» de una operación (C13 a C16), con el SDK y `sonner`
 * simulados. Sin red. Datos inventados. Props que fija esta prueba: `jobId` y `puedeEditar`.
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("sonner", () => ({ toast, Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { jobPlazos: vi.fn(), saveJobPlazos: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";
import { PlazosOperacion } from "./plazos-operacion";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const plazos = (fechaB: string | null = null) => [
  { id: "tipo-a", tipo: "tipo-a", nombre: "Tipo A", fecha: null },
  { id: "tipo-b", tipo: "tipo-b", nombre: "Tipo B", fecha: fechaB },
  { id: "tipo-c", tipo: "tipo-c", nombre: "Tipo C", fecha: null },
];

function controlada<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((ok) => {
    resolver = ok;
  });
  return { promesa, resolver };
}

const boton = (nombre: string) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const texto = () => document.body.textContent ?? "";

async function montarEditable() {
  render(<PlazosOperacion jobId="job_prueba" puedeEditar />);
  await screen.findByLabelText("Tipo B");
}

beforeEach(() => {
  mock.jobPlazos.mockReset().mockResolvedValue({ plazos: plazos() });
  mock.saveJobPlazos.mockReset().mockResolvedValue({ plazos: plazos("2027-03-10") });
  toast.success.mockReset();
});
afterEach(() => cleanup());

describe("RF-72 · plazos de la operación", () => {
  it("C13 · guardar plazos con progreso", async () => {
    const guardar = controlada<unknown>();
    mock.saveJobPlazos.mockReturnValue(guardar.promesa);
    const u = userEvent.setup();
    await montarEditable();
    expect(mock.jobPlazos).toHaveBeenCalledWith("job_prueba");
    expect(screen.getByText("Plazos y vencimientos")).toBeTruthy();
    expect(screen.getByText("Fechas con vencimiento de esta operación. Una fecha que no está en los documentos queda vacía.")).toBeTruthy();
    await u.type(screen.getByLabelText("Tipo B"), "2027-03-10");
    await u.click(boton("Guardar plazos"));
    expect(boton("Guardando…").disabled).toBe(true);
    expect(mock.saveJobPlazos).toHaveBeenCalledTimes(1);
    const [id, lista] = mock.saveJobPlazos.mock.calls[0]!;
    expect(id).toBe("job_prueba");
    expect(lista).toEqual(expect.arrayContaining([expect.objectContaining({ tipo: "tipo-b", fecha: "2027-03-10" })]));
    guardar.resolver({ plazos: plazos("2027-03-10") });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Plazos guardados"));
    await waitFor(() => expect(boton("Guardar plazos").disabled).toBe(false));
  });

  it("C14 · error al guardar y al cargar", async () => {
    mock.saveJobPlazos.mockRejectedValue(new ApiError(0, RED));
    const u = userEvent.setup();
    await montarEditable();
    await u.type(screen.getByLabelText("Tipo B"), "2027-03-10");
    await u.click(boton("Guardar plazos"));
    await waitFor(() => expect(texto()).toContain(RED));
    expect(boton("Guardar plazos").disabled).toBe(false);
    expect(toast.success).not.toHaveBeenCalled();
    cleanup();

    mock.jobPlazos.mockRejectedValue(new ApiError(0, RED));
    render(<PlazosOperacion jobId="job_prueba" puedeEditar />);
    await screen.findByRole("button", { name: "Reintentar" });
    expect(texto()).toContain(RED);
    expect(document.querySelectorAll("input")).toHaveLength(0);
  });

  it("C15 · agregar y quitar una fecha", async () => {
    const u = userEvent.setup();
    await montarEditable();
    expect(screen.queryByRole("button", { name: "Quitar" })).toBeNull();
    await u.click(boton("Agregar fecha"));
    expect(screen.getByLabelText("Nombre de la fecha")).toBeTruthy();
    expect(screen.getByLabelText("Fecha")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Quitar" })).toHaveLength(1);
    await u.click(boton("Quitar"));
    expect(screen.queryByLabelText("Nombre de la fecha")).toBeNull();
    expect(screen.queryByLabelText("Fecha")).toBeNull();
    expect(screen.getByLabelText("Tipo A")).toBeTruthy();
  });

  it("C16 · solo lectura", async () => {
    mock.jobPlazos.mockResolvedValue({ plazos: plazos("2027-03-10").slice(0, 2) });
    render(<PlazosOperacion jobId="job_prueba" puedeEditar={false} />);
    await waitFor(() => expect(texto()).toContain("10 de marzo de 2027"));
    expect(texto()).toContain("Tipo A");
    expect(texto()).toContain("______");
    expect(texto()).toContain("Tipo B");
    expect(document.querySelectorAll("input, textarea, select")).toHaveLength(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(document.querySelector("table")).toBeNull();
  });
});
