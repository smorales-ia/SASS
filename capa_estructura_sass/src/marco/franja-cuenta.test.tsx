// @vitest-environment jsdom
/**
 * RF-40 · Franjas de estado de la cuenta del marco (C17 a C20), con el SDK y `next/navigation` simulados.
 * Sin red ni base real. Datos inventados. Se monta el `FranjaCuenta` de `src/marco/franja-cuenta.tsx`, sin props.
 */
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: {
      account: vi.fn(),
      resendVerification: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { FranjaCuenta } from "./franja-cuenta";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function controlada<T>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, mal) => {
    resolver = ok;
    rechazar = mal;
  });
  return { promesa, resolver, rechazar };
}

type FranjaT = { tipo: string; texto: string; accion?: { etiqueta: string; href: string } };

const cuenta = (franjas: FranjaT[]) => ({
  estado: "activa",
  plan: null,
  periodoInicio: "2026-12-05T15:00:00.000Z",
  periodoFin: "2027-01-05T15:00:00.000Z",
  uso: { trabajosMes: 0, miembros: 1 },
  limites: null,
  franjas,
  cancelarAlFinal: false,
});

const PLAN = "/configuracion/plan";
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const CORREO: FranjaT = { tipo: "correo_sin_verificar", texto: "Confirma tu correo" };

const PAGO: FranjaT = { tipo: "pago_pendiente", texto: "No pudimos cobrar tu plan", accion: { etiqueta: "Actualizar medio de pago", href: PLAN } };
const CUOTA_100: FranjaT = {
  tipo: "cuota",
  texto: "Llegaste al límite de 30 trabajos de este mes. Podrás iniciar trabajos nuevos el 1 de enero o al cambiar de plan.",
  accion: { etiqueta: "Ver planes", href: PLAN },
};
const SUSPENDIDA: FranjaT = { tipo: "suspendida", texto: "Cuenta suspendida de prueba" };
const PRUEBA: FranjaT = { tipo: "prueba", texto: "Te quedan 9 días de prueba", accion: { etiqueta: "Elegir plan", href: PLAN } };
const CUOTA_80: FranjaT = {
  tipo: "cuota",
  texto: "Usaste 24 de 30 trabajos de este mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de enero.",
  accion: { etiqueta: "Ver planes", href: PLAN },
};

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
});
afterEach(() => cleanup());

const seccion = () => screen.findByRole("region", { name: "Estado de tu cuenta" });

function enOrden(contenedor: HTMLElement, textos: string[]) {
  const posiciones = textos.map((t) => contenedor.textContent?.indexOf(t) ?? -1);
  for (const p of posiciones) expect(p).toBeGreaterThanOrEqual(0);
  expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
}

describe("RF-40 · franjas de la cuenta", () => {
  it("C17 · franjas de estado de cuenta", async () => {
    // (a) pago pendiente y cuota al 100 %
    mock.account.mockResolvedValue(cuenta([PAGO, CUOTA_100]));
    render(<FranjaCuenta />);
    let region = await seccion();
    enOrden(region, [PAGO.texto, CUOTA_100.texto]);
    expect(within(region).getByRole("link", { name: "Actualizar medio de pago" }).getAttribute("href")).toBe(PLAN);
    expect(within(region).getByRole("link", { name: "Ver planes" }).getAttribute("href")).toBe(PLAN);
    expect(within(region).getByText(PAGO.texto).textContent).toContain("Importante: ");
    expect(within(region).getByText(CUOTA_100.texto).textContent).not.toContain("Importante");
    cleanup();

    // (b) solo suspendida, sin enlaces
    mock.account.mockReset();
    mock.account.mockResolvedValue(cuenta([SUSPENDIDA]));
    render(<FranjaCuenta />);
    region = await seccion();
    expect(within(region).getByText(SUSPENDIDA.texto).textContent).toContain("Importante: ");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    cleanup();

    // (c) prueba y cuota al 80 %
    mock.account.mockReset();
    mock.account.mockResolvedValue(cuenta([PRUEBA, CUOTA_80]));
    render(<FranjaCuenta />);
    region = await seccion();
    enOrden(region, [PRUEBA.texto, CUOTA_80.texto]);
    expect(within(region).getByRole("link", { name: "Elegir plan" }).getAttribute("href")).toBe(PLAN);
    expect(within(region).getByRole("link", { name: "Ver planes" }).getAttribute("href")).toBe(PLAN);
    expect(within(region).getByText(PRUEBA.texto).textContent).not.toContain("Importante");
    expect(within(region).getByText(CUOTA_80.texto).textContent).not.toContain("Importante");
  });

  it("C18 · franja de sesión de soporte", async () => {
    const soporte: FranjaT = { tipo: "soporte", texto: "Sesión de soporte de Operador Prueba · solo lectura · termina a las 15:30" };
    mock.account.mockResolvedValue(cuenta([soporte, PRUEBA]));
    render(<FranjaCuenta />);

    const region = await seccion();
    const fila = (await screen.findByText(soporte.texto)).closest('[role="status"]') as HTMLElement;
    expect(fila).not.toBeNull();
    expect(region.contains(fila)).toBe(false);
    expect(fila.className).toContain("sticky");
    expect(fila.className).toContain("top-0");
    expect(fila.textContent).toContain(soporte.texto);
    expect(within(region).getByText(PRUEBA.texto)).toBeTruthy();
  });

  it("C19 · sin franjas o sin cuenta no se dibuja nada", async () => {
    for (const preparar of [
      () => mock.account.mockResolvedValue(cuenta([])),
      () => mock.account.mockRejectedValue(new ApiError(0, SIN_CONEXION)),
    ]) {
      mock.account.mockReset();
      preparar();
      const { container } = render(<FranjaCuenta />);
      await waitFor(() => expect(mock.account).toHaveBeenCalledTimes(1));
      await act(async () => {});
      expect(container.textContent).toBe("");
      expect(container.querySelector("section")).toBeNull();
      expect(container.querySelector("a")).toBeNull();
      expect(container.querySelector("button")).toBeNull();
      cleanup();
    }
  });

  it("C20 · reenviar el enlace de confirmación", async () => {
    mock.account.mockResolvedValue(cuenta([CORREO]));
    const pendiente = controlada<{ ok: true }>();
    mock.resendVerification.mockImplementation(() => pendiente.promesa);
    render(<FranjaCuenta />);
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole("button", { name: "Reenviar" }));
    const enVuelo = await screen.findByRole("button", { name: "Reenviando…" });
    expect((enVuelo as HTMLButtonElement).disabled).toBe(true);
    expect(mock.resendVerification).toHaveBeenCalledTimes(1);

    pendiente.resolver({ ok: true });
    const estado = await screen.findByRole("status");
    expect(estado.textContent).toContain("Te enviamos un enlace nuevo. Revisa también la carpeta de spam.");
    cleanup();

    mock.resendVerification.mockReset();
    mock.resendVerification.mockRejectedValue(new ApiError(429, "Demasiados intentos. Espera unos minutos y vuelve a intentar."));
    render(<FranjaCuenta />);
    await usuario.click(await screen.findByRole("button", { name: "Reenviar" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Demasiados intentos. Espera unos minutos y vuelve a intentar.");
    const boton = await screen.findByRole("button", { name: "Reenviar" });
    expect((boton as HTMLButtonElement).disabled).toBe(false);
  });
});
