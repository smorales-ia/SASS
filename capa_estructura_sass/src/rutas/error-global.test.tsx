// @vitest-environment jsdom
/**
 * #64 · RF-48 · C19 · pantalla de error global común. Sin red; datos inventados. El módulo se carga por ruta calculada:
 * así el caso falla por sí mismo mientras no exista.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement, type ComponentType } from "react";

type Props = { error: Error; reset: () => void; avisar: (e: unknown) => void };
const RUTA = "./error-global";
const cargar = async () => ((await import(/* @vite-ignore */ RUTA)) as { default: ComponentType<Props> }).default;

const MENSAJE = "Algo no salió bien. Inténtalo de nuevo.";
const texto = () => document.body.textContent ?? "";

afterEach(() => cleanup());

describe("#64 RF-48 · error global", () => {
  it("C19 · pantalla de error global y su aviso", async () => {
    const ErrorGlobal = await cargar();
    const u = userEvent.setup();
    const error = new Error("detalle-tecnico-prueba");
    const reset = vi.fn();
    const avisar = vi.fn();
    render(createElement(ErrorGlobal, { error, reset, avisar }));
    expect(texto()).toContain(MENSAJE);
    await u.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(avisar).toHaveBeenCalledTimes(1);
    expect(avisar).toHaveBeenCalledWith(error);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(texto()).not.toContain("detalle-tecnico-prueba");
    cleanup();

    const caido = vi.fn(() => {
      throw new Error("sentry caído");
    });
    render(createElement(ErrorGlobal, { error, reset, avisar: caido }));
    expect(caido).toHaveBeenCalledTimes(1);
    expect(texto()).toContain(MENSAJE);
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeTruthy();
  });
});
