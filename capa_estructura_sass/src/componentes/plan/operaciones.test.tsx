// @vitest-environment jsdom
/**
 * #64 · RF-56 · las pantallas de plan nombran la unidad del cupo con `jobNounPlural`; sin ella dicen «trabajos». SDK y
 * `next/navigation` simulados. Sin red ni base real. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/plan",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));
vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  const f = () => vi.fn();
  return {
    ...real,
    api: { me: f(), pack: f(), account: f(), plans: f(), payments: f(), billingProfile: f(), subscribe: f(), changePlan: f(), cancelPlan: f(), resumePlan: f(), paymentInvoice: f() },
  };
});

import { api } from "@capabase/core/client";
import { PaginaPlan } from "../../contenedores/configuracion-plan";
import { DialogoCambiarPlan } from "./dialogo-cambiar-plan";
import { DialogoContratar } from "./dialogo-contratar";
import { SelectorDePlanes } from "./selector-de-planes";
import { UsoDelPlan } from "./uso-del-plan";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const PLAN = { id: "estudio", nombre: "Estudio", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 2 };
const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const nada = async () => {};

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
});
afterEach(cleanup);

describe("RF-56 · la unidad en las pantallas de plan", () => {
  it("C12 · uso del plan con la unidad", () => {
    const props = { uso: { trabajosMes: 10, miembros: 1 }, limites: { trabajosMes: 10, miembros: 3 } };
    render(<UsoDelPlan {...props} jobNounPlural="operaciones" />);
    expect(texto()).toContain("Operaciones este mes");
    expect(texto()).toContain("Llegaste al límite de operaciones del mes. Cambia de plan o espera al próximo período.");
    expect(texto()).not.toContain("Trabajos");
    cleanup();

    render(<UsoDelPlan {...props} />);
    expect(texto()).toContain("Trabajos este mes");
  });

  it("C13 · tarjetas y diálogos con la unidad", () => {
    render(<SelectorDePlanes productName="Producto Prueba" planes={[PLAN]} onElegir={() => {}} jobNounPlural="operaciones" />);
    expect(texto()).toContain("30 operaciones al mes");
    cleanup();

    render(
      <DialogoContratar open onOpenChange={() => {}} productName="Producto Prueba" plan={PLAN} perfilCompleto empresaHref="/configuracion/empresa" onContratar={async () => ({ tipo: "instrucciones", texto: "x" })} jobNounPlural="operaciones" />,
    );
    expect(texto()).toContain("30 operaciones al mes, hasta 3 personas");
    cleanup();

    render(<DialogoCambiarPlan open onOpenChange={() => {}} planActual={null} planNuevo={PLAN} miembrosActuales={1} onCambiar={nada} jobNounPlural="operaciones" />);
    expect(texto()).toContain("30 operaciones · 3 personas");
  });

  it("C14 · el contenedor toma la unidad del pack", async () => {
    mock.me.mockResolvedValue({ user: { id: "u1", name: "Persona Prueba", email: "persona@prueba.test", role: "admin" }, org: { id: "o1", name: "Empresa Prueba" } });
    mock.account.mockResolvedValue({
      estado: "activa",
      plan: PLAN,
      periodoInicio: "2026-12-05T15:00:00.000Z",
      periodoFin: "2027-01-05T15:00:00.000Z",
      uso: { trabajosMes: 4, miembros: 1 },
      limites: PLAN.limites,
      franjas: [],
      cancelarAlFinal: false,
    });
    mock.plans.mockResolvedValue([PLAN]);
    mock.payments.mockResolvedValue([]);
    mock.billingProfile.mockResolvedValue({});

    mock.pack.mockResolvedValue({ branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } } });
    render(<PaginaPlan />);
    await waitFor(() => expect(texto()).toContain("Operaciones este mes"));
    cleanup();

    mock.pack.mockResolvedValue({ branding: { productName: "Producto Prueba" } });
    render(<PaginaPlan />);
    await waitFor(() => expect(screen.getByText("Trabajos este mes")).toBeTruthy());
  });
});
