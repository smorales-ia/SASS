// @vitest-environment jsdom
/**
 * #67 · RF-44 · la consola por moneda, el perfil internacional del detalle y los campos de Lemon Squeezy del plan (C25, C28
 * y C29). El SDK de la consola es un doble; sin red ni base. Montos inventados.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

import { crearControlador, type BorradorPlan } from "./controlador";
import { DetalleEmpresa } from "./detalle-empresa";
import { ListaCobros } from "./lista-cobros";
import { ListaPlanes } from "./lista-planes";
import { ResumenPlataforma } from "./resumen-plataforma";

const nada = async () => {};
const usuario = () => userEvent.setup({ pointerEventsCheck: 0 });
const plano = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");
const ESTUDIO = { id: "estudio", nombre: "Estudio", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 100, miembros: 10 }, visible: true, orden: 1 };
const COBRO = { id: "cob_usd", orgId: "org_1", empresa: "Empresa Prueba", monto: "49.00", moneda: "USD", estado: "pagado", proveedor: "lemonsqueezy", fecha: "2027-01-10", periodo: "2027-01" };

const detalle = (extra: Record<string, unknown> = {}): any => ({
  datos: {
    empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" },
    suscripcion: { id: "sus_1", orgId: "org_1", planId: "estudio", estado: "activa", pruebaHasta: "2026-12-20T12:00:00.000Z", periodoInicio: "2027-01-01T12:00:00.000Z", periodoFin: "2027-02-01T12:00:00.000Z" },
    plan: ESTUDIO,
    perfilFacturacion: null,
    uso: { trabajosMes: 12, miembros: 4 },
    limites: ESTUDIO.limites,
    miembros: [],
    cobros: [],
    avisos: [],
    bitacora: [],
    ...extra,
  },
  planes: [ESTUDIO],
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

describe("#67 RF-44 · consola por moneda", () => {
  it("C25 · consola con dos monedas", async () => {
    const base = { porEstado: { prueba: 0, activa: 2, pago_pendiente: 0, suspendida: 0 }, altas30: 0, ingresoMensual: "49000", cobrosMes: "58310" };
    const indicador = (etiqueta: string) => plano(screen.getByText(etiqueta).parentElement!);
    render(<ResumenPlataforma resumen={{ ...base, ingresoMensualUsd: "49", cobrosMesUsd: "50" } as never} />);
    expect(indicador("Ingreso mensual recurrente")).toContain("$49.000 · US$ 49.00");
    expect(indicador("Cobros del mes")).toContain("$58.310 · US$ 50.00");
    cleanup();

    render(<ResumenPlataforma resumen={base} />);
    expect(indicador("Ingreso mensual recurrente")).toBe("Ingreso mensual recurrente$49.000");
    expect(indicador("Cobros del mes")).toBe("Cobros del mes$58.310");
    cleanup();

    render(<ListaCobros cobros={[COBRO] as never} hrefEmpresa={(id) => `/plataforma/empresas/${id}`} onRegistrarFactura={nada} onAnular={nada} />);
    expect(screen.queryAllByText("US$ 49.00").length).toBeGreaterThan(0);
    expect(screen.queryAllByText("$49")).toHaveLength(0);
    cleanup();

    render(<DetalleEmpresa {...detalle({ cobros: [COBRO] })} />);
    await usuario().click(screen.getByRole("tab", { name: "Cobros" }));
    expect(screen.queryAllByText("US$ 49.00").length).toBeGreaterThan(0);
    expect(screen.queryAllByText("$49")).toHaveLength(0);
  });

  it("C28 · detalle con perfil internacional", () => {
    const perfilFacturacion = { razonSocial: "", rut: "", giro: "", direccion: "Calle Falsa 123", comuna: "", correoFacturacion: "facturas@prueba.test", pais: "Uruguay", nombreLegal: "Empresa Prueba LLC" };
    render(<DetalleEmpresa {...detalle({ perfilFacturacion })} />);
    expect(plano(screen.getByText("País").parentElement!)).toContain("Uruguay");
    expect(plano(screen.getByText("Nombre legal").parentElement!)).toContain("Empresa Prueba LLC");
  });

  it("C29 · la consola edita variante y precio en dólares", async () => {
    const updatePlan = vi.fn(async (_id: string, _cambios: unknown) => ESTUDIO);
    const sdk = { plataforma: { updatePlan, createPlan: vi.fn(), plans: vi.fn(async () => [ESTUDIO]) } };
    const controlador = crearControlador(sdk as never, { hrefInicio: "/inicio-prueba" });
    const onGuardar = vi.fn(async (b: BorradorPlan) => void (await controlador.guardarPlan(b)));

    const u = usuario();
    render(<ListaPlanes planes={[ESTUDIO]} onGuardar={onGuardar} />);
    await u.click(screen.getAllByRole("button", { name: "Editar Estudio" })[0]);
    const d = await screen.findByRole("dialog");
    await u.type(within(d).getByLabelText("Id de la variante en Lemon Squeezy"), "111");
    await u.type(within(d).getByLabelText("Precio en dólares"), "49.00");
    expect(plano(d)).toContain("Solo para mostrar. Con punto y dos decimales, por ejemplo 49.00.");
    await u.click(within(d).getByRole("button", { name: "Guardar cambios" }));

    const esperado = { idsProveedor: { lemonsqueezy: "111" }, precioUsd: "49.00" };
    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onGuardar.mock.calls[0][0]).toMatchObject(esperado);
    // y llega al servidor: el controlador no los descarta
    await waitFor(() => expect(updatePlan).toHaveBeenCalledTimes(1));
    expect(updatePlan.mock.calls[0][0]).toBe("estudio");
    expect(updatePlan.mock.calls[0][1]).toMatchObject(esperado);
  });
});
