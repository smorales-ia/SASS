// @vitest-environment jsdom
/**
 * #92 · los diálogos de suspender y de registrar pago avisan cuando la cuenta tiene un cobro automático activo (C19, C20).
 * Sin red ni base. Datos inventados.
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/empresas",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

import { DetalleEmpresa } from "./detalle-empresa";

const AVISO_SUSPENDER = "El cobro automático sigue activo en la pasarela. Suspender no lo detiene.";
const AVISO_PAGO = "Esta cuenta tiene un cobro automático activo.";
const nada = async () => {};

const props = (cobroAutomatico: boolean): any => ({
  datos: {
    empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" },
    suscripcion: { id: "sus_1", orgId: "org_1", planId: "profesional", estado: "activa", pruebaHasta: "2026-12-20T12:00:00.000Z", periodoInicio: "2027-03-01T12:00:00.000Z", periodoFin: "2027-04-01T12:00:00.000Z" },
    plan: null,
    perfilFacturacion: null,
    uso: { trabajosMes: 1, miembros: 1 },
    limites: null,
    miembros: [],
    cobros: [],
    avisos: [],
    bitacora: [],
    cobroAutomatico,
  },
  planes: [],
  hrefVolver: "/plataforma/empresas",
  onSuspender: nada,
  onReactivar: nada,
  onCambiarPlan: nada,
  onExtenderPrueba: nada,
  onRegistrarPago: nada,
  onSincronizar: nada,
  onEntrarSoporte: nada,
  onTrabajoNocturno: nada,
});

beforeAll(() => {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
  (globalThis as unknown as Record<string, unknown>).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

/** Abre un diálogo desde el menú «Acciones» en un render nuevo */
async function abrir(cobroAutomatico: boolean, accion: RegExp): Promise<HTMLElement> {
  cleanup();
  const u = userEvent.setup({ pointerEventsCheck: 0 });
  render(<DetalleEmpresa {...props(cobroAutomatico)} />);
  await u.click(screen.getByRole("button", { name: "Acciones" }));
  await u.click(await screen.findByRole("menuitem", { name: accion }));
  return screen.findByRole("dialog");
}
const boton = (dialogo: HTMLElement) => dialogo.querySelector('button[type="submit"]')?.textContent?.trim();

describe("#92 · aviso de cobro automático en la consola", () => {
  it("C19 · con cobro automático los diálogos avisan", async () => {
    const suspender = await abrir(true, /^Suspender/);
    expect(within(suspender).getByRole("note").textContent).toContain(AVISO_SUSPENDER);
    expect(suspender.textContent).not.toContain(AVISO_PAGO);
    expect(boton(suspender)).toBe("Suspender");

    const pago = await abrir(true, /^Registrar pago/);
    expect(pago.textContent).toContain(AVISO_PAGO);
    expect(pago.textContent).not.toContain(AVISO_SUSPENDER);
    expect(boton(pago)).toBe("Registrar pago");
  });

  it("C20 · sin cobro automático no hay aviso", async () => {
    for (const [accion, texto] of [[/^Suspender/, "Suspender"], [/^Registrar pago/, "Registrar pago"]] as const) {
      const dialogo = await abrir(false, accion);
      // gemelo de presencia: el diálogo abierto es el de la acción
      expect(boton(dialogo)).toBe(texto);
      expect(document.body.textContent).not.toContain(AVISO_SUSPENDER);
      expect(document.body.textContent).not.toContain(AVISO_PAGO);
    }
  });
});
