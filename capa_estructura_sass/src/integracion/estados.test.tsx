// @vitest-environment jsdom
/**
 * INT-1 · C9: la cuenta recorre prueba, activa, cancelación pendiente, activa, suspendida y activa; Plan y las franjas
 * muestran lo que devuelve `GET account` en cada paso. SDK del admin y del operador, `next/navigation` y `sonner`
 * simulados. Sin red ni base. Datos inventados.
 * Nota: `api.resumePlan` se llama dos veces en total: la primera rechaza con el 409 del camino de error y la segunda es la
 * reanudación del paso 4.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/configuracion/plan",
  useSearchParams: () => new URLSearchParams(""),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
  },
}));

vi.mock("sonner", () => ({ toast, Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: {
      me: vi.fn(),
      pack: vi.fn(),
      account: vi.fn(),
      plans: vi.fn(),
      payments: vi.fn(),
      billingProfile: vi.fn(),
      subscribe: vi.fn(),
      changePlan: vi.fn(),
      cancelPlan: vi.fn(),
      resumePlan: vi.fn(),
      paymentInvoice: vi.fn(),
      resendVerification: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { ConfiguracionMarco } from "../contenedores/configuracion/index";
import { FranjaCuenta } from "../marco/index";
import { crearControlador } from "../plataforma/index";
import ConfiguracionPlan from "../rutas/configuracion-plan";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const PERIODO_FIN = "2027-01-05T15:00:00.000Z";
const ENERO5 = "5 de enero de 2027";

const plan = (id: string, nombre: string, precioMensual: string, trabajosMes: number, miembros: number, orden: number) => ({
  id,
  nombre,
  descripcion: `Plan ${nombre} de prueba`,
  precioMensual,
  limites: { trabajosMes, miembros },
  visible: true,
  orden,
});
const PROFESIONAL = plan("profesional", "Profesional", "49000", 150, 10, 1);
const EMPRESA = plan("empresa", "Empresa", "190000", 1000, 50, 2);

const cuenta = (sobre: Record<string, unknown>) => ({
  estado: "activa",
  plan: PROFESIONAL,
  periodoInicio: "2026-12-05T15:00:00.000Z",
  periodoFin: PERIODO_FIN,
  uso: { trabajosMes: 12, miembros: 2 },
  limites: PROFESIONAL.limites,
  franjas: [],
  cancelarAlFinal: false,
  ...sobre,
});

let cuentaActual: ReturnType<typeof cuenta>;

function apiOperadorSimulado() {
  const detalle = { empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01" } };
  return {
    pack: vi.fn().mockResolvedValue({ branding: { productName: "Producto Prueba" } }),
    plataforma: {
      orgAction: vi.fn().mockResolvedValue({ ok: true }),
      org: vi.fn().mockResolvedValue(detalle),
    },
  };
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  mock.me.mockResolvedValue({
    user: { id: "usr_1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "admin", lastLoginAt: "2026-12-01T10:00:00Z" },
    org: { id: "org_1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({
    id: "producto",
    name: "Producto Prueba",
    branding: { productName: "Producto Prueba", tagline: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" }, locale: "es-CL" },
  });
  mock.account.mockImplementation(async () => cuentaActual);
  mock.plans.mockResolvedValue([PROFESIONAL, EMPRESA]);
  mock.payments.mockResolvedValue([]);
  mock.billingProfile.mockResolvedValue({
    razonSocial: "Empresa Prueba SpA",
    rut: "11.111.111-1",
    giro: "Servicios",
    direccion: "Calle Falsa 123",
    comuna: "Santiago",
    correoFacturacion: "facturas@ejemplo.cl",
  });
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
afterEach(() => cleanup());

interface Montaje {
  franjas: HTMLElement;
  plan: HTMLElement;
  desmontar: () => void;
}

/** Monta juntos las franjas y Plan dentro del marco de Configuración, como los dibuja cada nicho. */
function montar(): Montaje {
  const cf = document.body.appendChild(document.createElement("div"));
  const cp = document.body.appendChild(document.createElement("div"));
  const f = render(<FranjaCuenta />, { container: cf });
  const p = render(
    <ConfiguracionMarco entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}>
      <ConfiguracionPlan />
    </ConfiguracionMarco>,
    { container: cp },
  );
  return {
    franjas: cf,
    plan: cp,
    desmontar: () => {
      f.unmount();
      p.unmount();
      cf.remove();
      cp.remove();
    },
  };
}

const asentar = () => act(async () => void (await new Promise((r) => setTimeout(r, 40))));

async function esperarPlan(m: Montaje) {
  await waitFor(() => expect(within(m.plan).queryByRole("status", { name: "Cargando tu plan" })).toBeNull());
  await within(m.plan).findAllByText(/Historial de cobros/);
  await asentar();
}

const ninguna = (contenedor: HTMLElement) => expect(contenedor.querySelectorAll("section, a, button"), "las franjas no deben dibujar nada").toHaveLength(0);
const enProfesional = (m: Montaje) => within(within(m.plan).getByRole("listitem", { name: "Profesional" }));

describe("INT-1 · estados de la cuenta", () => {
  it("C9 · la cuenta recorre sus estados en Plan y en las franjas", async () => {
    const operador = apiOperadorSimulado();
    const controlador = crearControlador(operador as unknown as Parameters<typeof crearControlador>[0], { hrefInicio: "/inicio-prueba" });
    const u = userEvent.setup();

    // ── paso 1 · prueba ──
    cuentaActual = cuenta({
      estado: "prueba",
      pruebaDiasRestantes: 9,
      franjas: [{ tipo: "prueba", texto: "Te quedan 9 días de prueba", accion: { etiqueta: "Elegir plan", href: "/configuracion/plan" } }],
    });
    let m = montar();
    await esperarPlan(m);
    expect(within(m.plan).getAllByText("Prueba").length).toBeGreaterThan(0);
    expect(enProfesional(m).getByRole("button", { name: "Elegir este plan" })).toBeTruthy();
    expect(within(m.plan).queryAllByText("Tu plan")).toHaveLength(0);
    expect(within(m.plan).queryByRole("button", { name: "Cancelar plan" })).toBeNull();
    const region = within(m.franjas).getByRole("region", { name: "Estado de tu cuenta" });
    expect(region.textContent).toContain("Te quedan 9 días de prueba");
    expect(within(region).getByRole("link", { name: "Elegir plan" }).getAttribute("href")).toBe("/configuracion/plan");
    m.desmontar();

    // ── paso 2 · el operador registra el pago manual ──
    const pago = await controlador.accionEmpresa("org_1", "pago_manual", {
      monto: "49000",
      fecha: "2026-12-01",
      medio: "transferencia",
      periodo: "2026-12",
      motivo: " Pago recibido ",
    });
    expect(pago.ok && pago.aviso).toBe("Pago registrado.");
    cuentaActual = cuenta({ estado: "activa", franjas: [] });
    m = montar();
    await esperarPlan(m);
    expect(within(m.plan).getAllByText("Activo").length).toBeGreaterThan(0);
    expect(within(m.plan).getByText(`Próximo cobro el ${ENERO5}`)).toBeTruthy();
    expect(within(m.plan).getByRole("button", { name: "Cancelar plan" })).toBeTruthy();
    const tuPlan = enProfesional(m).getByRole("button", { name: "Tu plan" }) as HTMLButtonElement;
    expect(tuPlan.disabled).toBe(true);
    ninguna(m.franjas);

    // ── paso 3 · el admin cancela ──
    mock.cancelPlan.mockImplementation(async () => {
      cuentaActual = cuenta({ estado: "activa", cancelarAlFinal: true });
      return { ok: true };
    });
    let antes = mock.account.mock.calls.length;
    await u.click(within(m.plan).getByRole("button", { name: "Cancelar plan" }));
    await u.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar plan" }));
    await waitFor(() => expect(mock.cancelPlan).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mock.account.mock.calls.length).toBeGreaterThan(antes));
    expect(await within(m.plan).findByText(`Tu plan termina el ${ENERO5}`)).toBeTruthy();
    expect(within(m.plan).getByRole("button", { name: "Reanudar plan" })).toBeTruthy();
    expect(within(m.plan).queryByRole("button", { name: "Cancelar plan" })).toBeNull();
    expect(toast.success).toHaveBeenCalledWith("Cancelaste tu plan. Seguirá activo hasta el fin del período.");
    ninguna(m.franjas);

    // ── paso 4 · el admin reanuda (primero el camino de error) ──
    mock.resumePlan.mockRejectedValueOnce(new ApiError(409, "Tu plan no tiene una cancelación pendiente"));
    mock.resumePlan.mockImplementation(async () => {
      cuentaActual = cuenta({ estado: "activa", cancelarAlFinal: false });
      return { ok: true };
    });
    antes = mock.account.mock.calls.length;
    await u.click(within(m.plan).getByRole("button", { name: "Reanudar plan" }));
    expect(await within(m.plan).findByText("Tu plan no tiene una cancelación pendiente")).toBeTruthy();
    expect((within(m.plan).getByRole("button", { name: "Reanudar plan" }) as HTMLButtonElement).disabled).toBe(false);
    expect(within(m.plan).getByText(`Tu plan termina el ${ENERO5}`)).toBeTruthy();
    expect(mock.account.mock.calls.length).toBe(antes);

    await u.click(within(m.plan).getByRole("button", { name: "Reanudar plan" }));
    await waitFor(() => expect(mock.account.mock.calls.length).toBeGreaterThan(antes));
    expect(await within(m.plan).findByRole("button", { name: "Cancelar plan" })).toBeTruthy();
    expect(within(m.plan).queryByRole("button", { name: "Reanudar plan" })).toBeNull();
    expect(mock.resumePlan).toHaveBeenCalledTimes(2);
    expect(toast.success).toHaveBeenCalledWith("Reanudamos tu plan.");
    ninguna(m.franjas);
    m.desmontar();

    // ── paso 5 · el operador suspende ──
    const suspension = await controlador.accionEmpresa("org_1", "suspender", { motivo: "Prueba de integración" });
    expect(suspension.ok && suspension.aviso).toBe("Cuenta suspendida.");
    cuentaActual = cuenta({
      estado: "suspendida",
      motivoSuspension: "operador",
      franjas: [{ tipo: "suspendida", texto: "Cuenta suspendida de prueba" }],
    });
    m = montar();
    await esperarPlan(m);
    expect(within(m.plan).getAllByText("Suspendido").length).toBeGreaterThan(0);
    expect(within(m.plan).queryByRole("button", { name: "Cancelar plan" })).toBeNull();
    expect(within(m.plan).queryAllByText("Tu plan")).toHaveLength(0);
    expect(enProfesional(m).getByRole("button", { name: "Elegir este plan" })).toBeTruthy();
    const franjaSuspendida = within(m.franjas).getByRole("region", { name: "Estado de tu cuenta" });
    expect(franjaSuspendida.textContent).toContain("Importante: Cuenta suspendida de prueba");
    expect(within(franjaSuspendida).queryByRole("link")).toBeNull();
    m.desmontar();

    // ── paso 6 · el operador reactiva ──
    const reactivacion = await controlador.accionEmpresa("org_1", "reactivar", { motivo: "Pagó" });
    expect(reactivacion.ok && reactivacion.aviso).toBe("Cuenta reactivada.");
    cuentaActual = cuenta({ estado: "activa", franjas: [] });
    m = montar();
    await esperarPlan(m);
    expect(within(m.plan).getAllByText("Activo").length).toBeGreaterThan(0);
    expect(within(m.plan).getByRole("button", { name: "Cancelar plan" })).toBeTruthy();
    ninguna(m.franjas);

    // ── lo que el operador mandó al núcleo ──
    const acciones = operador.plataforma.orgAction.mock.calls;
    expect(acciones).toHaveLength(3);
    expect(acciones[0]).toEqual(["org_1", "payments", { monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: "Pago recibido" }]);
    expect(acciones[1]).toEqual(["org_1", "suspend", { motivo: "Prueba de integración" }]);
    expect(acciones[2]).toEqual(["org_1", "reactivate", { motivo: "Pagó" }]);
    expect(operador.plataforma.org).toHaveBeenCalledTimes(3);
    for (const llamada of operador.plataforma.org.mock.calls) expect(llamada).toEqual(["org_1"]);
    expect(mock.cancelPlan).toHaveBeenCalledTimes(1);
  });
});
