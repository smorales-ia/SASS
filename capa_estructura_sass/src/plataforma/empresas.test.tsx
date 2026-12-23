// @vitest-environment jsdom
/**
 * RF-41 · empresas de la consola: lista, detalle, diálogos de acción y entrar como soporte (C28 a C33), con
 * `next/navigation`, `sonner` y el SDK simulados. Sin red ni base real. Datos inventados.
 * Supuestos (la spec no fija los nombres de props): `ListaEmpresas` recibe `empresas`, `planes` y `hrefEmpresa`;
 * `DetalleEmpresa` recibe `datos` (el detalle del SDK), `planes`, `hrefVolver` y los `on…` del v0 (`onSuspender`,
 * `onReactivar`, `onCambiarPlan`, `onExtenderPrueba`, `onRegistrarPago`, `onSincronizar`, `onEntrarSoporte`).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { router, toast } = vi.hoisted(() => ({
  router: vi.fn(),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/empresas",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: router, push: router, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("sonner", () => ({ toast, Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  const f = () => vi.fn();
  return {
    ...real,
    api: {
      pack: f(),
      plataforma: {
        me: f(), summary: f(), orgs: f(), org: f(), plans: f(), payments: f(), notifications: f(), audit: f(), operators: f(),
        setupInfo: f(), completeSetup: f(), login: f(), verifyCode: f(), logout: f(),
        orgAction: f(), impersonate: f(), createPlan: f(), updatePlan: f(), voidPayment: f(), uploadInvoice: f(),
        retryNotification: f(), inviteOperator: f(), deactivateOperator: f(),
      },
    },
  };
});

import { api } from "@capabase/core/client";
import { ContenedorPlataforma } from "./contenedor";
import { DetalleEmpresa } from "./detalle-empresa";
import { ListaEmpresas } from "./lista-empresas";

const sdk = api as unknown as { pack: ReturnType<typeof vi.fn>; plataforma: Record<string, ReturnType<typeof vi.fn>> };
const p = sdk.plataforma;

const OLGA = { nombre: "Olga Prueba", email: "olga@prueba.test" };
const PROFESIONAL = { id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 150, miembros: 10 }, visible: true, orden: 3 };
const BASICO = { id: "basico", nombre: "Básico", descripcion: "", precioMensual: "", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1 };

const empresa = (n: number, extra: Record<string, unknown> = {}) => ({
  id: `org_${n}`,
  nombre: `Empresa ${n}`,
  plan: "Profesional",
  estado: "activa",
  trabajosMes: 1,
  limiteTrabajos: 150,
  miembros: 2,
  alta: "2026-11-01T12:00:00.000Z",
  ...extra,
});
const DOS = [
  empresa(1, { id: "org_1", nombre: "Empresa Prueba", trabajosMes: 12, miembros: 4 }),
  empresa(2, { id: "org_2", nombre: "Otra Prueba", estado: "suspendida" }),
];

type Detalle = Record<string, unknown>;
function detalle(extra: { estado?: string; suspendidaPor?: string; motivoMora?: string; perfil?: boolean; listas?: boolean } = {}): Detalle {
  const llena = extra.listas ?? false;
  return {
    empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" },
    suscripcion: {
      id: "sus_1",
      orgId: "org_1",
      planId: "profesional",
      estado: extra.estado ?? "activa",
      pruebaHasta: "2026-12-20T12:00:00.000Z",
      periodoInicio: "2026-12-01T12:00:00.000Z",
      periodoFin: "2027-01-01T12:00:00.000Z",
      ...(extra.suspendidaPor ? { suspendidaPor: extra.suspendidaPor } : {}),
      ...(extra.motivoMora ? { motivoMora: extra.motivoMora } : {}),
    },
    plan: PROFESIONAL,
    perfilFacturacion: extra.perfil === false ? null : { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos@prueba.test" },
    uso: { trabajosMes: 12, miembros: 4 },
    limites: PROFESIONAL.limites,
    miembros: llena
      ? [{ id: "u_1", nombre: "Ana Prueba", email: "ana@prueba.test", rol: "admin" }]
      : [
          { id: "u_1", nombre: "Ana Prueba", email: "ana@prueba.test", rol: "admin", ultimoIngreso: "2026-12-05T12:00:00.000Z" },
          { id: "u_2", nombre: "Beto Prueba", email: "beto@prueba.test", rol: "editor" },
        ],
    cobros: llena ? [{ id: "cob_1", orgId: "org_1", monto: "49000", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-12-01", periodo: "2026-12" }] : [],
    avisos: llena ? [{ id: "avi_1", fecha: "2026-12-02T12:00:00.000Z", evento: "pago_rechazado", canal: "correo", estado: "fallido", intentos: 1, error: "falla de prueba" }] : [],
    bitacora: [],
  };
}

function enVuelo() {
  return vi.fn((..._args: unknown[]) => new Promise<void>(() => {}));
}
const manejadores = () => ({
  onSuspender: enVuelo(),
  onReactivar: enVuelo(),
  onCambiarPlan: enVuelo(),
  onExtenderPrueba: enVuelo(),
  onRegistrarPago: enVuelo(),
  onSincronizar: enVuelo(),
  onEntrarSoporte: enVuelo(),
});
const propsDetalle = (datos: Detalle, extra: Record<string, unknown> = {}): any =>
  ({ datos, planes: [PROFESIONAL, BASICO], hrefVolver: "/plataforma/empresas", ...manejadores(), ...extra });

const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const usuario = () => userEvent.setup({ pointerEventsCheck: 0 });
const boton = (nombre: string | RegExp, en?: HTMLElement) => (en ? within(en) : screen).getByRole("button", { name: nombre });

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
  router.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  sdk.pack.mockReset().mockResolvedValue({ branding: { productName: "Producto Prueba" } });
  for (const f of Object.values(p)) f.mockReset();
  p.me.mockResolvedValue(OLGA);
  p.plans.mockResolvedValue([PROFESIONAL, BASICO]);
});
afterEach(() => cleanup());

describe("RF-41 · lista de empresas", () => {
  const dibujar = () => render(<ContenedorPlataforma pantalla={{ tipo: "empresas" }} hrefInicio="/inicio-prueba" />);

  it("C28 · lista de empresas con búsqueda en el servidor", async () => {
    const u = usuario();
    p.orgs.mockResolvedValue(DOS);
    dibujar();

    await waitFor(() => expect(texto()).toContain("Otra Prueba"));
    for (const t of ["Nombre", "Plan", "Estado", "Uso del mes", "Miembros", "Último ingreso", "Alta", "Activa", "Suspendida", "12/150", "Sin registro"]) {
      expect(texto(), t).toContain(t);
    }
    const enlace = screen.getByRole("link", { name: "Empresa Prueba" });
    expect(enlace.getAttribute("href")).toBe("/plataforma/empresas/org_1");
    for (const etiqueta of ["Buscar", "Estado", "Plan"]) expect(screen.getAllByText(etiqueta).length, etiqueta).toBeGreaterThan(0);

    await u.type(screen.getByLabelText("Buscar"), "prueba{Enter}");
    await waitFor(() => expect(p.orgs).toHaveBeenCalledWith(expect.objectContaining({ q: "prueba" })));
    cleanup();

    p.orgs.mockReset().mockResolvedValue(Array.from({ length: 12 }, (_, i) => empresa(i + 1)));
    dibujar();
    await waitFor(() => expect(screen.getAllByRole("link").filter((a) => (a.getAttribute("href") ?? "").startsWith("/plataforma/empresas/"))).toHaveLength(10));
    const ids = new Set(screen.getAllByRole("link").map((a) => a.getAttribute("href")).filter((h) => (h ?? "").startsWith("/plataforma/empresas/")));
    expect(ids.size).toBe(10);
    expect(document.querySelector('nav[aria-label="Paginación"]')).not.toBeNull();
    cleanup();

    p.orgs.mockReset().mockResolvedValue([]);
    dibujar();
    await waitFor(() => expect(texto()).toContain("Todavía no hay empresas"));
    expect(texto()).toContain("Cuando una empresa cree su cuenta aparecerá aquí.");
    for (const etiqueta of ["Buscar", "Estado", "Plan"]) expect(screen.getAllByText(etiqueta).length, etiqueta).toBeGreaterThan(0);
    await u.type(screen.getByLabelText("Buscar"), "nada{Enter}");
    await waitFor(() => expect(texto()).toContain("Ninguna empresa coincide con los filtros"));
    expect(texto()).toContain("Prueba con otro nombre o quita algún filtro.");
    expect(boton("Quitar filtros")).not.toBeNull();
  });
});

describe("RF-41 · detalle de empresa", () => {
  it("C29 · detalle de empresa, resumen", () => {
    render(<DetalleEmpresa {...propsDetalle(detalle({ perfil: true }))} />);
    for (const t of ["Empresa Prueba", "Activa", "Plan Profesional", "Acciones", "Resumen", "Miembros (2)", "Cobros", "Avisos enviados", "Bitácora", "Suscripción", "Profesional · $49.000 + IVA al mes","Renovación", "Automática", "Trabajos este mes", "12/150", "4/10", "Datos de facturación", "Empresa Prueba SpA"]) {
      expect(texto(), t).toContain(t);
    }
    expect(screen.getByRole("link", { name: "Empresas" }).getAttribute("href")).toBe("/plataforma/empresas");
    expect(boton("Acciones")).not.toBeNull();
    cleanup();

    render(<DetalleEmpresa {...propsDetalle(detalle({ estado: "suspendida", suspendidaPor: "impago", motivoMora: "Tarjeta rechazada", perfil: false }))} />);
    for (const t of ["Suspendida", "Motivo de suspensión", "Impago", "Último error de pago: Tarjeta rechazada", "La empresa todavía no ingresa sus datos de facturación."]) {
      expect(texto(), t).toContain(t);
    }
    expect(texto()).not.toContain("Empresa Prueba SpA");
  });

  it("C30 · detalle de empresa vacío y con registros, pestañas", async () => {
    const u = usuario();
    render(<DetalleEmpresa {...propsDetalle(detalle({ listas: true }))} />);

    await u.click(screen.getByRole("tab", { name: /^Miembros/ }));
    for (const t of ["Ana Prueba", "Administrador", "Nunca ha entrado"]) expect(texto(), t).toContain(t);
    await u.click(screen.getByRole("tab", { name: "Cobros" }));
    for (const t of ["$49.000", "Pagado", "Sin factura"]) expect(texto(), t).toContain(t);
    await u.click(screen.getByRole("tab", { name: "Avisos enviados" }));
    for (const t of ["Correo", "Fallido"]) expect(texto(), t).toContain(t);
    await u.click(screen.getByRole("tab", { name: "Bitácora" }));
    expect(texto()).toContain("Sin registros");
    expect(texto()).toContain("Ningún operador ha hecho cambios en esta empresa.");
    cleanup();

    const vacio = { ...detalle({}), miembros: [] } as Detalle;
    render(<DetalleEmpresa {...propsDetalle(vacio)} />);
    await u.click(screen.getByRole("tab", { name: /^Miembros/ }));
    expect(texto()).toContain("Sin miembros");
    await u.click(screen.getByRole("tab", { name: "Cobros" }));
    expect(texto()).toContain("Sin cobros");
    await u.click(screen.getByRole("tab", { name: "Avisos enviados" }));
    expect(texto()).toContain("Sin avisos enviados");
  });
});

async function abrirAccion(u: ReturnType<typeof usuario>, etiqueta: string): Promise<HTMLElement> {
  await u.click(boton("Acciones"));
  await u.click(await screen.findByRole("menuitem", { name: etiqueta }));
  return screen.findByRole("dialog");
}
const enviar = (dialogo: HTMLElement) => dialogo.querySelector('button[type="submit"]') as HTMLButtonElement;

describe("RF-41 · acciones sobre una empresa", () => {
  it("C31 · diálogo de acción con motivo obligatorio", async () => {
    const u = usuario();
    const primera = (() => {
      let rechazar!: (e: unknown) => void;
      const promesa = new Promise<void>((_, mal) => (rechazar = mal));
      return { promesa, rechazar };
    })();
    const onSuspender = vi.fn();
    onSuspender.mockImplementationOnce(() => primera.promesa);
    onSuspender.mockResolvedValue(undefined);
    render(<DetalleEmpresa {...propsDetalle(detalle({}), { onSuspender })} />);

    const dialogo = await abrirAccion(u, "Suspender");
    expect(within(dialogo).getByText("Suspender Empresa Prueba")).not.toBeNull();
    expect(within(dialogo).getByLabelText("Motivo")).not.toBeNull();
    expect(boton("Cancelar", dialogo)).not.toBeNull();
    expect(boton("Suspender", dialogo)).not.toBeNull();
    expect((boton("Suspender", dialogo) as HTMLButtonElement).disabled).toBe(true);

    await u.type(within(dialogo).getByLabelText("Motivo"), "   ");
    expect((boton("Suspender", dialogo) as HTMLButtonElement).disabled).toBe(true);
    await u.type(within(dialogo).getByLabelText("Motivo"), "Pidió la baja");
    expect((boton("Suspender", dialogo) as HTMLButtonElement).disabled).toBe(false);

    await u.click(boton("Suspender", dialogo));
    expect(onSuspender).toHaveBeenCalledTimes(1);
    expect(onSuspender).toHaveBeenCalledWith({ motivo: "Pidió la baja" });
    const enCurso = boton("Suspendiendo…", dialogo) as HTMLButtonElement;
    expect(enCurso.disabled).toBe(true);
    expect(enCurso.getAttribute("aria-busy")).toBe("true");
    expect((boton("Cancelar", dialogo) as HTMLButtonElement).disabled).toBe(true);

    primera.rechazar(new Error("La cuenta ya está suspendida"));
    const alerta = await within(dialogo).findByRole("alert");
    expect(alerta.textContent).toContain("La cuenta ya está suspendida");
    expect((boton("Suspender", dialogo) as HTMLButtonElement).disabled).toBe(false);

    await u.click(boton("Suspender", dialogo));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onSuspender).toHaveBeenCalledTimes(2);
  });

  it("C32 · formularios de las acciones", async () => {
    const u = usuario();
    interface Caso {
      accion: string;
      estado: string;
      descripcion: string[];
      campos: string[];
      gerundio: string;
      preparar?: (dialogo: HTMLElement) => Promise<void>;
    }
    const casos: Caso[] = [
      { accion: "Suspender", estado: "activa", descripcion: ["Los miembros no podrán crear trabajos hasta que reactives la cuenta. Sus datos se conservan."], campos: [], gerundio: "Suspendiendo…" },
      { accion: "Reactivar", estado: "suspendida", descripcion: ["Los miembros vuelven a tener acceso de inmediato con el plan actual."], campos: [], gerundio: "Reactivando…" },
      {
        accion: "Cambiar plan",
        estado: "activa",
        descripcion: [],
        campos: ["Nuevo plan"],
        gerundio: "Cambiando…",
        preparar: async (d) => {
          await u.click(within(d).getByLabelText("Nuevo plan"));
          await u.click(await screen.findByRole("option", { name: /Básico/ }));
        },
      },
      {
        accion: "Extender prueba",
        estado: "prueba",
        descripcion: ["Entre 1 y 60 días."],
        campos: ["Días"],
        gerundio: "Extendiendo…",
        preparar: async (d) => {
          const dias = within(d).getByLabelText("Días") as HTMLInputElement;
          if (dias.value === "") await u.type(dias, "7");
        },
      },
      {
        accion: "Registrar pago manual",
        estado: "activa",
        descripcion: [],
        campos: ["Monto en CLP", "Fecha del pago", "Medio", "Período que paga"],
        gerundio: "Registrando…",
        preparar: async (d) => {
          const monto = within(d).getByLabelText("Monto en CLP") as HTMLInputElement;
          if (monto.value === "") await u.type(monto, "49000");
        },
      },
      { accion: "Sincronizar con el procesador de pagos", estado: "activa", descripcion: [], campos: [], gerundio: "Sincronizando…" },
      { accion: "Entrar como soporte", estado: "activa", descripcion: ["Entrarás en modo solo lectura por 30 minutos. La empresa verá este ingreso y su motivo en su bitácora."], campos: [], gerundio: "Entrando…" },
    ];

    for (const caso of casos) {
      render(<DetalleEmpresa {...propsDetalle(detalle({ estado: caso.estado }))} />);
      const dialogo = await abrirAccion(u, caso.accion);
      const t = (dialogo.textContent ?? "").replace(/\s+/g, " ");
      for (const d of caso.descripcion) expect(t, `${caso.accion}: ${d}`).toContain(d);
      for (const c of caso.campos) expect(within(dialogo).getByLabelText(c), `${caso.accion}: ${c}`).not.toBeNull();
      if (caso.accion === "Suspender") {
        expect(t).toContain("Suspender Empresa Prueba");
        expect(t.toLowerCase()).not.toContain("descargar");
      }
      if (caso.accion === "Reactivar") expect(t).toContain("Reactivar Empresa Prueba");
      if (caso.accion === "Sincronizar con el procesador de pagos") expect(within(dialogo).getByRole("button", { name: "Sincronizar" })).not.toBeNull();

      await caso.preparar?.(dialogo);
      await u.type(within(dialogo).getByLabelText("Motivo"), "Prueba de motivo");
      await u.click(enviar(dialogo));
      expect(enviar(dialogo).textContent, caso.accion).toContain(caso.gerundio);
      expect(enviar(dialogo).disabled, caso.accion).toBe(true);
      cleanup();
    }
  });
});

describe("RF-41 · entrar como soporte", () => {
  it("C33 · entrar como soporte lleva al inicio del nicho", async () => {
    const u = usuario();
    p.org.mockResolvedValue(detalle({}));
    p.impersonate.mockResolvedValue({ ok: true });
    render(<ContenedorPlataforma pantalla={{ tipo: "empresa", id: "org_1" }} hrefInicio="/inicio-prueba" />);

    await waitFor(() => expect(texto()).toContain("Empresa Prueba"));
    const dialogo = await abrirAccion(u, "Entrar como soporte");
    await u.type(within(dialogo).getByLabelText("Motivo"), "Revisión");
    await u.click(boton("Entrar", dialogo));

    await waitFor(() => expect(p.impersonate).toHaveBeenCalledWith("org_1", "Revisión"));
    expect(p.impersonate).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Modo soporte activo por 30 minutos."));
    await waitFor(() => expect(router).toHaveBeenCalledWith("/inicio-prueba"));
  });
});
