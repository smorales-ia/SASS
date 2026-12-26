// @vitest-environment jsdom
/**
 * #67 · RF-44 · perfil de facturación internacional en Empresa y al contratar (C26 y C27), con el SDK, `next/navigation` y
 * `sonner` simulados. Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/empresa",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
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
      updateSettings: vi.fn(),
      billingProfile: vi.fn(),
      saveBillingProfile: vi.fn(),
      folderConnection: vi.fn(),
      connectFolder: vi.fn(),
      disconnectFolder: vi.fn(),
      account: vi.fn(),
      plans: vi.fn(),
      payments: vi.fn(),
      paymentInvoice: vi.fn(),
      subscribe: vi.fn(),
    },
  };
});

import { api } from "@capabase/core/client";
import { PaginaPlan } from "../configuracion-plan";
import { PaginaEmpresa } from "./pagina-empresa";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const VACIO = { razonSocial: "", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" };
const INTERNACIONAL = { ...VACIO, pais: "", nombreLegal: "", internacional: true };
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";

const campo = (nombre: string) => screen.getByLabelText(nombre) as HTMLInputElement;
const boton = (nombre: string | RegExp) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;

async function montarEmpresa() {
  render(<PaginaEmpresa />);
  await screen.findByDisplayValue("Empresa Prueba");
  await screen.findByRole("button", { name: "Guardar datos" });
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "admin", correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.folderConnection.mockResolvedValue({ proveedor: "interna", estado: null, disponibles: [] });
  mock.billingProfile.mockResolvedValue({ ...INTERNACIONAL });
});
afterEach(() => cleanup());

describe("#67 RF-44 · perfil internacional", () => {
  it("C26 · formulario internacional", async () => {
    let rechazar!: (e: Error) => void;
    mock.saveBillingProfile.mockReturnValueOnce(
      new Promise((_ok, no) => {
        rechazar = no;
      }),
    );
    const u = userEvent.setup();
    await montarEmpresa();
    for (const etiqueta of ["RUT", "Giro", "Comuna", "Razón social"]) expect(screen.queryByLabelText(etiqueta), etiqueta).toBeNull();
    await u.type(campo("País"), "Uruguay");
    await u.type(campo("Nombre legal"), "Empresa Prueba LLC");
    await u.type(campo("Dirección"), "Calle Falsa 123");
    await u.type(campo("Correo de facturación"), "facturas@prueba.test");
    await u.click(boton("Guardar datos"));
    expect(mock.saveBillingProfile).toHaveBeenCalledTimes(1);
    expect(mock.saveBillingProfile.mock.calls[0][0]).toMatchObject({ pais: "Uruguay", nombreLegal: "Empresa Prueba LLC", direccion: "Calle Falsa 123", correoFacturacion: "facturas@prueba.test" });
    expect(boton("Guardando…").disabled).toBe(true);
    rechazar(new TypeError("fetch failed"));
    await waitFor(() => expect(document.body.textContent).toContain(SIN_CONEXION));
    expect(boton("Guardar datos").disabled).toBe(false);
    cleanup();

    // gemelo: sin `internacional`, los seis campos de hoy
    mock.billingProfile.mockResolvedValue({ ...VACIO });
    await montarEmpresa();
    for (const etiqueta of ["Razón social", "RUT", "Giro", "Dirección", "Comuna", "Correo de facturación"]) expect(campo(etiqueta), etiqueta).toBeTruthy();
    for (const etiqueta of ["País", "Nombre legal"]) expect(screen.queryByLabelText(etiqueta), etiqueta).toBeNull();
  });

  it("C27 · el perfil internacional deja contratar", async () => {
    const ESTUDIO = { id: "estudio", nombre: "Estudio", descripcion: "", precioMensual: "49000", precioIva: "9310", precioTotal: "58310", precioUsd: "49.00", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1 };
    mock.billingProfile.mockResolvedValue({ ...INTERNACIONAL, pais: "Uruguay", nombreLegal: "Empresa Prueba LLC", direccion: "Calle Falsa 123", correoFacturacion: "facturas@prueba.test" });
    mock.account.mockResolvedValue({
      estado: "prueba",
      plan: ESTUDIO,
      periodoInicio: "2027-01-01T15:00:00.000Z",
      periodoFin: "2027-01-15T15:00:00.000Z",
      pruebaDiasRestantes: 9,
      uso: { trabajosMes: 1, miembros: 1 },
      limites: ESTUDIO.limites,
      franjas: [],
      cancelarAlFinal: false,
    });
    mock.plans.mockResolvedValue([ESTUDIO]);
    mock.payments.mockResolvedValue([]);
    const u = userEvent.setup({ pointerEventsCheck: 0 });
    render(<PaginaPlan />);
    await u.click(await screen.findByRole("button", { name: "Elegir este plan" }));
    const d = await screen.findByRole("dialog");
    expect(within(d).getByText("Revisa el resumen antes de continuar.")).toBeTruthy();
    expect((d.textContent ?? "").replace(/\s+/g, " ")).toMatch(/US\$ 49\.00\s*al mes/);
    expect(d.textContent).not.toContain("Completa los datos de facturación de tu empresa");
  });
});
