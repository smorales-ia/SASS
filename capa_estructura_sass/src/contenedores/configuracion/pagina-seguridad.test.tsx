// @vitest-environment jsdom
/**
 * RF-38 · Seguridad con el SDK, `next/navigation` y `sonner` simulados (C23 a C25).
 * Sin red. Datos inventados.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/seguridad",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("sonner", () => ({ toast, Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: {
      me: vi.fn(),
      pack: vi.fn(),
      sessions: vi.fn(),
      closeSession: vi.fn(),
      closeOtherSessions: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaSeguridad } from "./pagina-seguridad";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function controlada<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((ok) => {
    resolver = ok;
  });
  return { promesa, resolver };
}

const SESION_FIREFOX = { id: "s2", dispositivo: "Firefox en Windows", ip: "10.0.0.2", ultimoUso: "2026-01-02T10:00:00.000Z", actual: false };
const SESION_CHROME = { id: "s1", dispositivo: "Chrome en macOS", ip: "10.0.0.1", ultimoUso: "2026-01-03T10:00:00.000Z", actual: true };

function preparar(sesiones = [SESION_FIREFOX, SESION_CHROME]) {
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "lector", correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.sessions.mockResolvedValue(sesiones.map((s) => ({ ...s })));
  mock.closeSession.mockResolvedValue({ ok: true });
  mock.closeOtherSessions.mockResolvedValue({ ok: true });
}

async function avisoSalio(texto: string) {
  await waitFor(() => {
    const comoToast = toast.success.mock.calls.some((c) => c[0] === texto);
    expect(comoToast || (document.body.textContent ?? "").includes(texto), `aviso «${texto}»`).toBe(true);
  });
}

const botonCerrarFirefox = () =>
  (screen.getAllByRole("button", { name: /^Cerrar( sesión en Firefox en Windows)?$/ })[0]) as HTMLButtonElement;

async function montar() {
  render(<PaginaSeguridad />);
  await screen.findByText("Chrome en macOS");
}

beforeAll(() => {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
});

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  preparar();
});
afterEach(() => cleanup());

describe("RF-38 · Seguridad", () => {
  it("C23 · cerrar una sesión", async () => {
    const cierre = controlada<unknown>();
    mock.closeSession.mockReturnValue(cierre.promesa);
    const u = userEvent.setup();
    await montar();
    const texto = document.body.textContent ?? "";
    expect(texto.indexOf("Chrome en macOS")).toBeLessThan(texto.indexOf("Firefox en Windows"));
    expect(screen.getByText("Esta sesión")).toBeTruthy();
    expect(texto).toContain("En uso ahora");
    expect(screen.queryByRole("button", { name: /Chrome en macOS/ })).toBeNull();
    const filaActual = screen.getByText("Chrome en macOS").closest("li") as HTMLElement;
    expect(within(filaActual).queryByRole("button")).toBeNull();

    await u.click(botonCerrarFirefox());
    expect(mock.closeSession).toHaveBeenCalledTimes(1);
    expect(mock.closeSession).toHaveBeenCalledWith("s2");
    const pendiente = screen.getByRole("button", { name: "Cerrando…" }) as HTMLButtonElement;
    expect(pendiente.disabled).toBe(true);

    cierre.resolver({ ok: true });
    await avisoSalio("Cerramos la sesión en Firefox en Windows");
    await waitFor(() => expect(mock.sessions).toHaveBeenCalledTimes(2));
  });

  it("C24 · cerrar las demás", async () => {
    const cierre = controlada<unknown>();
    mock.closeOtherSessions.mockReturnValue(cierre.promesa);
    const u = userEvent.setup();
    await montar();
    await u.click(screen.getByRole("button", { name: "Cerrar todas las demás" }));
    const titulo = await screen.findByRole("heading", { name: "Cerrar las demás sesiones" });
    const dialogo = titulo.closest('[role="alertdialog"],[role="dialog"]') as HTMLElement;
    expect(dialogo).not.toBeNull();
    await u.click(within(dialogo).getByRole("button", { name: "Cerrar las demás" }));
    expect(mock.closeOtherSessions).toHaveBeenCalledTimes(1);
    expect((within(dialogo).getByRole("button", { name: "Cerrando…" }) as HTMLButtonElement).disabled).toBe(true);
    cierre.resolver({ ok: true });
    await avisoSalio("Cerramos tus demás sesiones");
    cleanup();

    preparar([SESION_CHROME]);
    await montar();
    expect(screen.queryByRole("button", { name: "Cerrar todas las demás" })).toBeNull();
  });

  it("C25 · error al cerrar", async () => {
    mock.closeSession.mockRejectedValue(new ApiError(404, "La sesión no existe"));
    const u = userEvent.setup();
    await montar();
    const fila = botonCerrarFirefox().closest("li") as HTMLElement;
    await u.click(botonCerrarFirefox());
    const alerta = await within(fila).findByRole("alert");
    expect(alerta.textContent).toContain("La sesión no existe");
    expect(mock.closeSession).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(botonCerrarFirefox().disabled).toBe(false));
  });
});
