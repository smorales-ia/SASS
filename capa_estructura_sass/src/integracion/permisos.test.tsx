// @vitest-environment jsdom
/**
 * INT-1 · C8: un mismo `api.me()` decide qué ven admin y lector en las seis pantallas de la tanda
 * (Empresa, Equipo, Privacidad, Plan, la lista del inicio y la bienvenida). SDK, `next/navigation` y `sonner` simulados.
 * Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";

const { replace, push } = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/configuracion/plan",
  useSearchParams: () => new URLSearchParams(""),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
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
      account: vi.fn(),
      plans: vi.fn(),
      team: vi.fn(),
      onboarding: vi.fn(),
      billingProfile: vi.fn(),
      payments: vi.fn(),
      invite: vi.fn(),
      updateSettings: vi.fn(),
      saveBillingProfile: vi.fn(),
      hideOnboarding: vi.fn(),
      skipOnboardingStep: vi.fn(),
      createSampleJob: vi.fn(),
      exportOrgUrl: vi.fn(),
      deleteOrg: vi.fn(),
    },
  };
});

import { api } from "@capabase/core/client";
import { PaginaEmpresa, PaginaEquipo, PaginaPrivacidad } from "../contenedores/configuracion/index";
import { ListaBienvenida } from "../marco/index";
import Bienvenida from "../rutas/bienvenida";
import ConfiguracionPlan from "../rutas/configuracion-plan";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const AVISO = "Solo un administrador puede cambiar esto.";
const PERIODO_FIN = "2027-01-05T15:00:00.000Z";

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

const persona = (rol: string) => ({
  id: "usr_1",
  name: "Persona Prueba",
  email: "persona@ejemplo.cl",
  role: rol,
  lastLoginAt: "2026-12-01T10:00:00Z",
});

function preparar(rol: "admin" | "lector") {
  for (const f of Object.values(mock)) f.mockReset();
  replace.mockReset();
  push.mockReset();
  mock.me.mockResolvedValue({ user: persona(rol), org: { id: "org_1", name: "Empresa Prueba" } });
  mock.pack.mockResolvedValue({
    id: "producto",
    name: "Producto Prueba",
    branding: { productName: "Producto Prueba", tagline: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" }, locale: "es-CL" },
  });
  mock.account.mockResolvedValue({
    estado: "activa",
    plan: PROFESIONAL,
    periodoInicio: "2026-12-05T15:00:00.000Z",
    periodoFin: PERIODO_FIN,
    uso: { trabajosMes: 12, miembros: 2 },
    limites: PROFESIONAL.limites,
    franjas: [],
    cancelarAlFinal: false,
  });
  mock.plans.mockResolvedValue([PROFESIONAL, EMPRESA]);
  mock.team.mockResolvedValue({
    miembros: [persona(rol), { id: "usr_2", name: "Otra Persona", email: "otra@ejemplo.cl", role: "editor", lastLoginAt: "2026-11-20T10:00:00Z" }],
    invitaciones: [],
  });
  mock.onboarding.mockResolvedValue({
    pasos: [
      { id: "empresa", hecho: true, omitible: false },
      { id: "equipo", hecho: false, omitible: true },
      { id: "primer_trabajo", hecho: false, omitible: false },
      { id: "listo", hecho: false, omitible: false },
    ],
    oculta: false,
  });
  mock.billingProfile.mockResolvedValue({
    razonSocial: "Empresa Prueba SpA",
    rut: "11.111.111-1",
    giro: "Servicios",
    direccion: "Calle Falsa 123",
    comuna: "Santiago",
    correoFacturacion: "facturas@ejemplo.cl",
  });
  mock.payments.mockResolvedValue([]);
}

/** Deja que terminen las cargas pendientes de la pantalla montada. */
async function asentar() {
  await waitFor(() => expect(mock.me).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 30));
}

const PROHIBIDO_AL_LECTOR = ["Datos de facturación", "Invitar persona", "Planes de Producto Prueba", "Elegir este plan", "Cancelar plan", "Historial de cobros"];

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  replace.mockReset();
});
afterEach(() => cleanup());

describe("INT-1 · permisos de la tanda", () => {
  it("C8 · admin y lector en Configuración y bienvenida", async () => {
    // ── lector ──
    preparar("lector");
    const pantallasConAviso: Array<[string, React.ReactElement]> = [
      ["Empresa", <PaginaEmpresa key="e" />],
      ["Equipo", <PaginaEquipo key="q" />],
      ["Privacidad", <PaginaPrivacidad key="p"><p>Contenido del nicho</p></PaginaPrivacidad>],
      ["Plan", <ConfiguracionPlan key="l" />],
    ];
    for (const [nombre, pantalla] of pantallasConAviso) {
      const vista = render(pantalla);
      expect(await screen.findByRole("note", {}, { timeout: 2000 }), `${nombre}: aviso`).toBeTruthy();
      expect(screen.getByRole("note").textContent, nombre).toContain(AVISO);
      await asentar();
      expect(screen.queryByRole("button", { name: /Guardar/ }), `${nombre}: Guardar`).toBeNull();
      for (const texto of PROHIBIDO_AL_LECTOR) expect(screen.queryByText(new RegExp(texto)), `${nombre}: ${texto}`).toBeNull();
      vista.unmount();
    }

    const lista = render(<ListaBienvenida hrefNuevoTrabajo="/nuevo-prueba" />);
    await asentar();
    await waitFor(() => expect(screen.queryByText(/Primeros pasos/)).toBeNull());
    lista.unmount();

    const bienvenida = render(<Bienvenida hrefInicio="/inicio-prueba" hrefNuevoTrabajo="/nuevo-prueba" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/inicio-prueba"));
    expect(screen.queryByText("Confirma tu empresa")).toBeNull();
    bienvenida.unmount();

    for (const nombre of ["billingProfile", "payments", "invite", "updateSettings"]) {
      expect(mock[nombre], `lector: api.${nombre}`).not.toHaveBeenCalled();
    }

    // ── admin ──
    preparar("admin");
    const empresa = render(<PaginaEmpresa />);
    expect((await screen.findAllByText(/Datos de facturación/)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("note")).toBeNull();
    empresa.unmount();

    const equipo = render(<PaginaEquipo />);
    expect(await screen.findByRole("button", { name: /Invitar persona/ })).toBeTruthy();
    expect(screen.queryByRole("note")).toBeNull();
    equipo.unmount();

    const privacidad = render(<PaginaPrivacidad><p>Contenido del nicho</p></PaginaPrivacidad>);
    await asentar();
    expect(screen.getByText("Contenido del nicho")).toBeTruthy();
    expect(screen.queryByRole("note")).toBeNull();
    privacidad.unmount();

    const planAdmin = render(<ConfiguracionPlan />);
    expect((await screen.findAllByText(/Historial de cobros/)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("note")).toBeNull();
    planAdmin.unmount();

    const listaAdmin = render(<ListaBienvenida hrefNuevoTrabajo="/nuevo-prueba" />);
    expect((await screen.findAllByText(/Primeros pasos/)).length).toBeGreaterThan(0);
    listaAdmin.unmount();

    replace.mockReset();
    render(<Bienvenida hrefInicio="/inicio-prueba" hrefNuevoTrabajo="/nuevo-prueba" />);
    expect((await screen.findAllByText("Confirma tu empresa")).length).toBeGreaterThan(0);
    expect(replace).not.toHaveBeenCalled();
  });
});
