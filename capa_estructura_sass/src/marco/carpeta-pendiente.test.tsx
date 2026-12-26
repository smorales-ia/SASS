// @vitest-environment jsdom
/**
 * Tarea 67 · bloque 2 · RF-76 · aviso «No se pudo guardar en la carpeta» con «Volver a guardar» (C11 a C14), con el SDK
 * simulado. Sin red. Datos inventados. Props que fija esta prueba: `job`, `puedeEditar` y `onJob`.
 */
import type { ComponentType } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { saveOutputToFolder: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";
import * as modulo from "./carpeta-pendiente";

const CarpetaPendiente = (modulo as unknown as { CarpetaPendiente: ComponentType<{ job: unknown; puedeEditar: boolean; onJob: (j: unknown) => void }> }).CarpetaPendiente;
const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const AVISO = /No se pudo guardar en la carpeta/;
const DETALLE = "Documento Prueba: Ruta no permitida";

const salida = (extra: Record<string, unknown> = {}) => ({ id: "out_prueba", name: "Documento Prueba", ...extra });
const trabajo = (outputs: unknown[] = [salida({ folderError: { reason: "Ruta no permitida", attempts: 2 } })]) => ({ id: "job_prueba", outputs });
const boton = (nombre: string) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const texto = () => document.body.textContent ?? "";

beforeEach(() => {
  mock.saveOutputToFolder.mockReset();
});
afterEach(() => cleanup());

describe("RF-76 · carpeta pendiente", () => {
  it("C11 · aviso con el motivo", () => {
    const uno = render(<CarpetaPendiente job={trabajo()} puedeEditar onJob={vi.fn()} />);
    expect(texto()).toMatch(AVISO);
    expect(texto()).toContain(DETALLE);
    expect(boton("Volver a guardar").disabled).toBe(false);
    uno.unmount();

    for (const outputs of [[salida()], [salida({ folderError: { reason: "Ruta no permitida", attempts: 0 }, replacedBy: "out_nueva" })]]) {
      const r = render(<CarpetaPendiente job={trabajo(outputs)} puedeEditar onJob={vi.fn()} />);
      expect(r.container.innerHTML).toBe("");
      r.unmount();
    }
  });

  it("C12 · volver a guardar con progreso", async () => {
    let resolver!: (j: unknown) => void;
    mock.saveOutputToFolder.mockReturnValue(new Promise((ok) => (resolver = ok)));
    const onJob = vi.fn();
    const u = userEvent.setup();
    render(<CarpetaPendiente job={trabajo()} puedeEditar onJob={onJob} />);
    await u.click(boton("Volver a guardar"));
    expect(boton("Guardando…").disabled).toBe(true);
    await u.click(boton("Guardando…"));
    expect(mock.saveOutputToFolder).toHaveBeenCalledTimes(1);
    expect(mock.saveOutputToFolder).toHaveBeenCalledWith("job_prueba", "out_prueba");
    const guardado = trabajo([salida({ deliveredTo: "Clientes/Documento Prueba.docx" })]);
    resolver(guardado);
    await waitFor(() => expect(onJob).toHaveBeenCalledWith(guardado));
    expect(onJob).toHaveBeenCalledTimes(1);
  });

  it("C13 · error al volver a guardar", async () => {
    const u = userEvent.setup();
    for (const [status, mensaje] of [[0, RED], [403, "Tu rol no permite esta acción"]] as const) {
      mock.saveOutputToFolder.mockReset().mockRejectedValue(new ApiError(status, mensaje));
      const onJob = vi.fn();
      render(<CarpetaPendiente job={trabajo()} puedeEditar onJob={onJob} />);
      await u.click(boton("Volver a guardar"));
      expect(await screen.findByText(mensaje)).toBeTruthy();
      expect(boton("Volver a guardar").disabled).toBe(false);
      expect(onJob).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("C14 · el lector solo ve el aviso", () => {
    render(<CarpetaPendiente job={trabajo()} puedeEditar={false} onJob={vi.fn()} />);
    expect(texto()).toMatch(AVISO);
    expect(texto()).toContain(DETALLE);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
