// @vitest-environment jsdom
/**
 * #64 · RF-57 · la consola muestra el precio neto con «+ IVA» y propone el total al registrar un pago manual. Sin red ni
 * base real. Montos inventados.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/empresas",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

import { DetalleEmpresa } from "./detalle-empresa";
import { ListaPlanes } from "./lista-planes";

const plan = (id: string, nombre: string, precioMensual: string, extra: Record<string, string> = {}) => ({
  id,
  nombre,
  descripcion: "",
  precioMensual,
  limites: { trabajosMes: 100, miembros: 10 },
  visible: true,
  orden: id === "profesional" ? 1 : 2,
  ...extra,
});
const PROFESIONAL = plan("profesional", "Profesional", "49000", { precioIva: "9310", precioTotal: "58310" });
const BASICO = plan("basico", "Básico", "");

const nada = async () => {};
const detalle = (p: ReturnType<typeof plan> | null, extra: Record<string, unknown> = {}): any => ({
  datos: {
    empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" },
    suscripcion: { id: "sus_1", orgId: "org_1", planId: p?.id ?? "profesional", estado: "activa", pruebaHasta: "2026-12-20T12:00:00.000Z", periodoInicio: "2026-12-01T12:00:00.000Z", periodoFin: "2027-01-01T12:00:00.000Z" },
    plan: p,
    perfilFacturacion: null,
    uso: { trabajosMes: 12, miembros: 4 },
    limites: p?.limites ?? null,
    miembros: [],
    cobros: [],
    avisos: [],
    bitacora: [],
  },
  planes: [PROFESIONAL, BASICO],
  hrefVolver: "/plataforma/empresas",
  onSuspender: nada,
  onReactivar: nada,
  onCambiarPlan: nada,
  onExtenderPrueba: nada,
  onRegistrarPago: nada,
  onSincronizar: nada,
  onEntrarSoporte: nada,
  ...extra,
});

const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const usuario = () => userEvent.setup({ pointerEventsCheck: 0 });
async function abrirAccion(u: ReturnType<typeof usuario>, accion: string) {
  await u.click(screen.getByRole("button", { name: "Acciones" }));
  await u.click(await screen.findByRole("menuitem", { name: accion }));
  return screen.findByRole("dialog");
}
const monto = (d: HTMLElement) => within(d).getByLabelText("Monto en CLP") as HTMLInputElement;
const registrar = (d: HTMLElement) => within(d).getByRole("button", { name: /^Registr/ }) as HTMLButtonElement;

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

describe("RF-57 · consola", () => {
  it("C19 · consola: planes con + IVA", async () => {
    const u = usuario();
    render(<ListaPlanes planes={[PROFESIONAL, BASICO]} onGuardar={nada} />);
    expect(texto()).toContain("$49.000 + IVA");
    expect(texto()).toContain("A convenir");
    expect(texto()).not.toContain("A convenir + IVA");
    await u.click(screen.getAllByRole("button", { name: "Editar Profesional" })[0]);
    expect((screen.getByRole("dialog").textContent ?? "").replace(/\s+/g, " ")).toContain("Se mostrará como $49.000 + IVA.");
  });

  it("C20 · consola: detalle de empresa con + IVA", async () => {
    const u = usuario();
    render(<DetalleEmpresa {...detalle(PROFESIONAL)} />);
    expect(texto()).toContain("Profesional · $49.000 + IVA al mes");
    const d = await abrirAccion(u, "Cambiar plan");
    await u.click(within(d).getByLabelText("Nuevo plan"));
    expect(await screen.findByRole("option", { name: /Profesional · \$49\.000 \+ IVA/ })).toBeTruthy();
    expect((screen.getByRole("option", { name: /Básico/ }).textContent ?? "").replace(/\s+/g, " ")).not.toContain("+ IVA");
    cleanup();

    render(<DetalleEmpresa {...detalle(BASICO)} />);
    expect(texto()).toContain("Básico · A convenir");
    expect(texto()).not.toContain("+ IVA");
  });

  it("C23 · el pago manual propone el total con IVA", async () => {
    const u = usuario();
    render(<DetalleEmpresa {...detalle(PROFESIONAL)} />);
    const d = await abrirAccion(u, "Registrar pago manual");
    expect(monto(d).value).toBe("58310");
    expect((d.textContent ?? "").replace(/\s+/g, " ")).toContain("$58.310");

    for (const p of [plan("profesional", "Profesional", "49000"), plan("profesional", "Profesional", "49000", { precioTotal: "" }), null]) {
      cleanup();
      render(<DetalleEmpresa {...detalle(p)} />);
      const vacio = await abrirAccion(u, "Registrar pago manual");
      expect(monto(vacio).value).toBe("");
      expect(registrar(vacio).disabled).toBe(true);
    }
  });

  it("C24 · el operador cambia el monto propuesto", async () => {
    const u = usuario();
    let fallar!: (e: Error) => void;
    const onRegistrarPago = vi.fn((_d: unknown) => new Promise<void>((_ok, mal) => void (fallar = mal)));
    render(<DetalleEmpresa {...detalle(PROFESIONAL, { onRegistrarPago })} />);
    const d = await abrirAccion(u, "Registrar pago manual");
    expect(monto(d).value).toBe("58310");
    await u.clear(monto(d));
    await u.type(monto(d), "60000");
    await u.type(within(d).getByLabelText("Motivo"), "Pago recibido");
    await u.click(registrar(d));

    expect(onRegistrarPago).toHaveBeenCalledTimes(1);
    expect(onRegistrarPago.mock.calls[0][0]).toMatchObject({ monto: "60000", motivo: "Pago recibido" });
    expect(registrar(d).textContent).toContain("Registrando…");
    expect(registrar(d).disabled).toBe(true);
    await u.click(registrar(d));
    expect(onRegistrarPago).toHaveBeenCalledTimes(1);

    fallar(new Error("Revisa el pago"));
    await waitFor(() => expect(within(screen.getByRole("dialog")).getByRole("alert").textContent).toContain("Revisa el pago"));
    expect(registrar(d).textContent).toContain("Registrar pago");
    expect(registrar(d).disabled).toBe(false);
  });
});
