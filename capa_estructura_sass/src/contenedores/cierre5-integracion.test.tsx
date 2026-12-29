// @vitest-environment jsdom
/**
 * Tarea 67 · bloque 8 · INT-1 (C12, C20 y C21): las pantallas comunes que tocan varios bloques, con el SDK,
 * `next/navigation` y `sonner` simulados. Sin red. Datos inventados (RN-12).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/empresa",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));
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
      changePlan: vi.fn(),
      cancelPlan: vi.fn(),
      resumePlan: vi.fn(),
    },
  };
});

import { api } from "@capabase/core/client";
import { toast } from "sonner";
import { rotuloAviso } from "../componentes/configuracion/etiquetas-avisos";
import { DetalleEmpresa } from "../plataforma/detalle-empresa";
import { PaginaPlan } from "./configuracion-plan";
import { PaginaEmpresa } from "./configuracion/pagina-empresa";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const INTERRUPTOR = "Revisar la carpeta de entrada";
const VENCIDA = "El acceso a OneDrive venció. Los documentos se guardan en la carpeta interna hasta que la conectes de nuevo.";
const SIN_REANUDAR = "Con este medio de pago no podrás reanudar el plan.";
const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
/** El aviso de la vuelta de la conexión puede salir como toast o en la página */
const salio = (aviso: string) => vi.mocked(toast.success).mock.calls.some((c) => c[0] === aviso) || texto().includes(aviso);

function sesion(role: "admin" | "editor") {
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@prueba.test", role, correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba", settings: {} },
  });
}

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
beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  vi.mocked(toast.success).mockReset();
  window.history.replaceState(null, "", "/configuracion/empresa");
  sesion("admin");
  mock.pack.mockResolvedValue({
    id: "p1",
    name: "Producto Prueba",
    branding: { productName: "Producto Prueba" },
    templates: [{ id: "t", name: "Plantilla Prueba", intake: { titleField: "persona.nombre", groupField: "persona.rut" } }],
  });
});
afterEach(() => cleanup());

// ───────────── C12 ─────────────
const conexion = (proveedor: "onedrive" | "google_drive", estado: "conectada" | "vencida") => ({ proveedor, estado, carpeta: "Documentos Prueba", disponibles: [proveedor] });

function prepararEmpresa(role: "admin" | "editor", carpeta: unknown) {
  sesion(role);
  mock.billingProfile.mockResolvedValue({ razonSocial: "", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "", pais: "Uruguay", nombreLegal: "", internacional: true });
  if (carpeta instanceof Error) mock.folderConnection.mockRejectedValue(carpeta);
  else mock.folderConnection.mockResolvedValue(carpeta);
}

async function montarEmpresa(url = "/configuracion/empresa") {
  window.history.replaceState(null, "", url);
  render(<PaginaEmpresa />);
  await screen.findByDisplayValue("Empresa Prueba");
}

const interruptor = async () => (await screen.findByRole("switch", { name: INTERRUPTOR })) as HTMLButtonElement;

describe("#67 INT-1 · pantallas del paquete", () => {
  it("C12 · carpeta, carpeta vigilada y facturación en la página de la empresa", async () => {
    // (a) OneDrive vencida
    prepararEmpresa("admin", conexion("onedrive", "vencida"));
    await montarEmpresa();
    await screen.findByText("Carpeta de entrega");
    await waitFor(() => expect(texto()).toContain(VENCIDA));
    expect(screen.getByRole("button", { name: "Conectar de nuevo" })).toBeTruthy();
    expect((await interruptor()).disabled).toBe(false);
    expect(screen.getByText("Carpeta vigilada")).toBeTruthy();
    expect((screen.getByLabelText("Carpeta de entrada") as HTMLInputElement).value).toBe("Entrada");
    expect((await screen.findByLabelText("País") as HTMLInputElement).value).toBe("Uruguay");
    expect(screen.queryByLabelText("Giro")).toBeNull();
    expect(salio("La carpeta quedó conectada.")).toBe(false);
    expect(mock.folderConnection).toHaveBeenCalledTimes(1);
    cleanup();

    // (b) la vuelta de la conexión
    await montarEmpresa("/configuracion/empresa?carpeta=conectada");
    await waitFor(() => expect(salio("La carpeta quedó conectada.")).toBe(true));
    cleanup();

    // (c) la editora
    mock.folderConnection.mockClear();
    prepararEmpresa("editor", conexion("onedrive", "vencida"));
    await montarEmpresa();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByText("Carpeta de entrega")).toBeNull();
    expect(screen.queryByText("Carpeta vigilada")).toBeNull();
    expect(mock.folderConnection).not.toHaveBeenCalled();
    cleanup();

    // (d) sin red: el error de la carpeta no tapa lo demás
    const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
    prepararEmpresa("admin", new real.ApiError(0, SIN_CONEXION));
    await montarEmpresa();
    await waitFor(() => expect(texto()).toContain(SIN_CONEXION));
    expect(screen.getByDisplayValue("Empresa Prueba")).toBeTruthy();
    expect(await screen.findByText("Carpeta vigilada")).toBeTruthy();
    cleanup();

    // (e) Google Drive
    prepararEmpresa("admin", conexion("google_drive", "conectada"));
    await montarEmpresa();
    await waitFor(() => expect(texto()).toContain("Conectada a Google Drive en la carpeta «Documentos Prueba»"));
    expect((await interruptor()).disabled).toBe(true);
    expect(texto()).toContain("La carpeta vigilada todavía no funciona con Google Drive.");
  });

  it("C20 · Plan y facturación con Flow y con Lemon Squeezy, y el detalle de la consola", async () => {
    const profesional = { id: "profesional", nombre: "Profesional", descripcion: "Plan de prueba", precioMensual: "49000", precioIva: "9310", precioTotal: "58310", limites: { trabajosMes: 150, miembros: 10 }, visible: true, orden: 1 };
    const conUsd = { ...profesional, precioUsd: "49.00" };
    const cuenta = (plan: Record<string, unknown>, extra: Record<string, unknown>) => ({
      estado: "activa",
      plan,
      periodoInicio: "2026-12-10T15:00:00.000Z",
      periodoFin: "2027-01-10T15:00:00.000Z",
      uso: { trabajosMes: 1, miembros: 1 },
      limites: profesional.limites,
      franjas: [],
      cancelarAlFinal: false,
      ...extra,
    });
    const abrir = async (plan: Record<string, unknown>, extra: Record<string, unknown>) => {
      cleanup();
      mock.account.mockResolvedValue(cuenta(plan, extra));
      mock.plans.mockResolvedValue([plan]);
      mock.payments.mockResolvedValue([]);
      mock.billingProfile.mockResolvedValue({ razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Falsa 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" });
      render(<PaginaPlan />);
      await screen.findByText("Tu plan de Producto Prueba");
      await waitFor(() => expect(screen.queryByRole("status", { name: "Cargando planes" })).toBeNull());
    };
    const u = userEvent.setup({ pointerEventsCheck: 0 });
    const reanudar = () => screen.queryByRole("button", { name: "Reanudar plan" });
    const dialogoCancelar = async () => {
      await u.click(screen.getByRole("button", { name: "Cancelar plan" }));
      return screen.findByRole("dialog");
    };

    // (a) Flow, cancelada
    await abrir(profesional, { cancelarAlFinal: true, sinReanudar: true });
    expect(reanudar()).toBeNull();
    expect(texto()).toContain("Podrás contratar de nuevo cuando termine el período pagado.");
    expect(texto()).toContain("+ IVA");
    expect(texto()).not.toContain("US$");

    // (b) Flow, al cancelar
    await abrir(profesional, { sinReanudar: true });
    const conAviso = await dialogoCancelar();
    expect(within(conAviso).getByText("Cancelar tu plan")).toBeTruthy();
    expect(conAviso.textContent).toContain(`${SIN_REANUDAR} Podrás contratar de nuevo cuando termine el período pagado.`);
    expect(mock.cancelPlan).not.toHaveBeenCalled();

    // (c) Lemon Squeezy, cancelada
    await abrir(conUsd, { cancelarAlFinal: true });
    expect(reanudar()).toBeTruthy();
    expect(texto()).toMatch(/US\$ 49\.00 ?al mes/);
    expect(texto()).toContain("Los impuestos de tu país se calculan al pagar.");
    expect(texto()).not.toContain("+ IVA");

    // (d) Lemon Squeezy, al cancelar
    await abrir(conUsd, {});
    const sinAviso = await dialogoCancelar();
    expect(within(sinAviso).getByText("Cancelar tu plan")).toBeTruthy();
    expect(sinAviso.textContent).not.toContain(SIN_REANUDAR);
    cleanup();

    // el detalle de la consola conserva lo de los dos bloques
    const nada = async () => {};
    const props: any = {
      datos: {
        empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" },
        suscripcion: { id: "sus_1", orgId: "org_1", planId: "profesional", estado: "activa", pruebaHasta: "2026-12-20T12:00:00.000Z", periodoInicio: "2027-03-01T12:00:00.000Z", periodoFin: "2027-04-01T12:00:00.000Z" },
        plan: null,
        perfilFacturacion: { razonSocial: "", rut: "", giro: "", direccion: "Calle Falsa 123", comuna: "", correoFacturacion: "facturas@prueba.test", pais: "Uruguay", nombreLegal: "Empresa Prueba LLC" },
        uso: { trabajosMes: 1, miembros: 1 },
        limites: null,
        miembros: [],
        cobros: [],
        avisos: [],
        bitacora: [],
        trabajoNocturno: false,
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
    };
    render(<DetalleEmpresa {...props} />);
    if (!screen.queryByRole("button", { name: "Habilitar trabajo nocturno" })) {
      await u.click(screen.getByRole("button", { name: "Acciones" }));
      expect(await screen.findByRole("menuitem", { name: "Habilitar trabajo nocturno" })).toBeTruthy();
      await u.keyboard("{Escape}");
    }
    const dato = (etiqueta: string) => screen.getByText(etiqueta).parentElement!.textContent;
    expect(dato("País")).toContain("Uruguay");
    expect(dato("Nombre legal")).toContain("Empresa Prueba LLC");
  });

  it("C21 · los rótulos de los avisos nuevos son sus asuntos", () => {
    const valores = { producto: "Producto Prueba", empresa: "Empresa Prueba" };
    expect(["carpeta_vencida", "carpeta_vigilada", "resumen_noche"].map((e) => rotuloAviso(e, valores))).toEqual([
      "El acceso a tu carpeta venció",
      "Llegaron archivos a la carpeta de entrada",
      "Resultado de la noche",
    ]);
  });
});
