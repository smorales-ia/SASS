// @vitest-environment jsdom
/**
 * RF-34 · C8 a C11: las primitivas responden a clic y teclado en jsdom (Testing Library y user-event).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button, Switch } from "./index";

afterEach(() => cleanup());

describe("RF-34 · primitivas con DOM", () => {
  it("C8 · el botón responde al clic en jsdom", async () => {
    const fn = vi.fn();
    render(<Button onClick={fn}>Guardar</Button>);
    await userEvent.setup().click(screen.getByRole("button", { name: "Guardar" }));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("C9 · el botón deshabilitado no responde y conserva su texto", async () => {
    const fn = vi.fn();
    render(
      <Button disabled onClick={fn}>
        Guardando…
      </Button>,
    );
    const boton = screen.getByRole("button", { name: "Guardando…" });
    await userEvent.setup().click(boton);
    expect(fn).toHaveBeenCalledTimes(0);
    expect(boton.hasAttribute("disabled")).toBe(true);
    expect(boton.textContent).toBe("Guardando…");
  });

  it("C10 · el botón recibe el foco con el tabulador", async () => {
    render(<Button>Guardar</Button>);
    expect(document.activeElement).toBe(document.body);
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Guardar" }));
  });

  it("C11 · el interruptor de radix cambia con el clic en jsdom", async () => {
    render(<Switch aria-label="Recibir avisos" />);
    const interruptor = screen.getByRole("switch", { name: "Recibir avisos" });
    expect(interruptor.getAttribute("aria-checked")).toBe("false");
    await userEvent.setup().click(interruptor);
    expect(interruptor.getAttribute("aria-checked")).toBe("true");
  });
});
