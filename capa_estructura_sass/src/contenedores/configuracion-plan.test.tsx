// @vitest-environment jsdom
/**
 * RF-39 · Pantalla de Plan con el SDK, `sonner` y `next/navigation` simulados (C4 a C28).
 * Sin red ni pago real. Datos inventados. La pantalla se monta por el `default` de `src/rutas/configuracion-plan.tsx`,
 * dentro de `ConfiguracionMarco` como lo hace el `layout` de cada nicho.
 * Supuestos: el SDK expone `api.paymentInvoice(id)` para la factura (la spec no fija el nombre).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast, busqueda } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
  busqueda: { actual: "" },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/plan",
  useSearchParams: () => new URLSearchParams(busqueda.actual),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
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
    },
  };
});

import { ApiError, SIN_CONEXION, api } from "@capabase/core/client";
import { ConfiguracionMarco } from "../componentes/configuracion/configuracion-marco";
import PlanRuta from "../rutas/configuracion-plan";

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
const INICIAL = plan("inicial", "Inicial", "", 30, 3, 1);
const BASICO = plan("basico", "Básico", "19000", 60, 3, 2);
// RF-57: el IVA y el total llegan calculados por el servidor
const PROFESIONAL = { ...plan("profesional", "Profesional", "49000", 150, 10, 3), precioIva: "9310", precioTotal: "58310" };
const EMPRESA = plan("empresa", "Empresa", "190000", 1000, 50, 4);
const PLANES = [INICIAL, BASICO, PROFESIONAL, EMPRESA];

const PERFIL_COMPLETO = {
  razonSocial: "Empresa Prueba SpA",
  rut: "11.111.111-1",
  giro: "Servicios",
  direccion: "Calle Falsa 123",
  comuna: "Santiago",
  correoFacturacion: "facturas@ejemplo.cl",
};

function cuenta(sobre: Record<string, unknown> = {}) {
  return {
    estado: "activa",
    plan: PROFESIONAL,
    periodoInicio: "2026-12-05T15:00:00.000Z",
    periodoFin: PERIODO_FIN,
    uso: { trabajosMes: 12, miembros: 4 },
    limites: PROFESIONAL.limites,
    franjas: [],
    cancelarAlFinal: false,
    ...sobre,
  };
}

const COBROS = [
  { id: "cob_1", fecha: "2026-12-01", periodo: "2026-12", monto: "49000", estado: "pagado", folio: "F-100" },
  { id: "cob_2", fecha: "2026-11-01", periodo: "2026-11", monto: "49000", estado: "rechazado" },
];

const SESION_ADMIN = {
  user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "admin" },
  org: { id: "o1", name: "Empresa Prueba" },
};

function preparar(
  opciones: {
    cuenta?: Record<string, unknown>;
    sesion?: unknown;
    cobros?: unknown[];
    perfil?: unknown;
  } = {},
) {
  mock.me.mockResolvedValue(opciones.sesion ?? SESION_ADMIN);
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.account.mockResolvedValue(cuenta(opciones.cuenta));
  mock.plans.mockResolvedValue(PLANES);
  mock.payments.mockResolvedValue(opciones.cobros ?? []);
  mock.billingProfile.mockResolvedValue(opciones.perfil ?? PERFIL_COMPLETO);
  mock.subscribe.mockResolvedValue({ tipo: "instrucciones", texto: "Transferir a la cuenta de prueba 000" });
  mock.changePlan.mockResolvedValue({ ok: true });
  mock.cancelPlan.mockResolvedValue({ ok: true });
  mock.resumePlan.mockResolvedValue({ ok: true });
  mock.paymentInvoice.mockResolvedValue(new Blob(["%PDF"], { type: "application/pdf" }));
}

function montar() {
  return render(
    <ConfiguracionMarco entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}>
      <PlanRuta />
    </ConfiguracionMarco>,
  );
}

/** Espera a que la pantalla deje de cargar la cuenta. */
async function abrir() {
  const vista = montar();
  await waitFor(() => expect(screen.queryByRole("status", { name: "Cargando tu plan" })).toBeNull());
  await waitFor(() => expect(screen.queryByRole("status", { name: "Cargando planes" })).toBeNull());
  return vista;
}

const PLAN_BOTONES = /^(Elegir este plan|Contactar|Tu plan)$/;

/** La tarjeta del selector de un plan: el ancestro más chico del nombre con un solo botón de plan. */
function tarjetaDe(nombre: string): HTMLElement {
  for (const titulo of screen.getAllByText(nombre)) {
    let nodo: HTMLElement | null = titulo;
    while (nodo && nodo !== document.body) {
      const botones = within(nodo).queryAllByRole("button", { name: PLAN_BOTONES });
      if (botones.length === 1) return nodo;
      if (botones.length > 1) break;
      nodo = nodo.parentElement;
    }
  }
  throw new Error(`No hay tarjeta del plan ${nombre}`);
}

const boton = (nombre: string | RegExp) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const dialogo = () => screen.getByRole("dialog");
const plano = (el: HTMLElement) => (el.textContent ?? "").replace(/\s+/g, " ");

async function avisoSalio(texto: string) {
  await waitFor(() => {
    expect(
      toast.success.mock.calls.some((c) => c[0] === texto),
      `toast.success «${texto}»`,
    ).toBe(true);
  });
}

beforeEach(() => {
  busqueda.actual = "";
  for (const fn of Object.values(mock)) fn.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  toast.mockReset();
  vi.stubGlobal("location", { ...window.location, assign: vi.fn(), href: "http://localhost/configuracion/plan" });
  preparar();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("RF-39 · pantalla de Plan", () => {
  it("C4 · cuenta activa", async () => {
    await abrir();
    expect(await screen.findByText("Tu plan de Producto Prueba")).toBeTruthy();
    expect(screen.getAllByText("Profesional").length).toBeGreaterThan(0);
    expect(screen.getByText("Activo")).toBeTruthy();
    expect(screen.getAllByText("$49.000").length).toBeGreaterThan(0);
    expect(screen.getAllByText("al mes").length).toBeGreaterThan(0);
    expect(screen.getByText(`Próximo cobro el ${ENERO5}`)).toBeTruthy();
    expect(screen.getByText("Uso del plan")).toBeTruthy();
    expect(screen.getByText("Trabajos este mes")).toBeTruthy();
    expect(screen.getByText("12 de 150")).toBeTruthy();
    expect(screen.getByText("Personas")).toBeTruthy();
    expect(screen.getByText("4 de 10")).toBeTruthy();
    expect(boton("Cancelar plan")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cambiar plan" })).toBeNull();
  });

  it("C5 · prueba y suspendida sin Tu plan", async () => {
    preparar({ cuenta: { estado: "prueba", pruebaDiasRestantes: 5 } });
    await abrir();
    expect(screen.getByText("Prueba")).toBeTruthy();
    expect(screen.getByText("Te quedan 5 días de prueba")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancelar plan" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reanudar plan" })).toBeNull();
    expect(within(tarjetaDe("Profesional")).getByRole("button", { name: "Elegir este plan" })).toBeTruthy();
    expect(screen.queryByText("Tu plan")).toBeNull();
    expect(screen.queryByRole("button", { name: "Tu plan" })).toBeNull();

    cleanup();
    preparar({ cuenta: { estado: "suspendida", motivoSuspension: "cancelacion" } });
    await abrir();
    expect(within(tarjetaDe("Profesional")).getByRole("button", { name: "Elegir este plan" })).toBeTruthy();
    expect(screen.queryByText("Tu plan")).toBeNull();
    expect(screen.queryByRole("button", { name: "Tu plan" })).toBeNull();
  });

  it("C6 · uso desde 80 % y al 100 %", async () => {
    preparar({ cuenta: { uso: { trabajosMes: 120, miembros: 4 } } });
    await abrir();
    expect(screen.getByText("Estás cerca del límite de tu plan.")).toBeTruthy();

    cleanup();
    preparar({ cuenta: { uso: { trabajosMes: 150, miembros: 4 } } });
    await abrir();
    expect(screen.getByText("Llegaste al límite de trabajos del mes. Cambia de plan o espera al próximo período.")).toBeTruthy();
  });

  it("C7 · selector de planes", async () => {
    await abrir();
    expect(await screen.findByText("Planes de Producto Prueba")).toBeTruthy();
    const orden = ["Inicial", "Básico", "Profesional", "Empresa"].map((n) => tarjetaDe(n));
    for (let i = 0; i < orden.length - 1; i++) {
      expect(orden[i].compareDocumentPosition(orden[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    const [inicial, , profesional, empresa] = orden;
    expect(within(inicial).getByText("A convenir")).toBeTruthy();
    expect(within(inicial).getByRole("button", { name: "Contactar" })).toBeTruthy();
    expect(within(empresa).getByText("$190.000")).toBeTruthy();
    expect(within(empresa).getByText("al mes")).toBeTruthy();
    expect(within(empresa).getByText("1.000 trabajos al mes")).toBeTruthy();
    expect(within(empresa).getByText("Hasta 50 personas")).toBeTruthy();
    expect(within(empresa).getByRole("button", { name: "Elegir este plan" })).toBeTruthy();
    expect(within(profesional).getAllByText("Tu plan").length).toBeGreaterThanOrEqual(2);
    expect((within(profesional).getByRole("button", { name: "Tu plan" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("C8 · contratar con redirección", async () => {
    preparar({ cuenta: { estado: "prueba", pruebaDiasRestantes: 5 } });
    const inicio = controlada<unknown>();
    mock.subscribe.mockReturnValue(inicio.promesa);
    const u = userEvent.setup();
    await abrir();
    await u.click(within(tarjetaDe("Profesional")).getByRole("button", { name: "Elegir este plan" }));
    const d = dialogo();
    expect(within(d).getByText("Contratar Profesional")).toBeTruthy();
    expect(within(d).getByText("Neto mensual")).toBeTruthy();
    expect(within(d).getByText("$49.000")).toBeTruthy();
    expect(within(d).getByText("IVA")).toBeTruthy();
    expect(within(d).getByText("$9.310")).toBeTruthy();
    expect(within(d).getByText("Total mensual")).toBeTruthy();
    expect(within(d).getByText("$58.310")).toBeTruthy();
    expect(within(d).queryByText("Monto mensual")).toBeNull();
    await u.click(within(d).getByRole("button", { name: "Continuar al pago" }));
    const enVuelo = within(d).getByRole("button", { name: "Preparando el pago…" }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    expect(mock.subscribe).toHaveBeenCalledTimes(1);
    expect(mock.subscribe).toHaveBeenCalledWith("profesional");
    inicio.resolver({ tipo: "redirigir", url: "https://pago.ejemplo.cl/abc" });
    await waitFor(() => expect(window.location.assign).toHaveBeenCalledWith("https://pago.ejemplo.cl/abc"));
    expect(await screen.findByText("Te estamos llevando a la página de pago…")).toBeTruthy();
  });

  it("C9 · contratar con instrucciones", async () => {
    preparar({ cuenta: { estado: "suspendida", motivoSuspension: "cancelacion" } });
    const u = userEvent.setup();
    await abrir();
    await u.click(within(tarjetaDe("Profesional")).getByRole("button", { name: "Elegir este plan" }));
    await u.click(within(dialogo()).getByRole("button", { name: "Continuar al pago" }));
    expect(await screen.findByText("Instrucciones de pago")).toBeTruthy();
    expect(screen.getByText("Transferir a la cuenta de prueba 000")).toBeTruthy();
    expect(screen.getByText("Te avisaremos por correo cuando registremos tu pago.")).toBeTruthy();
    await u.click(screen.getByRole("button", { name: "Entendido" }));
    await waitFor(() => expect(screen.queryByText("Instrucciones de pago")).toBeNull());
  });

  it("C10 · contratar sin datos de facturación", async () => {
    preparar({ cuenta: { estado: "prueba", pruebaDiasRestantes: 5 }, perfil: { ...PERFIL_COMPLETO, giro: "" } });
    const u = userEvent.setup();
    await abrir();
    await waitFor(() => expect(mock.billingProfile).toHaveBeenCalled());
    await u.click(within(tarjetaDe("Profesional")).getByRole("button", { name: "Elegir este plan" }));
    const d = dialogo();
    expect(await within(d).findByText("Completa los datos de facturación de tu empresa para contratar.")).toBeTruthy();
    expect(within(d).getByRole("link", { name: "Completar datos de la empresa" }).getAttribute("href")).toBe("/configuracion/empresa");
    expect(within(d).queryByRole("button", { name: "Continuar al pago" })).toBeNull();
    expect(mock.subscribe).not.toHaveBeenCalled();
  });

  it("C11 · error al contratar", async () => {
    const mensaje = "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.";
    preparar({ cuenta: { estado: "prueba", pruebaDiasRestantes: 5 } });
    mock.subscribe.mockRejectedValue(new ApiError(409, mensaje));
    const u = userEvent.setup();
    await abrir();
    await u.click(within(tarjetaDe("Profesional")).getByRole("button", { name: "Elegir este plan" }));
    await u.click(within(dialogo()).getByRole("button", { name: "Continuar al pago" }));
    expect(await within(dialogo()).findByText(mensaje)).toBeTruthy();
    const volver = within(dialogo()).getByRole("button", { name: "Continuar al pago" }) as HTMLButtonElement;
    expect(volver.disabled).toBe(false);
  });

  it("C13 · cambiar de plan", async () => {
    const cambio = controlada<unknown>();
    mock.changePlan.mockReturnValue(cambio.promesa);
    const u = userEvent.setup();
    await abrir();
    expect(mock.account).toHaveBeenCalledTimes(1);
    await u.click(within(tarjetaDe("Empresa")).getByRole("button", { name: "Elegir este plan" }));
    const d = dialogo();
    expect(within(d).getByText("Cambiar al plan Empresa")).toBeTruthy();
    expect(plano(d)).toContain(`El cambio rige desde tu próximo período (${ENERO5}). No se cobran diferencias.`);
    expect(within(d).getByText("Plan actual")).toBeTruthy();
    expect(within(d).getByText("Plan nuevo")).toBeTruthy();
    await u.click(within(d).getByRole("button", { name: "Cambiar plan" }));
    const enVuelo = within(d).getByRole("button", { name: "Cambiando…" }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    expect(mock.changePlan).toHaveBeenCalledTimes(1);
    expect(mock.changePlan).toHaveBeenCalledWith("empresa");
    cambio.resolver({ ok: true });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mock.account).toHaveBeenCalledTimes(2);
    await avisoSalio(`Programamos el cambio al plan Empresa desde el ${ENERO5}.`);
  });

  it("C14 · plan con menos personas", async () => {
    const u = userEvent.setup();
    await abrir();
    await u.click(within(tarjetaDe("Básico")).getByRole("button", { name: "Elegir este plan" }));
    const d = dialogo();
    expect(within(d).getByText("Quita personas antes de cambiar a este plan")).toBeTruthy();
    expect(plano(d)).toContain("Tu empresa tiene 4 personas y el plan Básico permite hasta 3.");
    expect(within(d).getByRole("link", { name: "Ir a Miembros" }).getAttribute("href")).toBe("/configuracion/equipo");
    expect((within(d).getByRole("button", { name: "Cambiar plan" }) as HTMLButtonElement).disabled).toBe(true);
    expect(mock.changePlan).not.toHaveBeenCalled();
  });

  it("C15 · error al cambiar", async () => {
    const mensaje = "Algo no salió bien. Inténtalo de nuevo.";
    mock.changePlan.mockRejectedValue(new ApiError(500, mensaje));
    const u = userEvent.setup();
    await abrir();
    await u.click(within(tarjetaDe("Empresa")).getByRole("button", { name: "Elegir este plan" }));
    await u.click(within(dialogo()).getByRole("button", { name: "Cambiar plan" }));
    expect(await within(dialogo()).findByText(mensaje)).toBeTruthy();
    expect((within(dialogo()).getByRole("button", { name: "Cambiar plan" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("C16 · pago pendiente", async () => {
    preparar({ cuenta: { estado: "pago_pendiente" } });
    const u = userEvent.setup();
    await abrir();
    expect(screen.getByText("Pago pendiente")).toBeTruthy();
    expect(screen.getByText(`Período actual hasta el ${ENERO5}`)).toBeTruthy();
    expect(boton("Cancelar plan")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Actualizar medio de pago/ })).toBeNull();
    await u.click(within(tarjetaDe("Empresa")).getByRole("button", { name: "Elegir este plan" }));
    expect(within(dialogo()).getByText("Cambiar al plan Empresa")).toBeTruthy();
    expect(screen.queryByText("Contratar Empresa")).toBeNull();
  });

  it("C17 · cancelar el plan", async () => {
    const baja = controlada<unknown>();
    mock.cancelPlan.mockReturnValue(baja.promesa);
    mock.account.mockReset();
    mock.account.mockResolvedValueOnce(cuenta()).mockResolvedValue(cuenta({ cancelarAlFinal: true }));
    const u = userEvent.setup();
    await abrir();
    await u.click(boton("Cancelar plan"));
    const d = dialogo();
    expect(within(d).getByText("Cancelar tu plan")).toBeTruthy();
    expect(plano(d)).toContain(
      `Tu plan seguirá activo hasta el ${ENERO5}. Después tu cuenta queda en solo lectura: podrás ver y exportar tus datos.`,
    );
    expect(within(d).getByRole("button", { name: "Mantener plan" })).toBeTruthy();
    await u.click(within(d).getByRole("button", { name: "Cancelar plan" }));
    const enVuelo = within(d).getByRole("button", { name: "Cancelando…" }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    expect(mock.cancelPlan).toHaveBeenCalledTimes(1);
    baja.resolver({ ok: true });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await avisoSalio("Cancelaste tu plan. Seguirá activo hasta el fin del período.");
    expect(await screen.findByText(`Tu plan termina el ${ENERO5}`)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reanudar plan" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancelar plan" })).toBeNull();
  });

  it("C18 · reanudar el plan", async () => {
    preparar({ cuenta: { cancelarAlFinal: true } });
    const vuelta = controlada<unknown>();
    mock.resumePlan.mockReturnValue(vuelta.promesa);
    const u = userEvent.setup();
    await abrir();
    expect(mock.account).toHaveBeenCalledTimes(1);
    await u.click(boton("Reanudar plan"));
    const enVuelo = boton("Reanudando…");
    expect(enVuelo.disabled).toBe(true);
    expect(mock.resumePlan).toHaveBeenCalledTimes(1);
    vuelta.resolver({ ok: true });
    await waitFor(() => expect(mock.account).toHaveBeenCalledTimes(2));
    await avisoSalio("Reanudamos tu plan.");

    cleanup();
    preparar({ cuenta: { cancelarAlFinal: true } });
    mock.resumePlan.mockRejectedValue(new ApiError(409, "Tu plan no tiene una cancelación pendiente"));
    await abrir();
    await u.click(boton("Reanudar plan"));
    expect(await screen.findByText("Tu plan no tiene una cancelación pendiente")).toBeTruthy();
    expect((boton("Reanudar plan")).disabled).toBe(false);
  });

  it("C19 · cuenta suspendida", async () => {
    preparar({ cuenta: { estado: "suspendida", motivoSuspension: "impago" } });
    await abrir();
    expect(screen.getByText("Suspendido")).toBeTruthy();
    expect(screen.getByText("Tu cuenta está suspendida")).toBeTruthy();
    expect(
      screen.getByText(
        "Suspendimos tu cuenta porque no pudimos cobrar tu plan. Actualiza tu medio de pago para reactivarla; mientras tanto puedes ver y exportar tus datos.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Actualizar medio de pago/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar plan" })).toBeNull();
  });

  it("C20 · historial de cobros", async () => {
    preparar({ cobros: COBROS });
    await abrir();
    expect(await screen.findByText("Historial de cobros")).toBeTruthy();
    // La lista móvil y la tabla pueden estar las dos en el DOM: se afirma presencia, no unicidad.
    for (const texto of ["1 de diciembre de 2026", "2026-12", "Pagado", "F-100", "Rechazado", "Sin factura"]) {
      expect(screen.getAllByText(texto).length, texto).toBeGreaterThan(0);
    }
    expect(screen.getAllByText("$49.000").length).toBeGreaterThanOrEqual(2);
    const botones = screen.getAllByRole("button", { name: /Descargar factura/ });
    expect(botones.length).toBeGreaterThan(0);
    for (const b of botones) {
      expect(b.getAttribute("aria-label") ?? b.textContent).toContain("2026-12");
      expect(b.getAttribute("aria-label") ?? "").not.toContain("2026-11");
    }
  });

  it("C21 · descargar factura", async () => {
    preparar({ cobros: COBROS });
    const crear = vi.fn(() => "blob:prueba");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: crear, revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const pdf = new Blob(["%PDF"], { type: "application/pdf" });
    const descarga = controlada<Blob>();
    mock.paymentInvoice.mockReturnValue(descarga.promesa);
    const u = userEvent.setup();
    await abrir();
    await u.click(screen.getAllByRole("button", { name: /Descargar factura/ })[0]);
    const enVuelo = screen.getAllByRole("button", { name: "Descargando…" }) as HTMLButtonElement[];
    expect(enVuelo.length).toBeGreaterThan(0);
    for (const b of enVuelo) expect(b.disabled).toBe(true);
    expect(mock.paymentInvoice).toHaveBeenCalledWith("cob_1");
    descarga.resolver(pdf);
    await waitFor(() => expect(crear).toHaveBeenCalledWith(pdf));
    await waitFor(() => expect(screen.getAllByRole("button", { name: /Descargar factura/ }).length).toBeGreaterThan(0));
    expect(screen.queryByRole("button", { name: "Descargando…" })).toBeNull();

    mock.paymentInvoice.mockRejectedValue(new ApiError(404, "El cobro no tiene factura"));
    await u.click(screen.getAllByRole("button", { name: /Descargar factura/ })[0]);
    expect((await screen.findAllByText("El cobro no tiene factura")).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Descargar factura/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Descargando…" })).toBeNull();
  });

  it("C22 · historial vacío", async () => {
    preparar({ cobros: [] });
    await abrir();
    expect(await screen.findByText("Aún no hay cobros")).toBeTruthy();
    expect(screen.getByText("Cuando contrates un plan, aquí verás cada cobro y podrás descargar sus facturas.")).toBeTruthy();
  });

  it("C23 · carga y error de lectura", async () => {
    const pendiente = controlada<unknown>();
    mock.account.mockReturnValue(pendiente.promesa);
    montar();
    expect(await screen.findByRole("status", { name: "Cargando tu plan" })).toBeTruthy();

    cleanup();
    preparar();
    const mensaje = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
    mock.plans.mockRejectedValue(new ApiError(0, mensaje));
    const u = userEvent.setup();
    await abrir();
    expect(await screen.findByText(mensaje)).toBeTruthy();
    const antes = mock.plans.mock.calls.length;
    await u.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(mock.plans.mock.calls.length).toBe(antes + 1));
  });

  it("C24 · vuelta de la página de pago", async () => {
    const confirmando =
      "Estamos confirmando tu pago. Activaremos tu plan apenas el procesador lo confirme; te avisaremos por correo.";
    const fallo = "No se pudo completar el pago. Intenta de nuevo o usa otro medio de pago.";
    busqueda.actual = "pago=confirmando";
    await abrir();
    const estados = screen.getAllByRole("status");
    expect(estados.some((e) => plano(e).includes(confirmando))).toBe(true);

    cleanup();
    busqueda.actual = "pago=error";
    await abrir();
    const alertas = screen.getAllByRole("alert");
    expect(alertas.some((e) => plano(e).includes(fallo))).toBe(true);

    cleanup();
    busqueda.actual = "";
    await abrir();
    expect(screen.queryByText(confirmando)).toBeNull();
    expect(screen.queryByText(fallo)).toBeNull();
  });

  it("C25 · persona que no es admin", async () => {
    const soporte = {
      user: { id: "u2", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "lector" },
      org: { id: "o1", name: "Empresa Prueba" },
      soporte: { operador: "Operador Prueba", hasta: "2026-12-07T15:00:00.000Z" },
    };
    const editor = { ...SESION_ADMIN, user: { ...SESION_ADMIN.user, role: "editor" } };
    for (const sesion of [soporte, editor]) {
      preparar({ sesion, cobros: COBROS });
      await abrir();
      expect(screen.getAllByText("Profesional").length).toBeGreaterThan(0);
      expect(screen.getByText("Uso del plan")).toBeTruthy();
      const nota = screen.getByRole("note");
      expect(plano(nota)).toContain("Solo un administrador puede cambiar esto.");
      for (const texto of ["Planes de Producto Prueba", "Elegir este plan", "Contactar", "Historial de cobros"]) {
        expect(screen.queryByText(texto), texto).toBeNull();
      }
      for (const nombre of ["Cancelar plan", "Reanudar plan"]) {
        expect(screen.queryByRole("button", { name: nombre }), nombre).toBeNull();
      }
      expect(mock.payments).not.toHaveBeenCalled();
      expect(mock.billingProfile).not.toHaveBeenCalled();
      expect(mock.paymentInvoice).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("C26 · cuenta sin plan en el catálogo", async () => {
    preparar({ cuenta: { plan: null, limites: null }, cobros: COBROS });
    await abrir();
    expect(await screen.findByText("Historial de cobros")).toBeTruthy();
    expect(screen.queryByText("Uso del plan")).toBeNull();
  });

  it("C27 · dentro del marco de Configuración", async () => {
    await abrir();
    expect(screen.getByText("Uso del plan")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Configuración" })).toBeTruthy();
    const plan = screen.getByRole("link", { name: "Plan" });
    expect(plan.getAttribute("href")).toBe("/configuracion/plan");
    const activos = Array.from(document.querySelectorAll('[aria-current="page"]'));
    expect(activos).toEqual([plan]);
    expect(screen.getByRole("link", { name: "Documentos" }).getAttribute("href")).toBe("/configuracion/documentos");
    expect(screen.queryByText("Solo un administrador puede cambiar esto.")).toBeNull();
  });

  it("C28 · módulo de ruta de Plan", () => {
    for (const fn of Object.values(mock)) fn.mockReturnValue(new Promise(() => {}));
    expect(typeof PlanRuta).toBe("function");
    render(<PlanRuta />);
    expect(screen.getByRole("status", { name: "Cargando tu plan" })).toBeTruthy();
  });
});

describe("#65 RF-23 · pantalla de Plan con la suscripción cancelada en el proveedor", () => {
  it("#65 RF-23 · C13 · con la suscripción cancelada en el proveedor, elegir un plan contrata", async () => {
    preparar({ cuenta: { estado: "pago_pendiente", volverAContratar: true } });
    const inicio = controlada<unknown>();
    mock.subscribe.mockReturnValue(inicio.promesa);
    const u = userEvent.setup();
    await abrir();
    const profesional = tarjetaDe("Profesional");
    expect(within(profesional).queryByRole("button", { name: "Tu plan" })).toBeNull();
    expect(within(tarjetaDe("Inicial")).getByRole("button", { name: "Contactar" })).toBeTruthy();
    await u.click(within(profesional).getByRole("button", { name: "Elegir este plan" }));
    const d = dialogo();
    expect(within(d).getByText("Contratar Profesional")).toBeTruthy();
    await u.click(within(d).getByRole("button", { name: "Continuar al pago" }));
    const enVuelo = within(d).getByRole("button", { name: "Preparando el pago…" }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    expect(mock.subscribe).toHaveBeenCalledTimes(1);
    expect(mock.subscribe).toHaveBeenCalledWith("profesional");
    expect(mock.changePlan).not.toHaveBeenCalled();
    inicio.resolver({ tipo: "redirigir", url: "https://pago.ejemplo.cl/abc" });
    await waitFor(() => expect(window.location.assign).toHaveBeenCalledWith("https://pago.ejemplo.cl/abc"));
  });

  it("#65 RF-23 · C14 · error al volver a contratar y, sin la marca, en mora se sigue cambiando de plan", async () => {
    const mensaje = "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.";
    preparar({ cuenta: { estado: "pago_pendiente", volverAContratar: true } });
    mock.subscribe.mockRejectedValue(new ApiError(502, mensaje));
    const u = userEvent.setup();
    await abrir();
    await u.click(within(tarjetaDe("Empresa")).getByRole("button", { name: "Elegir este plan" }));
    await u.click(within(dialogo()).getByRole("button", { name: "Continuar al pago" }));
    expect(await within(dialogo()).findByText(mensaje)).toBeTruthy();
    expect((within(dialogo()).getByRole("button", { name: "Continuar al pago" }) as HTMLButtonElement).disabled).toBe(false);

    cleanup();
    preparar({ cuenta: { estado: "pago_pendiente" } });
    mock.subscribe.mockClear();
    await abrir();
    await u.click(within(tarjetaDe("Empresa")).getByRole("button", { name: "Elegir este plan" }));
    expect(within(dialogo()).getByText("Cambiar al plan Empresa")).toBeTruthy();
    expect(mock.subscribe).not.toHaveBeenCalled();
  });
});

describe("RF-43 · pantalla de Plan con un medio de pago que no reanuda", () => {
  const PERIODO_FLOW = "2027-01-10T15:00:00.000Z";
  const ENERO10 = "10 de enero de 2027";
  const AVISO = "Con este medio de pago no podrás reanudar el plan. Podrás contratar de nuevo cuando termine el período pagado.";

  it("RF-43 · C19 · con Flow no se ofrece reanudar", async () => {
    preparar({ cuenta: { cancelarAlFinal: true, periodoFin: PERIODO_FLOW, sinReanudar: true } });
    await abrir();
    expect(await screen.findByText(`Tu plan termina el ${ENERO10}`)).toBeTruthy();
    expect(plano(document.body)).toContain(
      "Después de esa fecha tu cuenta queda en solo lectura. Podrás contratar de nuevo cuando termine el período pagado.",
    );
    expect(screen.queryByRole("button", { name: "Reanudar plan" })).toBeNull();
    expect(plano(document.body)).not.toContain("Reanúdalo para seguir con el mismo plan.");

    // gemelo de presencia: la misma cuenta sin la marca
    cleanup();
    preparar({ cuenta: { cancelarAlFinal: true, periodoFin: PERIODO_FLOW } });
    await abrir();
    expect(await screen.findByRole("button", { name: "Reanudar plan" })).toBeTruthy();
    expect(plano(document.body)).toContain("Reanúdalo para seguir con el mismo plan.");
  });

  it("RF-43 · C20 · el diálogo de cancelar avisa que no se podrá reanudar", async () => {
    preparar({ cuenta: { sinReanudar: true } });
    const baja = controlada<unknown>();
    mock.cancelPlan.mockReturnValue(baja.promesa);
    const u = userEvent.setup();
    await abrir();
    await u.click(boton("Cancelar plan"));
    const d = dialogo();
    expect(within(d).getByText("Cancelar tu plan")).toBeTruthy();
    expect(plano(d)).toContain(AVISO);
    expect(mock.cancelPlan).not.toHaveBeenCalled();
    await u.click(within(d).getByRole("button", { name: "Cancelar plan" }));
    const enVuelo = within(d).getByRole("button", { name: "Cancelando…" }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    expect(mock.cancelPlan).toHaveBeenCalledTimes(1);
    baja.resolver({ ok: true });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    // gemelo: sin la marca, el diálogo no lo dice
    cleanup();
    preparar();
    await abrir();
    await u.click(boton("Cancelar plan"));
    expect(within(dialogo()).getByText("Cancelar tu plan")).toBeTruthy();
    expect(plano(dialogo())).not.toContain("no podrás reanudar");
  });
});

describe("#154 RF-39 · «Contactar» con confirmación y enlace a «Tus datos»", () => {
  const PRUEBA = { estado: "prueba", pruebaDiasRestantes: 5 };
  const AVISO_OPERADOR = /un operador coordinará el pago/i;
  const ENLACE = "Descargar tus datos";

  /** Abre la pantalla y hace clic en «Contactar» del plan sin precio (Inicial). */
  async function contactarInicial() {
    const u = userEvent.setup();
    await abrir();
    // el perfil de facturación decide la vista del diálogo: se espera su lectura
    await waitFor(() => expect(mock.billingProfile).toHaveBeenCalled());
    await u.click(within(tarjetaDe("Inicial")).getByRole("button", { name: "Contactar" }));
    return u;
  }

  const enDialogo = (nombre: string) => within(dialogo()).getByRole("button", { name: nombre }) as HTMLButtonElement;

  /** El diálogo de confirmación del pedido, sin nada del pago con el procesador. */
  function esDialogoDePedido() {
    const d = dialogo();
    expect(plano(d)).toContain("Inicial de Producto Prueba");
    expect(plano(d)).toContain("30 trabajos al mes, hasta 3 personas");
    expect(within(d).getByText("Plan")).toBeTruthy();
    expect(within(d).getByText("Incluye")).toBeTruthy();
    expect(plano(d)).toMatch(AVISO_OPERADOR);
    expect(enDialogo("Enviar pedido")).toBeTruthy();
    expect(enDialogo("Cancelar")).toBeTruthy();
    expect(plano(d)).not.toContain("Pagarás en la página segura");
    expect(within(d).queryByRole("button", { name: "Continuar al pago" })).toBeNull();
  }

  it("#154 · C1 · Contactar en prueba abre el diálogo sin enviar", async () => {
    preparar({ cuenta: PRUEBA });
    await contactarInicial();
    expect(mock.subscribe).not.toHaveBeenCalled();
    esDialogoDePedido();
  });

  it("#154 · C2 · Contactar en suspendida abre el diálogo sin enviar", async () => {
    preparar({ cuenta: { estado: "suspendida", motivoSuspension: "fin_prueba" } });
    await contactarInicial();
    expect(mock.subscribe).not.toHaveBeenCalled();
    esDialogoDePedido();
  });

  it("#154 · C3 · Cancelar cierra sin enviar", async () => {
    preparar({ cuenta: PRUEBA });
    const u = await contactarInicial();
    expect(mock.subscribe).not.toHaveBeenCalled();
    await u.click(enDialogo("Cancelar"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mock.subscribe).not.toHaveBeenCalled();
  });

  it("#154 · C4 · Enviar pedido en vuelo y con éxito", async () => {
    preparar({ cuenta: PRUEBA });
    const envio = controlada<unknown>();
    mock.subscribe.mockReturnValue(envio.promesa);
    const u = await contactarInicial();
    expect(mock.subscribe).not.toHaveBeenCalled();
    await u.click(enDialogo("Enviar pedido"));
    const enVuelo = enDialogo("Enviando…");
    expect(enVuelo.disabled).toBe(true);
    expect(enDialogo("Cancelar").disabled).toBe(true);
    await u.click(enVuelo);
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeNull();
    expect(enDialogo("Enviando…").disabled).toBe(true);
    expect(mock.subscribe).toHaveBeenCalledTimes(1);
    expect(mock.subscribe).toHaveBeenCalledWith("inicial");
    envio.resolver({ tipo: "instrucciones", texto: "Te contactaremos para coordinar el pago." });
    expect(await within(dialogo()).findByText("Instrucciones de pago")).toBeTruthy();
    expect(within(dialogo()).getByText("Te contactaremos para coordinar el pago.")).toBeTruthy();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(mock.subscribe).toHaveBeenCalledTimes(1);
  });

  it("#154 · C5 · error al enviar el pedido", async () => {
    const errores = [
      new ApiError(400, "Completa los datos de facturación de tu empresa"),
      new ApiError(0, SIN_CONEXION),
    ];
    for (const error of errores) {
      preparar({ cuenta: PRUEBA });
      mock.subscribe.mockReset();
      mock.subscribe.mockRejectedValue(error);
      const u = await contactarInicial();
      expect(mock.subscribe, error.message).not.toHaveBeenCalled();
      await u.click(enDialogo("Enviar pedido"));
      expect(await within(dialogo()).findByText(error.message)).toBeTruthy();
      expect(enDialogo("Enviar pedido").disabled).toBe(false);
      expect(mock.subscribe).toHaveBeenCalledTimes(1);
      // RO-121: una confirmación que falla deja reintentar
      await u.click(enDialogo("Enviar pedido"));
      await waitFor(() => expect(mock.subscribe).toHaveBeenCalledTimes(2));
      expect(mock.subscribe.mock.calls).toEqual([["inicial"], ["inicial"]]);
      cleanup();
    }
    expect(SIN_CONEXION).toBe("No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.");
  });

  it("#154 · C6 · Contactar sin datos de facturación", async () => {
    preparar({ cuenta: PRUEBA, perfil: { ...PERFIL_COMPLETO, giro: "" } });
    await contactarInicial();
    expect(mock.subscribe).not.toHaveBeenCalled();
    const d = dialogo();
    expect(await within(d).findByText("Completa los datos de facturación de tu empresa para contratar.")).toBeTruthy();
    expect(within(d).getByRole("link", { name: "Completar datos de la empresa" }).getAttribute("href")).toBe("/configuracion/empresa");
    expect(within(d).queryByRole("button", { name: "Enviar pedido" })).toBeNull();
  });

  it("#154 · C7 · un plan con precio sigue yendo al pago", async () => {
    preparar({ cuenta: PRUEBA });
    const u = userEvent.setup();
    await abrir();
    await u.click(within(tarjetaDe("Profesional")).getByRole("button", { name: "Elegir este plan" }));
    expect(enDialogo("Continuar al pago")).toBeTruthy();
    expect(plano(dialogo())).toContain("Pagarás en la página segura de nuestro procesador de pagos");
    expect(within(dialogo()).queryByRole("button", { name: "Enviar pedido" })).toBeNull();
  });

  it("#154 · C8 · con la cuenta en curso Contactar no cambia", async () => {
    await contactarInicial();
    expect(within(dialogo()).getByText("Cambiar al plan Inicial")).toBeTruthy();
    expect(within(dialogo()).queryByRole("button", { name: "Enviar pedido" })).toBeNull();
    expect(mock.subscribe).not.toHaveBeenCalled();
  });

  const tarjetaActual = () => {
    const seccion = document.querySelector<HTMLElement>('section[aria-labelledby="plan-actual-titulo"]');
    if (!seccion) throw new Error("No hay tarjeta del plan actual");
    return seccion;
  };

  const enlaceATusDatos = () => within(tarjetaActual()).getByRole("link", { name: ENLACE }).getAttribute("href");

  it("#154 · C9 · enlace a Tus datos con la cuenta suspendida", async () => {
    for (const motivoSuspension of ["fin_prueba", "impago", "operador", "cancelacion"]) {
      preparar({ cuenta: { estado: "suspendida", motivoSuspension } });
      await abrir();
      expect(enlaceATusDatos(), motivoSuspension).toBe("/configuracion/privacidad");
      cleanup();
    }
  });

  it("#154 · C10 · enlace a Tus datos con una cancelación en curso", async () => {
    preparar({ cuenta: { estado: "activa", cancelarAlFinal: true, periodoFin: PERIODO_FIN } });
    await abrir();
    expect(enlaceATusDatos()).toBe("/configuracion/privacidad");
  });

  it("#154 · C11 · sin enlace fuera de suspensión o cancelación, o sin ser admin", async () => {
    const lector = { ...SESION_ADMIN, user: { ...SESION_ADMIN.user, role: "lector" } };
    const casos = [
      { caso: "admin activa", opciones: {} },
      { caso: "admin en prueba", opciones: { cuenta: PRUEBA } },
      { caso: "lector suspendida", opciones: { sesion: lector, cuenta: { estado: "suspendida", motivoSuspension: "impago" } } },
    ];
    for (const { caso, opciones } of casos) {
      preparar(opciones);
      await abrir();
      expect(tarjetaActual(), caso).toBeTruthy();
      expect(screen.queryByRole("link", { name: ENLACE }), caso).toBeNull();
      cleanup();
    }
  });
});
