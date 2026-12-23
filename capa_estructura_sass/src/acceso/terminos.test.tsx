// @vitest-environment jsdom
/**
 * #64 · RF-55 · aceptación de términos en las pantallas de acceso (C18 a C25), con el SDK y `next/navigation` simulados
 * y las variables de Google con valores inventados. Sin red. Datos inventados.
 */
import type { ComponentType, ReactElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: { login: vi.fn(), register: vi.fn(), trialDays: vi.fn(), invitation: vi.fn(), acceptInvitation: vi.fn(), googleSignup: vi.fn(), loginTotp: vi.fn() },
  };
});

import { ApiError, api } from "@capabase/core/client";
import Acceso from "../rutas/acceso";
import Entrar from "../rutas/entrar";
import { PaginaCrearCuenta, PaginaEntrar, PaginaInvitacion } from "./paginas";
import { TarjetaInvitacion } from "./tarjeta-invitacion";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const ACEPTAR = "Para crear la cuenta debes aceptar los términos y la política de privacidad.";
const CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const PASO = "Actualizamos los términos de servicio y la política de privacidad. Para continuar, revísalos y acéptalos.";
const CASILLA = /Acepto los términos y la política de privacidad/;
const INVITACION = { empresa: "Empresa Prueba", invitador: "Ana Prueba", rol: "editor" as const, email: "beto@prueba.cl" };
const HREFS = { hrefTerminos: "/terminos", hrefPrivacidad: "/privacidad" };
const nicho = { productName: "Producto Prueba", hrefInicio: "/inicio" };

type Componente = ComponentType<Record<string, unknown>>;
type Ruta = (p: Record<string, unknown>) => ReactElement | Promise<ReactElement>;
const CrearCuenta = PaginaCrearCuenta as unknown as Componente;
const PantallaEntrar = PaginaEntrar as unknown as Componente;
const Invitacion = PaginaInvitacion as unknown as Componente;
const Tarjeta = TarjetaInvitacion as unknown as Componente;

async function montar(Pagina: unknown, searchParams: Record<string, string>, extra: Record<string, unknown> = {}) {
  const el = await (Pagina as Ruta)({ ...nicho, ...HREFS, ...extra, searchParams: Promise.resolve(searchParams) });
  return render(el);
}

const boton = (nombre: string) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const casilla = () => screen.getByRole("checkbox", { name: CASILLA });
const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const hrefs = () => screen.getAllByRole("link").map((a) => a.getAttribute("href"));
function enlacesDeLaCasilla() {
  expect(screen.getByRole("link", { name: "términos" }).getAttribute("href")).toBe("/terminos");
  expect(screen.getByRole("link", { name: "política de privacidad" }).getAttribute("href")).toBe("/privacidad");
}

function controlada() {
  let resolver!: (v: unknown) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise((ok, no) => {
    resolver = ok;
    rechazar = no;
  });
  return { promesa, resolver, rechazar };
}

async function llenarCuenta(u: ReturnType<typeof userEvent.setup>) {
  await u.type(screen.getByLabelText("Nombre de la empresa"), "Empresa Prueba");
  await u.type(screen.getByLabelText("Tu nombre"), "Persona Prueba");
  await u.type(screen.getByLabelText("Correo"), "persona@prueba.cl");
  await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
}
const DATOS = { orgName: "Empresa Prueba", name: "Persona Prueba", email: "persona@prueba.cl", password: "clave-prueba-1" };

async function llegarAlPaso(u: ReturnType<typeof userEvent.setup>) {
  render(<PantallaEntrar {...nicho} {...HREFS} />);
  await u.type(screen.getByLabelText("Correo"), "persona@prueba.cl");
  await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
  await u.click(boton("Entrar"));
  return screen.findByRole("button", { name: "Aceptar y continuar" });
}

beforeAll(() => {
  (globalThis as unknown as Record<string, unknown>).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  replace.mockReset();
  mock.trialDays.mockResolvedValue(0);
  mock.invitation.mockResolvedValue(INVITACION);
  vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("RF-55 · términos en las pantallas de acceso", () => {
  it("C18 · crear cuenta pide la casilla", async () => {
    const u = userEvent.setup();
    render(<CrearCuenta {...nicho} {...HREFS} />);
    await llenarCuenta(u);
    await u.click(boton("Crear cuenta"));
    expect((casilla() as HTMLButtonElement).getAttribute("aria-checked")).toBe("false");
    enlacesDeLaCasilla();
    const error = screen.getByText(ACEPTAR);
    expect(casilla().compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(mock.register).not.toHaveBeenCalled();
  });

  it("C19 · crear cuenta envía la aceptación", async () => {
    const u = userEvent.setup();
    const c = controlada();
    mock.register.mockReturnValue(c.promesa);
    render(<CrearCuenta {...nicho} {...HREFS} />);
    await llenarCuenta(u);
    await u.click(casilla());
    await u.click(boton("Crear cuenta"));
    expect(mock.register).toHaveBeenCalledTimes(1);
    expect(mock.register).toHaveBeenCalledWith({ ...DATOS, aceptaTerminos: true });
    expect(boton("Creando cuenta…").disabled).toBe(true);
    await act(async () => c.rechazar(new ApiError(400, ACEPTAR)));
    expect(await screen.findByText(ACEPTAR)).toBeTruthy();
    expect(boton("Crear cuenta").disabled).toBe(false);
    cleanup();

    mock.register.mockReset().mockResolvedValue({});
    render(<CrearCuenta {...nicho} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    await llenarCuenta(u);
    await u.click(boton("Crear cuenta"));
    expect(mock.register).toHaveBeenCalledTimes(1);
    expect(mock.register.mock.calls[0][0]).toEqual(DATOS);
    expect(Object.keys(mock.register.mock.calls[0][0])).not.toContain("aceptaTerminos");
  });

  it("C20 · paso de términos al entrar", async () => {
    mock.login.mockResolvedValue({ terminosPendientes: true });
    await llegarAlPaso(userEvent.setup());
    expect(texto()).toContain(PASO);
    expect(hrefs()).toEqual(expect.arrayContaining(["/terminos", "/privacidad"]));
    expect(replace).not.toHaveBeenCalled();
  });

  it("C21 · aceptar y entrar con feedback", async () => {
    const u = userEvent.setup();
    const c = controlada();
    mock.login.mockResolvedValueOnce({ terminosPendientes: true }).mockReturnValueOnce(c.promesa);
    await u.click(await llegarAlPaso(u));
    expect(mock.login).toHaveBeenCalledTimes(2);
    expect(mock.login).toHaveBeenNthCalledWith(2, "persona@prueba.cl", "clave-prueba-1", { aceptaTerminos: true });
    expect(boton("Aceptando…").disabled).toBe(true);
    await act(async () => c.resolver({ user: {}, org: {} }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/inicio"));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(boton("Aceptando…").disabled).toBe(true);
    cleanup();

    replace.mockReset();
    mock.login.mockReset().mockResolvedValueOnce({ terminosPendientes: true }).mockRejectedValueOnce(new ApiError(0, CONEXION));
    await u.click(await llegarAlPaso(u));
    expect(await screen.findByText(CONEXION)).toBeTruthy();
    expect(boton("Aceptar y continuar").disabled).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it("C22 · paso de términos tras Google", async () => {
    await montar(Entrar, { terminos: "pendiente", volver: "/operaciones/abc" });
    expect(texto()).toContain(PASO);
    const url = new URL(screen.getByRole("link", { name: "Aceptar y continuar" }).getAttribute("href")!, "https://app.prueba.cl");
    expect(url.pathname).toBe("/api/auth/google");
    expect(url.searchParams.get("terminos")).toBe("1");
    expect(url.searchParams.get("volver")).toBe("/operaciones/abc");
  });

  it("C23 · empresa con Google pide la casilla", async () => {
    const u = userEvent.setup();
    mock.googleSignup.mockResolvedValue({});
    await montar(Acceso, {}, { params: Promise.resolve({ ruta: ["google"] }) });
    await u.type(screen.getByLabelText("Nombre de la empresa"), "Empresa Prueba");
    await u.click(boton("Crear cuenta"));
    expect(screen.getByText(ACEPTAR)).toBeTruthy();
    expect(mock.googleSignup).not.toHaveBeenCalled();
    await u.click(casilla());
    await u.click(boton("Crear cuenta"));
    expect(mock.googleSignup).toHaveBeenCalledTimes(1);
    expect(mock.googleSignup).toHaveBeenCalledWith("Empresa Prueba", true);
  });

  it("C24 · aceptar la invitación pide la casilla", async () => {
    const u = userEvent.setup();
    const c = controlada();
    mock.acceptInvitation.mockReturnValue(c.promesa);
    render(<Invitacion {...nicho} {...HREFS} token="tok-inv" />);
    await u.type(await screen.findByLabelText("Tu nombre"), "Beto Prueba");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-2");
    await u.click(boton("Aceptar invitación"));
    enlacesDeLaCasilla();
    const error = screen.getByText(ACEPTAR);
    expect(casilla().compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(mock.acceptInvitation).not.toHaveBeenCalled();
    await u.click(casilla());
    await u.click(boton("Aceptar invitación"));
    expect(mock.acceptInvitation).toHaveBeenCalledTimes(1);
    expect(mock.acceptInvitation).toHaveBeenCalledWith("tok-inv", { name: "Beto Prueba", password: "clave-prueba-2", aceptaTerminos: true });
    expect(boton("Aceptando…").disabled).toBe(true);
    await act(async () => c.rechazar(new ApiError(400, ACEPTAR)));
    expect(await screen.findByText(ACEPTAR)).toBeTruthy();
    expect(boton("Aceptar invitación").disabled).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it("C25 · invitación con Google pide la casilla", async () => {
    const hrefGoogle = "/api/auth/google?invitacion=tok-inv&volver=%2Finicio";
    const props = { productName: "Producto Prueba", estado: "vigente", invitacion: INVITACION, onAceptar: async () => {}, hrefGoogle };
    render(<Tarjeta {...props} {...HREFS} />);
    const enlace = () => screen.getByRole("link", { name: "Continuar con Google" });
    let sigue = true;
    act(() => {
      sigue = fireEvent.click(enlace());
    });
    expect(sigue).toBe(false);
    expect(screen.getByText(ACEPTAR)).toBeTruthy();

    await userEvent.setup().click(casilla());
    const url = new URL(enlace().getAttribute("href")!, "https://app.prueba.cl");
    expect(url.pathname).toBe("/api/auth/google");
    expect(url.searchParams.get("invitacion")).toBe("tok-inv");
    expect(url.searchParams.get("volver")).toBe("/inicio");
    expect(url.searchParams.get("terminos")).toBe("1");
    // se anota si la pantalla frenó el clic y después se frena aquí, para que jsdom no intente navegar
    let frenado: boolean | null = null;
    const anotar = (e: Event) => {
      frenado = e.defaultPrevented;
      e.preventDefault();
    };
    window.addEventListener("click", anotar);
    fireEvent.click(enlace());
    window.removeEventListener("click", anotar);
    expect(frenado).toBe(false);
    cleanup();

    render(<Tarjeta {...props} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(enlace().getAttribute("href")).toBe(hrefGoogle);
  });
});
