// @vitest-environment jsdom
/**
 * RF-41 · marco, sesión y resumen de la consola (C25 a C27), con `next/navigation`, `sonner` y el SDK simulados.
 * Sin red ni base real. Datos inventados. «En vuelo» = la promesa sigue pendiente hasta que la prueba la resuelve.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { router, toast } = vi.hoisted(() => ({
  router: vi.fn(),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: router, push: router, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("sonner", () => ({ toast, Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  const f = () => vi.fn();
  return {
    ...real,
    api: {
      pack: f(),
      plataforma: {
        me: f(), summary: f(), orgs: f(), org: f(), plans: f(), payments: f(), notifications: f(), audit: f(), operators: f(),
        setupInfo: f(), completeSetup: f(), login: f(), verifyCode: f(), logout: f(),
        orgAction: f(), impersonate: f(), createPlan: f(), updatePlan: f(), voidPayment: f(), uploadInvoice: f(),
        retryNotification: f(), inviteOperator: f(), deactivateOperator: f(),
      },
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { ContenedorPlataforma } from "./contenedor";
import { formatoFechaHora } from "../lib/formato";
type PantallaPlataforma = Parameters<typeof ContenedorPlataforma>[0]["pantalla"];

const sdk = api as unknown as { pack: ReturnType<typeof vi.fn>; plataforma: Record<string, ReturnType<typeof vi.fn>> };
const p = sdk.plataforma;

const E401 = "Tu sesión terminó. Vuelve a entrar.";
const OLGA = { nombre: "Olga Prueba", email: "olga@prueba.test" };

function controlada<T = void>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, mal) => {
    resolver = ok;
    rechazar = mal;
  });
  return { promesa, resolver, rechazar };
}

const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const dibujar = (pantalla: PantallaPlataforma) => render(<ContenedorPlataforma pantalla={pantalla} hrefInicio="/inicio-prueba" />);
const lleva = (destino: string) => waitFor(() => expect(router).toHaveBeenCalledWith(destino));

beforeEach(() => {
  router.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  sdk.pack.mockReset().mockResolvedValue({ branding: { productName: "Producto Prueba" } });
  for (const f of Object.values(p)) f.mockReset();
});
afterEach(() => cleanup());

describe("RF-41 · marco y sesión de la consola", () => {
  it("C25 · marco con el operador de la sesión", async () => {
    const u = userEvent.setup();
    const salida = controlada();
    p.me.mockResolvedValue(OLGA);
    p.payments.mockResolvedValue([]);
    p.logout.mockReturnValue(salida.promesa);
    dibujar({ tipo: "cobros" });

    await waitFor(() => expect(texto()).toContain("Olga Prueba"));
    const esperados: Array<[string, string]> = [
      ["Resumen", "/plataforma"],
      ["Empresas", "/plataforma/empresas"],
      ["Planes", "/plataforma/planes"],
      ["Cobros", "/plataforma/cobros"],
      ["Avisos", "/plataforma/avisos"],
      ["Bitácora", "/plataforma/bitacora"],
      ["Operadores", "/plataforma/operadores"],
    ];
    const enlaces = esperados.map(([nombre]) => screen.getByRole("link", { name: nombre }));
    esperados.forEach(([, href], i) => expect(enlaces[i].getAttribute("href")).toBe(href));
    for (let i = 1; i < enlaces.length; i++) {
      expect(enlaces[i - 1].compareDocumentPosition(enlaces[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    enlaces.forEach((a, i) => expect(a.getAttribute("aria-current"), esperados[i][0]).toBe(esperados[i][0] === "Cobros" ? "page" : null));

    expect(texto()).toContain("Producto Prueba");
    expect(texto()).toContain("Olga Prueba");
    expect(texto()).toContain("olga@prueba.test");
    expect(texto()).toContain("Ir al contenido");
    expect(screen.getByRole("button", { name: "Abrir menú" })).not.toBeNull();

    await u.click(screen.getByRole("button", { name: "Salir" }));
    const saliendo = screen.getByRole("button", { name: "Saliendo…" }) as HTMLButtonElement;
    expect(saliendo.disabled).toBe(true);
    expect(router).not.toHaveBeenCalledWith("/plataforma/entrar");

    salida.resolver();
    await lleva("/plataforma/entrar");
    expect(p.logout).toHaveBeenCalledTimes(1);
  });

  it("C26 · sin sesión de operador va a entrar", async () => {
    p.me.mockRejectedValue(new ApiError(401, E401));
    dibujar({ tipo: "resumen" });
    await lleva("/plataforma/entrar");
    expect(p.summary).not.toHaveBeenCalled();
    cleanup();

    router.mockReset();
    dibujar({ tipo: "empresa", id: "org_1" });
    await lleva("/plataforma/entrar");
    expect(p.org).not.toHaveBeenCalled();
    cleanup();

    router.mockReset();
    p.me.mockReset();
    dibujar({ tipo: "entrar" });
    await waitFor(() => expect(texto()).toContain("Entrar a la plataforma"));
    expect(p.me).not.toHaveBeenCalled();
    expect(router).not.toHaveBeenCalled();
    cleanup();

    router.mockReset();
    p.me.mockResolvedValue(OLGA);
    p.summary.mockRejectedValue(new ApiError(401, E401));
    dibujar({ tipo: "resumen" });
    await lleva("/plataforma/entrar");
    expect(p.summary).toHaveBeenCalled();
  });

  it("C27 · resumen con montos como texto", async () => {
    const u = userEvent.setup();
    p.me.mockResolvedValue(OLGA);
    p.summary.mockResolvedValue({
      porEstado: { prueba: 3, activa: 12, pago_pendiente: 1, suspendida: 2 },
      altas30: 4,
      ingresoMensual: "1234567890123456789",
      cobrosMes: "98000",
    });
    dibujar({ tipo: "resumen" });

    await waitFor(() => expect(texto()).toContain("Empresas activas"));
    for (const t of ["Resumen", "Empresas activas", "12", "2 suspendidas", "En prueba", "3", "Con pago pendiente", "1", "Ingreso mensual recurrente", "$1.234.567.890.123.456.789", "Altas de los últimos 30 días", "4", "Cobros del mes", "$98.000"]) {
      expect(texto(), t).toContain(t);
    }
    expect(texto()).not.toContain("Pruebas que terminan esta semana");
    expect(texto()).not.toContain("Pagos pendientes");
    cleanup();

    p.summary.mockReset().mockReturnValue(controlada().promesa);
    dibujar({ tipo: "resumen" });
    await waitFor(() => expect(texto()).toContain("Cargando resumen…"));
    cleanup();

    p.summary.mockReset().mockRejectedValue(new ApiError(500, "Algo no salió bien. Inténtalo de nuevo."));
    dibujar({ tipo: "resumen" });
    await waitFor(() => expect(texto()).toContain("Algo no salió bien. Inténtalo de nuevo."));
    expect(p.summary).toHaveBeenCalledTimes(1);
    await u.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(p.summary).toHaveBeenCalledTimes(2));
  });
});

describe("#64 RF-49 · último respaldo en el resumen", () => {
  const BASE = {
    porEstado: { prueba: 3, activa: 12, pago_pendiente: 1, suspendida: 2 },
    altas30: 4,
    ingresoMensual: "1234567890123456789",
    cobrosMes: "98000",
  };
  const AVISO = "Pasaron más de 48 horas sin un respaldo.";
  const FECHA = "2026-12-11T15:00:00.000Z";
  const conRespaldo = (bytes: number) => ({ ...BASE, respaldo: { ultimo: { archivo: "respaldo-2026-12-11.json.gz", fecha: FECHA, bytes }, atrasado: false } });

  async function resumen(valor: unknown) {
    p.me.mockResolvedValue(OLGA);
    p.summary.mockReset().mockResolvedValue(valor);
    dibujar({ tipo: "resumen" });
    await waitFor(() => expect(texto()).toContain("Empresas activas"));
  }

  it("RF-49 · C17 · último respaldo en el resumen", async () => {
    await resumen(conRespaldo(1572864));
    // los espacios se normalizan igual que en `texto()`
    for (const t of ["Último respaldo", formatoFechaHora(FECHA).replace(/\s+/g, " "), "1,5 MB"]) expect(texto(), t).toContain(t);
    expect(texto()).not.toContain(AVISO);
    cleanup();

    await resumen(conRespaldo(2457));
    expect(texto()).toContain("2,4 KB");
    cleanup();

    await resumen(BASE);
    expect(texto()).not.toContain("Último respaldo");
  });

  it("RF-49 · C18 · sin respaldos y atrasado", async () => {
    await resumen({ ...BASE, respaldo: { ultimo: null, atrasado: true } });
    for (const t of ["Último respaldo", "Sin respaldos", AVISO]) expect(texto(), t).toContain(t);
  });
});
