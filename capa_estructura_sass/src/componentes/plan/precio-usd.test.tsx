// @vitest-environment jsdom
/**
 * #67 · RF-44 · precio en dólares en la tarjeta pública, en Plan y facturación, al contratar y en el historial (C21 a C24).
 * Sin red. Montos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/plan",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));

import { TarjetaPlan } from "../../publico/tarjeta-plan";
import { DialogoCambiarPlan } from "./dialogo-cambiar-plan";
import { DialogoContratar } from "./dialogo-contratar";
import { HistorialDeCobros } from "./historial-de-cobros";
import { PlanActual } from "./plan-actual";
import { SelectorDePlanes } from "./selector-de-planes";

const plan = (id: string, nombre: string, precioMensual: string, extra: Record<string, string> = {}) => ({
  id,
  nombre,
  descripcion: "",
  precioMensual,
  limites: { trabajosMes: 30, miembros: 3 },
  visible: true,
  orden: 1,
  ...extra,
});
const ESTUDIO = plan("estudio", "Estudio", "49000", { precioIva: "9310", precioTotal: "58310", precioUsd: "49.00" });
const PROFESIONAL = plan("profesional", "Profesional", "99000", { precioIva: "18810", precioTotal: "117810", precioUsd: "99.00" });
const SOLO_CLP = plan("estudio", "Estudio", "49000", { precioIva: "9310", precioTotal: "58310" });
const NOTA = "Los impuestos de tu país se calculan al pagar.";
const EN_USD = /US\$ 49\.00\s*al mes/;

const plano = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");
const nada = async () => {};

afterEach(cleanup);

describe("#67 RF-44 · precios en dólares", () => {
  it("C21 · precios en dólares", () => {
    render(<TarjetaPlan plan={ESTUDIO} hrefCrearCuenta="/crear-cuenta" hrefContacto="/contacto" />);
    expect(plano(document.body)).toMatch(EN_USD);
    expect(plano(document.body)).toContain(NOTA);
    expect(plano(document.body)).not.toContain("+ IVA");
    expect(plano(document.body)).not.toContain("$49.000");
    cleanup();

    render(<TarjetaPlan plan={SOLO_CLP} hrefCrearCuenta="/crear-cuenta" hrefContacto="/contacto" />);
    expect(screen.getByText("$49.000")).toBeTruthy();
    expect(screen.getByText("+ IVA")).toBeTruthy();
    expect(plano(document.body)).not.toContain("US$");
    expect(plano(document.body)).not.toContain(NOTA);
  });

  it("C22 · Plan y facturación en dólares", () => {
    const revisar = (el: Element, donde: string) => {
      expect(plano(el), donde).toMatch(EN_USD);
      expect(plano(el), donde).toContain(NOTA);
      expect(plano(el), donde).not.toContain("+ IVA");
      expect(plano(el), donde).not.toContain("$49.000");
    };
    const cuenta = { estado: "activa", plan: ESTUDIO, periodoInicio: "2026-12-05T15:00:00.000Z", periodoFin: "2027-01-05T15:00:00.000Z", uso: { trabajosMes: 1, miembros: 1 }, limites: ESTUDIO.limites, franjas: [], cancelarAlFinal: false } as never;
    render(<PlanActual productName="Producto Prueba" cuenta={cuenta} />);
    revisar(document.body, "plan actual");
    cleanup();

    render(<SelectorDePlanes productName="Producto Prueba" planes={[ESTUDIO]} onElegir={() => {}} />);
    revisar(document.body, "selector");
    cleanup();

    render(<DialogoCambiarPlan open onOpenChange={() => {}} planActual={PROFESIONAL} planNuevo={ESTUDIO} miembrosActuales={1} onCambiar={nada} />);
    revisar(screen.getByRole("dialog"), "cambiar plan");
    expect(plano(screen.getByRole("dialog"))).toMatch(/US\$ 99\.00\s*al mes/);
  });

  it("C23 · contratar en dólares", async () => {
    const onContratar = vi.fn(() => new Promise<never>(() => {}));
    render(<DialogoContratar open onOpenChange={() => {}} productName="Producto Prueba" plan={ESTUDIO} perfilCompleto empresaHref="/configuracion/empresa" onContratar={onContratar} />);
    const d = screen.getByRole("dialog");
    for (const fila of ["Neto mensual", "IVA", "Total mensual"]) expect(within(d).queryByText(fila), fila).toBeNull();
    expect(plano(within(d).getByText("Precio").parentElement!)).toMatch(EN_USD);
    expect(plano(d)).toContain(NOTA);

    await userEvent.setup({ pointerEventsCheck: 0 }).click(within(d).getByRole("button", { name: "Continuar al pago" }));
    await waitFor(() => expect(onContratar).toHaveBeenCalledTimes(1));
    expect((within(d).getByRole("button", { name: "Preparando el pago…" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("C24 · historial con dos monedas", () => {
    const cobros = [
      { id: "cob_usd", fecha: "2027-01-10", periodo: "2027-01", monto: "49.00", moneda: "USD", estado: "pagado" },
      { id: "cob_clp", fecha: "2026-12-10", periodo: "2026-12", monto: "49000", moneda: "CLP", estado: "pagado" },
    ] as never;
    render(<HistorialDeCobros cobros={cobros} onDescargarFactura={nada} />);
    // tabla y tarjetas móviles: cada monto sale en las dos
    expect(screen.queryAllByText("US$ 49.00")).toHaveLength(2);
    expect(screen.queryAllByText("$49.000")).toHaveLength(2);
    expect(screen.queryAllByText("$49")).toHaveLength(0);
  });
});
