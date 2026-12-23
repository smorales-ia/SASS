// @vitest-environment jsdom
/**
 * RF-38 · Seguridad con el SDK, `next/navigation` y `sonner` simulados (C23 a C25).
 * RF-52 · tarjeta «Cierre por inactividad» (C15 a C18).
 * RF-51 · tarjeta «Segundo factor» (C29 a C33).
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
      totpSetup: vi.fn(),
      totpEnable: vi.fn(),
      totpDisable: vi.fn(),
      totpBackupCodes: vi.fn(),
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

describe("RF-51 · segundo factor en Seguridad", () => {
  const TITULO = "Segundo factor";
  const EXIGIR = "Exigir segundo factor a toda la empresa";
  const ERRADO = "El código no es válido. Revisa tu app de autenticación y vuelve a intentar.";
  const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
  const SECRETO = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
  const CODIGOS = Array.from({ length: 10 }, (_, i) => `AAAA-BBBB-CCCC-DDD${"ABCDEFGHIJ"[i]}`);

  function sesion(rol: string, segundoFactor: boolean, settings: Record<string, unknown> = {}) {
    preparar(undefined, rol, settings);
    mock.me.mockResolvedValue({
      user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: rol, correoVerificado: true, segundoFactor },
      org: { id: "o1", name: "Empresa Prueba", settings },
    });
  }

  async function tarjeta() {
    render(<PaginaSeguridad />);
    await screen.findByText("Chrome en macOS");
    return screen.findByRole("region", { name: TITULO });
  }
  const laTarjeta = () => screen.getByRole("region", { name: TITULO });
  const boton = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
  const estado = async (texto: string) => waitFor(() => expect(within(laTarjeta()).getByText(texto)).toBeTruthy());
  const codigos = async () => {
    const lista = await screen.findByRole("list", { name: "Códigos de respaldo" });
    for (const c of CODIGOS) expect(lista.textContent).toContain(c);
  };

  function diferida() {
    let resolver!: (v: unknown) => void;
    const promesa = new Promise((ok) => (resolver = ok));
    return { promesa, resolver };
  }

  it("C29 · activar el segundo factor", async () => {
    sesion("editor", false);
    const alta = diferida();
    const fin = diferida();
    mock.totpSetup.mockReturnValue(alta.promesa);
    mock.totpEnable.mockReturnValue(fin.promesa);
    const u = userEvent.setup();
    await tarjeta();
    await estado("No activo");
    expect(screen.queryByText(EXIGIR)).toBeNull();
    await u.click(boton("Activar segundo factor"));
    expect(boton("Preparando…").disabled).toBe(true);
    alta.resolver({ secret: SECRETO, otpauth: `otpauth://totp/Prueba:persona?secret=${SECRETO}&issuer=Prueba` });
    await u.type(await screen.findByLabelText("Primer código de tu app"), "123456");
    await u.click(boton("Confirmar"));
    expect(boton("Confirmando…").disabled).toBe(true);
    expect(mock.totpSetup).toHaveBeenCalledTimes(1);
    expect(mock.totpEnable).toHaveBeenCalledTimes(1);
    expect(mock.totpEnable).toHaveBeenCalledWith("123456");
    sesion("editor", true);
    fin.resolver({ backupCodes: CODIGOS });
    await codigos();
    await estado("Activo");
    expect(screen.queryByText(EXIGIR)).toBeNull();
  });

  it("C30 · código errado al activar", async () => {
    sesion("editor", false);
    mock.totpSetup.mockResolvedValue({ secret: SECRETO, otpauth: `otpauth://totp/Prueba:persona?secret=${SECRETO}&issuer=Prueba` });
    mock.totpEnable.mockRejectedValue(new ApiError(400, ERRADO));
    const u = userEvent.setup();
    await tarjeta();
    await u.click(boton("Activar segundo factor"));
    await u.type(await screen.findByLabelText("Primer código de tu app"), "123456");
    await u.click(boton("Confirmar"));
    expect((await screen.findByRole("alert")).textContent).toContain(ERRADO);
    await waitFor(() => expect(boton("Confirmar").disabled).toBe(false));
    expect(screen.queryByRole("list", { name: "Códigos de respaldo" })).toBeNull();
    expect(screen.getByText("No activo")).toBeTruthy();
  });

  it("C31 · un admin exige el segundo factor", async () => {
    const interruptor = () => screen.getByRole("switch", { name: EXIGIR }) as HTMLButtonElement;
    const marcado = () => interruptor().getAttribute("aria-checked");

    sesion("admin", false);
    const cambio = diferida();
    mock.updateSettings.mockReturnValue(cambio.promesa);
    const u = userEvent.setup();
    await tarjeta();
    expect(marcado()).toBe("false");
    await u.click(interruptor());
    expect(mock.updateSettings).toHaveBeenCalledTimes(1);
    expect(mock.updateSettings).toHaveBeenCalledWith({ exigirSegundoFactor: true });
    expect(interruptor().disabled).toBe(true);
    expect(within(laTarjeta()).getByText("Guardando…")).toBeTruthy();
    sesion("admin", false, { exigirSegundoFactor: true });
    cambio.resolver({ id: "o1", name: "Empresa Prueba", settings: { exigirSegundoFactor: true } });
    await waitFor(() => expect(interruptor().disabled).toBe(false));
    expect(marcado()).toBe("true");
    cleanup();

    sesion("admin", false);
    mock.updateSettings.mockReset();
    mock.updateSettings.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    await tarjeta();
    await u.click(interruptor());
    expect((await within(laTarjeta()).findByRole("alert")).textContent).toContain(SIN_CONEXION);
    await waitFor(() => expect(interruptor().disabled).toBe(false));
    expect(marcado()).toBe("false");
  });

  it("C32 · desactivar el propio segundo factor", async () => {
    const u = userEvent.setup();
    const enviar = async () => {
      await tarjeta();
      await estado("Activo");
      await u.click(boton("Desactivar segundo factor"));
      await u.type(await screen.findByLabelText("Código de tu app o de respaldo"), "123456");
      await u.click(boton("Desactivar"));
    };

    sesion("editor", true);
    const baja = diferida();
    mock.totpDisable.mockReturnValue(baja.promesa);
    await enviar();
    expect(boton("Desactivando…").disabled).toBe(true);
    expect(mock.totpDisable).toHaveBeenCalledTimes(1);
    expect(mock.totpDisable).toHaveBeenCalledWith("123456");
    sesion("editor", false);
    baja.resolver({ ok: true });
    await waitFor(() => expect(boton("Activar segundo factor")).toBeTruthy());
    await estado("No activo");
    cleanup();

    sesion("editor", true);
    mock.totpDisable.mockReset();
    mock.totpDisable.mockRejectedValue(new ApiError(400, ERRADO));
    await enviar();
    expect((await screen.findByRole("alert")).textContent).toContain(ERRADO);
    await waitFor(() => expect(boton("Desactivar").disabled).toBe(false));
    expect(screen.getByText("Activo")).toBeTruthy();
  });

  it("C33 · generar códigos con la exigencia activa", async () => {
    const u = userEvent.setup();
    const enviar = async () => {
      await tarjeta();
      expect(screen.queryByRole("button", { name: "Desactivar segundo factor" })).toBeNull();
      await u.click(boton("Generar códigos de respaldo nuevos"));
      await u.type(await screen.findByLabelText("Código de tu app o de respaldo"), "123456");
      await u.click(boton("Generar códigos"));
    };

    sesion("editor", true, { exigirSegundoFactor: true });
    const nuevos = diferida();
    mock.totpBackupCodes.mockReturnValue(nuevos.promesa);
    await enviar();
    expect(boton("Generando…").disabled).toBe(true);
    expect(mock.totpBackupCodes).toHaveBeenCalledTimes(1);
    expect(mock.totpBackupCodes).toHaveBeenCalledWith("123456");
    nuevos.resolver({ backupCodes: CODIGOS });
    await codigos();
    expect(screen.getByText("Guárdalos en un lugar seguro: cada uno sirve una vez.")).toBeTruthy();
    cleanup();

    const limite = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
    mock.totpBackupCodes.mockReset();
    mock.totpBackupCodes.mockRejectedValue(new ApiError(429, limite));
    await enviar();
    expect((await screen.findByRole("alert")).textContent).toContain(limite);
    await waitFor(() => expect(boton("Generar códigos").disabled).toBe(false));
  });
});
