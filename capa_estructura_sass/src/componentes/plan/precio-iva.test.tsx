// @vitest-environment jsdom
/**
 * #64 · RF-57 · precio neto con «+ IVA» en las pantallas de plan y la tarjeta pública. Sin red. Montos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/plan",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));

import { TarjetaPlan } from "../../publico/tarjeta-plan";
import { DialogoCambiarPlan } from "./dialogo-cambiar-plan";
import { DialogoContratar } from "./dialogo-contratar";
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
const PROFESIONAL = plan("profesional", "Profesional", "49000", { precioIva: "9310", precioTotal: "58310" });
const EMPRESA = plan("empresa", "Empresa", "190000");
const SIN_PRECIO = plan("inicial", "Inicial", "");

const plano = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");
const antes = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const nada = async () => {};
const contratar = (p: ReturnType<typeof plan>) =>
  render(<DialogoContratar open onOpenChange={() => {}} productName="Producto Prueba" plan={p} perfilCompleto empresaHref="/configuracion/empresa" onContratar={async () => ({ tipo: "instrucciones", texto: "x" })} />);
/** La fila del resumen de contratar que empieza con `etiqueta` */
const fila = (etiqueta: string) => plano(screen.getByText(etiqueta).parentElement!);

afterEach(cleanup);

describe("RF-57 · + IVA", () => {
  it("C14 · selector con + IVA", () => {
    render(<SelectorDePlanes productName="Producto Prueba" planes={[EMPRESA, { ...SIN_PRECIO, orden: 2 }]} onElegir={() => {}} />);
    const empresa = screen.getByRole("listitem", { name: "Empresa" });
    const marca = within(empresa).getByText("+ IVA");
    expect(antes(within(empresa).getByText("$190.000"), marca)).toBe(true);
    expect(antes(marca, within(empresa).getByText("al mes"))).toBe(true);
    const inicial = screen.getByRole("listitem", { name: "Inicial" });
    expect(plano(inicial)).toContain("A convenir");
    expect(plano(inicial)).not.toContain("+ IVA");
  });

  it("C15 · plan actual con + IVA", () => {
    const cuenta = (p: ReturnType<typeof plan>) =>
      ({ estado: "activa", plan: p, periodoInicio: "2026-12-05T15:00:00.000Z", periodoFin: "2027-01-05T15:00:00.000Z", uso: { trabajosMes: 1, miembros: 1 }, limites: p.limites, franjas: [], cancelarAlFinal: false }) as never;
    render(<PlanActual productName="Producto Prueba" cuenta={cuenta(PROFESIONAL)} />);
    const marca = screen.getByText("+ IVA");
    expect(antes(screen.getByText("$49.000"), marca)).toBe(true);
    expect(antes(marca, screen.getByText("al mes"))).toBe(true);
    cleanup();

    render(<PlanActual productName="Producto Prueba" cuenta={cuenta(SIN_PRECIO)} />);
    expect(screen.getByText("A convenir")).toBeTruthy();
    expect(plano(document.body)).not.toContain("+ IVA");
  });

  it("C16 · cambiar plan con + IVA", () => {
    const abrir = (nuevo: ReturnType<typeof plan>) =>
      render(<DialogoCambiarPlan open onOpenChange={() => {}} planActual={PROFESIONAL} planNuevo={nuevo} miembrosActuales={1} onCambiar={nada} />);
    abrir(EMPRESA);
    expect(plano(screen.getByRole("dialog"))).toContain("$49.000 + IVA al mes");
    expect(plano(screen.getByRole("dialog"))).toContain("$190.000 + IVA al mes");
    cleanup();

    abrir(SIN_PRECIO);
    const resumen = screen.getByText("Plan nuevo").parentElement!;
    expect(plano(resumen)).toContain("A convenir");
    expect(plano(resumen)).not.toContain("+ IVA");
  });

  it("C17 · contratar muestra neto, IVA y total", () => {
    contratar(PROFESIONAL);
    expect(fila("Neto mensual")).toContain("$49.000");
    expect(fila("IVA")).toContain("$9.310");
    expect(fila("Total mensual")).toContain("$58.310");
    expect(screen.queryByText("Monto mensual")).toBeNull();
  });

  it("C18 · sin IVA ni total, ______", () => {
    contratar(plan("profesional", "Profesional", "49000"));
    expect(fila("Neto mensual")).toContain("$49.000");
    expect(fila("IVA")).toContain("______");
    expect(fila("Total mensual")).toContain("______");
  });

  it("C25 · la tarjeta pública sigue con + IVA", () => {
    render(<TarjetaPlan plan={PROFESIONAL} hrefCrearCuenta="/crear-cuenta" hrefContacto="/contacto" />);
    expect(antes(screen.getByText("$49.000"), screen.getByText("+ IVA"))).toBe(true);
    cleanup();

    render(<TarjetaPlan plan={SIN_PRECIO} hrefCrearCuenta="/crear-cuenta" hrefContacto="/contacto" />);
    expect(screen.getByText("A convenir")).toBeTruthy();
    expect(plano(document.body)).not.toContain("+ IVA");
  });
});
