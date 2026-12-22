// @vitest-environment jsdom
/**
 * RF-38 · Seguridad con el SDK, `next/navigation` y `sonner` simulados (C23 a C25).
 * RF-52 · tarjeta «Cierre por inactividad» (C15 a C18).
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
      updateSettings: vi.fn(),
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

function preparar(sesiones = [SESION_FIREFOX, SESION_CHROME], rol = "lector", settings: Record<string, unknown> = {}) {
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: rol, correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba", settings },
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

describe("RF-52 · cierre por inactividad", () => {
  const TITULO = "Cierre por inactividad";
  const ETIQUETA = "Cerrar una sesión sin uso después de";
  const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";

  async function tarjeta() {
    render(<PaginaSeguridad />);
    await screen.findByText("Chrome en macOS");
    return screen.findByRole("region", { name: TITULO });
  }
  const control = (t: HTMLElement) => within(t).getByRole("combobox", { name: ETIQUETA }) as HTMLButtonElement;
  const guardar = (t: HTMLElement) => within(t).getByRole("button", { name: "Guardar" }) as HTMLButtonElement;

  async function elegir(u: ReturnType<typeof userEvent.setup>, t: HTMLElement, opcion: string) {
    await u.click(control(t));
    await u.click(await screen.findByRole("option", { name: opcion }));
  }

  it("C15 · plazo actual", async () => {
    preparar(undefined, "admin");
    const u = userEvent.setup();
    const t = await tarjeta();
    expect(control(t).textContent).toContain("8 horas");
    expect(guardar(t).disabled).toBe(true);
    expect(screen.getByRole("heading", { name: "Sesiones activas" })).toBeTruthy();
    await u.click(control(t));
    const opciones = await screen.findAllByRole("option");
    expect(opciones.map((o) => o.textContent)).toEqual(["30 minutos", "1 hora", "8 horas", "Nunca"]);
  });

  it("C16 · guardar el plazo", async () => {
    preparar(undefined, "admin");
    const cambio = controlada<unknown>();
    mock.updateSettings.mockReturnValue(cambio.promesa);
    const u = userEvent.setup();
    const t = await tarjeta();
    await elegir(u, t, "30 minutos");
    await u.click(guardar(t));
    expect(mock.updateSettings).toHaveBeenCalledTimes(1);
    expect(mock.updateSettings).toHaveBeenCalledWith({ inactividadMinutos: 30 });
    const pendiente = within(t).getByRole("button", { name: "Guardando…" }) as HTMLButtonElement;
    expect(pendiente.disabled).toBe(true);
    cambio.resolver({ id: "o1", name: "Empresa Prueba", settings: { inactividadMinutos: 30 } });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Cierre por inactividad guardado"));
    const despues = screen.getByRole("region", { name: TITULO });
    expect(control(despues).textContent).toContain("30 minutos");
    await waitFor(() => expect(guardar(despues).disabled).toBe(true));
    expect(mock.updateSettings).toHaveBeenCalledTimes(1);
  });

  it("C17 · error al guardar el plazo", async () => {
    for (const e of [new ApiError(400, "Plazo de inactividad no válido"), new ApiError(0, SIN_CONEXION)]) {
      preparar(undefined, "admin");
      mock.updateSettings.mockReset();
      mock.updateSettings.mockRejectedValue(e);
      const u = userEvent.setup();
      const t = await tarjeta();
      await elegir(u, t, "1 hora");
      await u.click(guardar(t));
      const alerta = await within(t).findByRole("alert");
      expect(alerta.textContent).toContain(e.message);
      await waitFor(() => expect(guardar(t).disabled).toBe(false));
      expect(control(t).textContent).toContain("1 hora");
      expect(mock.updateSettings).toHaveBeenCalledTimes(1);
      expect(mock.updateSettings).toHaveBeenCalledWith({ inactividadMinutos: 60 });
      cleanup();
    }
  });

  it("C18 · sin admin solo se ve", async () => {
    for (const rol of ["lector", "editor"]) {
      preparar(undefined, rol, { inactividadMinutos: 60 });
      const t = await tarjeta();
      expect(control(t).textContent, rol).toContain("1 hora");
      expect(control(t).disabled, rol).toBe(true);
      expect(within(t).queryByRole("button", { name: "Guardar" }), rol).toBeNull();
      expect(mock.updateSettings).not.toHaveBeenCalled();
      cleanup();
    }
  });
});
