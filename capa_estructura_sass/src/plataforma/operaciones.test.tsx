// @vitest-environment jsdom
/**
 * #64 · RF-56 · la consola nombra la unidad del cupo con la del pack; sin ella dice «trabajos». SDK, `sonner` y
 * `next/navigation` simulados. Sin red ni base real. Datos inventados.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/planes",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));
vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { pack: vi.fn(), plataforma: { me: vi.fn(), plans: vi.fn() } } };
});

import { api } from "@capabase/core/client";
import { ContenedorPlataforma } from "./contenedor";
import { DetalleEmpresa } from "./detalle-empresa";
import { ListaPlanes } from "./lista-planes";

const sdk = api as unknown as { pack: ReturnType<typeof vi.fn>; plataforma: Record<string, ReturnType<typeof vi.fn>> };
const PLAN = { id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 100, miembros: 10 }, visible: true, orden: 1 };
const DATOS = {
  empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" },
  suscripcion: { id: "sus_1", orgId: "org_1", planId: "profesional", estado: "activa", pruebaHasta: "2026-12-20T12:00:00.000Z", periodoInicio: "2026-12-01T12:00:00.000Z", periodoFin: "2027-01-01T12:00:00.000Z" },
  plan: PLAN,
  perfilFacturacion: null,
  uso: { trabajosMes: 12, miembros: 4 },
  limites: PLAN.limites,
  miembros: [],
  cobros: [],
  avisos: [],
  bitacora: [],
};
const nada = async () => {};
const manejadores = { onSuspender: nada, onReactivar: nada, onCambiarPlan: nada, onExtenderPrueba: nada, onRegistrarPago: nada, onSincronizar: nada, onEntrarSoporte: nada };
const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");

beforeAll(() => {
  (globalThis as unknown as Record<string, unknown>).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

describe("RF-56 · la unidad en la consola", () => {
  it("C16 · consola con la unidad", async () => {
    const u = userEvent.setup({ pointerEventsCheck: 0 });
    for (const [plural, barra, campo] of [
      ["operaciones", "Operaciones este mes", "Operaciones por mes"],
      [undefined, "Trabajos este mes", "Trabajos por mes"],
    ] as const) {
      const extra = plural ? { jobNounPlural: plural } : {};
      render(<DetalleEmpresa {...({ datos: DATOS, planes: [PLAN], hrefVolver: "/plataforma/empresas", ...manejadores, ...extra } as any)} />);
      expect(texto()).toContain(barra);
      cleanup();

      render(<ListaPlanes {...({ planes: [PLAN], onGuardar: nada, ...extra } as any)} />);
      expect(texto()).toContain(campo); // encabezado de la columna
      await u.click(screen.getAllByRole("button", { name: "Editar Profesional" })[0]);
      expect(within(screen.getByRole("dialog")).getByLabelText(campo)).toBeTruthy();
      cleanup();
    }
  });

  it("C17 · la consola toma la unidad del pack", async () => {
    sdk.pack.mockResolvedValue({ branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } } });
    sdk.plataforma.me.mockResolvedValue({ nombre: "Olga Prueba", email: "olga@prueba.test" });
    sdk.plataforma.plans.mockResolvedValue([PLAN]);
    render(<ContenedorPlataforma pantalla={{ tipo: "planes" }} hrefInicio="/inicio-prueba" />);
    await waitFor(() => expect(screen.getByRole("columnheader", { name: "Operaciones por mes" })).toBeTruthy());
  });
});
