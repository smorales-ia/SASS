// @vitest-environment jsdom
/**
 * RF-50 · «Continuar con Google» en las pantallas de acceso (C19 a C24). SDK y `next/navigation` simulados; las
 * variables de Google, con valores inventados. Sin red.
 */
import type { ComponentType, ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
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
    api: { login: vi.fn(), register: vi.fn(), trialDays: vi.fn(), invitation: vi.fn(), acceptInvitation: vi.fn(), googleSignup: vi.fn() },
  };
});

import { ApiError, api } from "@capabase/core/client";
import Acceso from "../rutas/acceso";
import CrearCuenta from "../rutas/crear-cuenta";
import Entrar from "../rutas/entrar";
import { FormCrearCuenta } from "./form-crear-cuenta";
import { FormEntrar } from "./form-entrar";
import { TarjetaInvitacion } from "./tarjeta-invitacion";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const BOTON = "Continuar con Google";
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const INVITACION = { empresa: "Empresa Prueba", invitador: "Ana Prueba", rol: "editor" as const, email: "persona@prueba.cl" };
const nicho = { productName: "Producto Prueba", hrefInicio: "/inicio" };

type Ruta = (p: Record<string, unknown>) => ReactElement | Promise<ReactElement>;

async function montar(Pagina: unknown, searchParams: Record<string, string> = {}, extra: Record<string, unknown> = {}) {
  const el = await (Pagina as Ruta)({ ...nicho, ...extra, searchParams: Promise.resolve(searchParams) });
  return render(el);
}
const montarAcceso = (tramo: string, searchParams: Record<string, string>, extra: Record<string, unknown> = {}) =>
  montar(Acceso, searchParams, { ...extra, params: Promise.resolve({ ruta: [tramo] }) });

const enlaceGoogle = () => screen.getByRole("link", { name: BOTON }).getAttribute("href")!;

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

describe("RF-50 · Google en las pantallas de acceso", () => {
  it("C19 · botón solo con hrefGoogle", () => {
    const href = "/api/auth/google?x=1";
    const Entrada = FormEntrar as unknown as ComponentType<Record<string, unknown>>;
    const Alta = FormCrearCuenta as unknown as ComponentType<Record<string, unknown>>;
    const Tarjeta = TarjetaInvitacion as unknown as ComponentType<Record<string, unknown>>;
    const pantallas = [
      (p: Record<string, unknown>) => <Entrada productName="Producto Prueba" hrefOlvide="/o" hrefCrearCuenta="/c" onEntrar={async () => {}} {...p} />,
      (p: Record<string, unknown>) => <Alta productName="Producto Prueba" hrefEntrar="/entrar" diasPrueba={0} onCrear={async () => {}} {...p} />,
      (p: Record<string, unknown>) => <Tarjeta productName="Producto Prueba" estado="vigente" invitacion={INVITACION} onAceptar={async () => {}} {...p} />,
    ];
    for (const pantalla of pantallas) {
      const con = render(pantalla({ hrefGoogle: href }));
      expect(enlaceGoogle()).toBe(href);
      con.unmount();
      const sin = render(pantalla({}));
      expect(screen.queryByText(BOTON)).toBeNull();
      sin.unmount();
    }
  });

  it("C20 · rutas según el interruptor", async () => {
    await montar(Entrar, { volver: "/operaciones/abc" });
    expect(enlaceGoogle()).toBe("/api/auth/google?volver=%2Foperaciones%2Fabc");
    cleanup();
    await montar(CrearCuenta);
    expect(enlaceGoogle()).toBe("/api/auth/google?volver=%2Finicio");
    cleanup();
    await montarAcceso("invitacion", { t: "tok-prueba" });
    await screen.findByRole("button", { name: "Aceptar invitación" });
    const url = new URL(enlaceGoogle(), "https://app.prueba.cl");
    expect(url.pathname).toBe("/api/auth/google");
    expect(url.searchParams.get("invitacion")).toBe("tok-prueba");
    expect(url.searchParams.get("volver")).toBe("/inicio");
    cleanup();

    for (const vacia of ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]) {
      vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
      vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
      vi.stubEnv(vacia, "");
      await montar(Entrar, { volver: "/operaciones/abc" });
      expect(screen.getByLabelText("Correo")).toBeTruthy();
      expect(screen.queryByText(BOTON), vacia).toBeNull();
      cleanup();
      await montar(CrearCuenta);
      expect(screen.getByLabelText("Correo")).toBeTruthy();
      expect(screen.queryByText(BOTON), vacia).toBeNull();
      cleanup();
      await montarAcceso("invitacion", { t: "tok-prueba" });
      await screen.findByRole("button", { name: "Aceptar invitación" });
      expect(screen.queryByText(BOTON), vacia).toBeNull();
      cleanup();
    }
  });

  it("C21 · errores de la vuelta en Entrar", async () => {
    const casos: Array<[string, string]> = [
      ["google", "Algo no salió bien. Inténtalo de nuevo."],
      ["google_correo", "Google no ha verificado ese correo. Verifícalo en tu cuenta de Google y vuelve a intentar."],
    ];
    for (const [error, texto] of casos) {
      await montar(Entrar, { error });
      expect(screen.getByRole("alert").textContent).toContain(texto);
      expect(document.body.textContent).not.toContain("Confirma tu correo para continuar");
      cleanup();
    }
    await montar(Entrar, { error: "otro" });
    expect(screen.getByLabelText("Correo")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("C22 · invitación con otro correo", async () => {
    await montarAcceso("invitacion", { t: "tok-prueba", error: "google_otro_correo" });
    expect(await screen.findByText("Esta invitación es para persona@prueba.cl. Entra con la cuenta de Google de ese correo.")).toBeTruthy();
    expect(screen.getByLabelText("Tu nombre")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Aceptar invitación" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("C23 · pide el nombre de la empresa", async () => {
    await montarAcceso("google", { volver: "/operaciones/abc" }, { lineasAcceso: ["Línea del marco"] });
    expect(screen.getByText("Crea tu cuenta en Producto Prueba")).toBeTruthy();
    expect(screen.getByText("Línea del marco")).toBeTruthy();
    expect(screen.getByLabelText("Nombre de la empresa")).toBeTruthy();
    await userEvent.setup().click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByText("Escribe el nombre de tu empresa.")).toBeTruthy();
    expect(mock.googleSignup).not.toHaveBeenCalled();
  });

  it("C24 · crear la cuenta con feedback", async () => {
    const u = userEvent.setup();
    const enviar = async () => {
      await montarAcceso("google", { volver: "/operaciones/abc" });
      await u.type(screen.getByLabelText("Nombre de la empresa"), "Empresa Prueba");
      await u.click(screen.getByRole("button", { name: "Crear cuenta" }));
    };
    const enVuelo = () => (screen.getByRole("button", { name: "Creando cuenta…" }) as HTMLButtonElement).disabled;

    let resolver!: (v: unknown) => void;
    mock.googleSignup.mockReturnValue(new Promise((ok) => (resolver = ok)));
    await enviar();
    expect(mock.googleSignup).toHaveBeenCalledTimes(1);
    expect(mock.googleSignup).toHaveBeenCalledWith("Empresa Prueba");
    expect(enVuelo()).toBe(true);
    expect(replace).not.toHaveBeenCalled();
    await act(async () => resolver({}));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/operaciones/abc"));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(enVuelo()).toBe(true);
    cleanup();

    for (const e of [new ApiError(409, "Ya existe una cuenta con ese correo"), new ApiError(0, SIN_CONEXION)]) {
      replace.mockReset();
      mock.googleSignup.mockReset();
      mock.googleSignup.mockRejectedValue(e);
      await enviar();
      expect((await screen.findByRole("alert")).textContent).toContain(e.message);
      expect((screen.getByRole("button", { name: "Crear cuenta" }) as HTMLButtonElement).disabled).toBe(false);
      expect(replace).not.toHaveBeenCalled();
      cleanup();
    }
  });
});
