// @vitest-environment jsdom
/**
 * RF-41 · planes, cobros, avisos, bitácora y operadores de la consola (C34 a C38), con `next/navigation`, `sonner` y
 * el SDK simulados. Sin red ni base real. Datos inventados. «En vuelo» = la promesa sigue pendiente.
 * Supuestos (la spec no fija los nombres de props; se siguen los del v0): `ListaPlanes` → `planes`, `onGuardar`;
 * `ListaCobros` → `cobros`, `hrefEmpresa`, `onRegistrarFactura`, `onAnular`; `ListaEnviosAvisos` → `envios`,
 * `onReintentarEnvio`; `BitacoraPlataforma` → `entradas`; `ListaOperadores` → `operadores`; `ListaEmpresas` →
 * `empresas`, `planes`, `hrefEmpresa`; todas con `error` y `onReintentar`. Las filas se buscan dentro de la tabla de
 * escritorio (el v0 dibuja además tarjetas para móvil con los mismos botones).
 */
import type { ReactElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { router, toast } = vi.hoisted(() => ({
  router: vi.fn(),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/operadores",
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
import { BitacoraPlataforma } from "./bitacora-plataforma";
import { ContenedorPlataforma } from "./contenedor";
import { ListaCobros } from "./lista-cobros";
import { ListaEmpresas } from "./lista-empresas";
import { ListaEnviosAvisos } from "./lista-envios-avisos";
import { ListaOperadores } from "./lista-operadores";
import { ListaPlanes } from "./lista-planes";

const sdk = api as unknown as { pack: ReturnType<typeof vi.fn>; plataforma: Record<string, ReturnType<typeof vi.fn>> };
const p = sdk.plataforma;

const OLGA = { nombre: "Olga Prueba", email: "olga@prueba.test" };
const ERROR_CARGA = "Algo no salió bien. Inténtalo de nuevo.";
const ENLACE = "http://localhost/plataforma/alta?t=tok_invita";

const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const usuario = () => userEvent.setup({ pointerEventsCheck: 0 });
const boton = (nombre: string | RegExp, en?: HTMLElement) => (en ? within(en) : screen).getByRole("button", { name: nombre });
const props = (x: Record<string, unknown>): any => x;
const enVuelo = () => vi.fn((..._args: unknown[]) => new Promise<void>(() => {}));
const tabla = () => document.querySelector("table") as HTMLElement;
const fila = (nombre: string) => {
  const f = within(tabla()).getAllByRole("row").find((r) => (r.textContent ?? "").includes(nombre));
  if (!f) throw new Error(`sin fila para ${nombre}`);
  return f as HTMLElement;
};
const botonesDe = (en: HTMLElement, nombre: RegExp) => within(en).queryAllByRole("button", { name: nombre });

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
});
afterEach(() => cleanup());

const PROFESIONAL = { id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 150, miembros: 10 }, visible: true, orden: 3 };
const BASICO = { id: "basico", nombre: "Básico", descripcion: "", precioMensual: "", limites: { trabajosMes: 30, miembros: 3 }, visible: false, orden: 1 };

describe("RF-41 · planes", () => {
  it("C34 · planes", async () => {
    const u = usuario();
    const onGuardar = enVuelo();
    render(<ListaPlanes {...props({ planes: [PROFESIONAL, BASICO], onGuardar })} />);

    for (const t of ["Planes", "Precios y límites que ven las empresas al elegir su suscripción.", "Un plan con empresas suscritas no se borra: se oculta.", "$49.000", "A convenir", "Visible", "Oculto"]) {
      expect(texto(), t).toContain(t);
    }
    expect(texto()).not.toContain("Borrar");
    expect(texto()).not.toContain("Eliminar");

    await u.click(boton("Nuevo plan"));
    const nuevo = await screen.findByRole("dialog");
    for (const etiqueta of ["Nombre", "Descripción", "Precio mensual en CLP", "Trabajos por mes", "Personas", "Orden"]) {
      expect(within(nuevo).getByLabelText(etiqueta), etiqueta).not.toBeNull();
    }
    expect((boton("Crear plan", nuevo) as HTMLButtonElement).disabled).toBe(true);
    cleanup();

    render(<ListaPlanes {...props({ planes: [PROFESIONAL, BASICO], onGuardar })} />);
    await u.click(screen.getByRole("button", { name: "Editar Básico" }));
    const edicion = await screen.findByRole("dialog");
    expect((edicion.textContent ?? "")).toContain("Editar Básico");
    expect((edicion.textContent ?? "")).toContain("Los cambios de precio rigen desde el próximo cobro de cada empresa.");
    await u.click(boton("Guardar cambios", edicion));
    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ id: "basico" });
    const guardando = boton("Guardando…", edicion) as HTMLButtonElement;
    expect(guardando.disabled).toBe(true);
  });
});

describe("RF-41 · cobros", () => {
  const cobro = (extra: Record<string, unknown>) => ({ moneda: "CLP", monto: "49000", fecha: "2026-12-01", periodo: "2026-12", ...extra });
  const COBROS = [
    cobro({ id: "cob_1", orgId: "org_1", empresa: "Empresa Prueba", estado: "pagado", proveedor: "mercadopago" }),
    cobro({ id: "cob_2", orgId: "org_2", empresa: "Otra Prueba", estado: "pagado", proveedor: "manual", factura: { folio: "100", archivo: "f.pdf" } }),
    cobro({ id: "cob_3", orgId: "org_3", empresa: "Tercera Prueba", estado: "anulado", proveedor: "manual" }),
  ];

  it("C35 · cobros", async () => {
    const u = usuario();
    const onRegistrarFactura = enVuelo();
    render(<ListaCobros {...props({ cobros: COBROS, hrefEmpresa: (id: string) => `/plataforma/empresas/${id}`, onRegistrarFactura, onAnular: enVuelo() })} />);

    expect(texto()).toContain("Cobros");
    for (const etiqueta of ["Estado", "Período"]) expect(screen.getAllByText(etiqueta).length, etiqueta).toBeGreaterThan(0);

    const f1 = fila("Empresa Prueba");
    const f2 = fila("Otra Prueba");
    const f3 = fila("Tercera Prueba");
    expect(botonesDe(f1, /Registrar factura/)).toHaveLength(1);
    expect(botonesDe(f2, /Registrar factura/)).toHaveLength(0);
    expect(botonesDe(f3, /Registrar factura/)).toHaveLength(0);
    expect(botonesDe(f2, /Anular/)).toHaveLength(1);
    expect(botonesDe(f1, /Anular/)).toHaveLength(0);
    expect(botonesDe(f3, /Anular/)).toHaveLength(0);
    expect(f2.textContent).toContain("100");
    expect(f2.textContent).toContain("Manual");
    expect(f3.textContent).toContain("Anulado");

    await u.click(botonesDe(f1, /Registrar factura/)[0]);
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByLabelText("Folio")).not.toBeNull();
    expect(within(dialogo).getByLabelText("Factura en PDF")).not.toBeNull();
    await u.type(within(dialogo).getByLabelText("Folio"), "100");
    await u.upload(within(dialogo).getByLabelText("Factura en PDF"), new File(["%PDF-prueba"], "factura.pdf", { type: "application/pdf" }));
    await u.click(dialogo.querySelector('button[type="submit"]') as HTMLButtonElement);
    expect(onRegistrarFactura).toHaveBeenCalledTimes(1);
    const subiendo = boton("Subiendo…", dialogo) as HTMLButtonElement;
    expect(subiendo.disabled).toBe(true);
  });
});

describe("RF-41 · avisos y bitácora", () => {
  const aviso = (extra: Record<string, unknown>) => ({ fecha: "2026-12-02T12:00:00.000Z", evento: "pago_rechazado", canal: "correo", intentos: 1, orgId: "org_1", empresa: "Empresa Prueba", ...extra });
  const FILAS = [
    { id: "bpl_1", operador: "Olga Prueba", accion: "suspend", detalle: "", motivo: "Pidió la baja", fecha: "2026-12-02T15:00:00.000Z" },
    { id: "bpl_2", operador: "Pedro Prueba", accion: "crear-plan", detalle: "plan basico", motivo: "", fecha: "2026-12-02T03:00:00.000Z" },
    { id: "bpl_3", operador: "Pedro Prueba", accion: "anular-cobro", detalle: "cobro cob_1", motivo: "Duplicado", fecha: "2026-12-01T12:00:00.000Z" },
  ];

  it("C36 · avisos y bitácora", async () => {
    const u = usuario();
    const onReintentarEnvio = enVuelo();
    const envios = [aviso({ id: "avi_1", estado: "fallido", error: "falla de prueba" }), aviso({ id: "avi_2", estado: "enviado", empresa: "Otra Prueba", orgId: "org_2" })];
    render(<ListaEnviosAvisos {...props({ envios, onReintentarEnvio })} />);

    expect(texto()).toContain("Avisos");
    expect(texto()).toContain("Envíos de avisos a las empresas. Hay 1 envío fallido.");
    const reintentar = botonesDe(tabla(), /Reintentar/);
    expect(reintentar).toHaveLength(1);
    await u.click(reintentar[0]);
    const enCurso = within(tabla()).getByRole("button", { name: "Reintentando…" }) as HTMLButtonElement;
    expect(enCurso.disabled).toBe(true);
    cleanup();

    render(<BitacoraPlataforma {...props({ entradas: FILAS })} />);
    expect(texto()).toContain("Bitácora");
    expect(texto()).toContain("Olga Prueba · suspend");
    expect(texto()).toContain("Motivo: Pidió la baja");
    await u.type(screen.getByLabelText("Buscar"), "duplicado");
    await waitFor(() => expect(texto()).not.toContain("Olga Prueba · suspend"));
    expect(texto()).toContain("Pedro Prueba · anular-cobro");
    expect(texto()).not.toContain("crear-plan");
  });
});

describe("RF-41 · operadores", () => {
  const PERSONAS = [
    { id: "opr_1", nombre: "Olga Prueba", email: "olga@prueba.test", activo: true, creado: "2026-11-01T12:00:00.000Z" },
    { id: "opr_2", nombre: "Pedro Prueba", email: "pedro@prueba.test", activo: true, creado: "2026-11-02T12:00:00.000Z" },
  ];
  const dibujar = () => render(<ContenedorPlataforma pantalla={{ tipo: "operadores" }} hrefInicio="/inicio-prueba" />);

  async function invitar(u: ReturnType<typeof usuario>) {
    await waitFor(() => expect(texto()).toContain("Pedro Prueba"));
    await u.click(boton("Invitar operador"));
    const dialogo = await screen.findByRole("dialog");
    await u.type(within(dialogo).getByLabelText("Correo"), "nuevo@prueba.test");
    await u.click(boton("Enviar invitación", dialogo));
    return dialogo;
  }

  it("C37 · operadores con «(tú)» y enlace de invitación", async () => {
    const u = usuario();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    p.me.mockResolvedValue(OLGA);
    p.operators.mockResolvedValue(PERSONAS);
    p.inviteOperator.mockResolvedValue({ ok: true, email: "nuevo@prueba.test", enlace: ENLACE });
    dibujar();

    await waitFor(() => expect(texto()).toContain("Pedro Prueba"));
    const olga = fila("Olga Prueba");
    const pedro = fila("Pedro Prueba");
    expect(olga.textContent).toContain("(tú)");
    expect(botonesDe(olga, /Desactivar/)).toHaveLength(0);
    expect(pedro.textContent).not.toContain("(tú)");
    expect(within(pedro).getByRole("button", { name: "Desactivar a Pedro Prueba" })).not.toBeNull();

    await u.click(boton("Invitar operador"));
    const dialogo = await screen.findByRole("dialog");
    expect((dialogo.textContent ?? "")).toContain("Le enviaremos un enlace para crear su cuenta. El enlace vence en 24 horas.");
    await u.type(within(dialogo).getByLabelText("Correo"), "nuevo@prueba.test");
    await u.click(boton("Enviar invitación", dialogo));

    await waitFor(() => expect(p.inviteOperator).toHaveBeenCalledWith("nuevo@prueba.test"));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Invitación enviada."));
    await waitFor(() => expect(texto()).toContain(ENLACE));
    await u.click(await screen.findByRole("button", { name: "Copiar enlace" }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(ENLACE);
    cleanup();

    toast.success.mockReset();
    p.inviteOperator.mockReset().mockResolvedValue({ ok: true, email: "nuevo@prueba.test" });
    dibujar();
    await invitar(u);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Invitación enviada."));
    expect(texto()).not.toContain(ENLACE);
    expect(screen.queryByRole("button", { name: "Copiar enlace" })).toBeNull();
  });
});

describe("RF-41 · listas vacías y con error", () => {
  const alVacio: Array<[string, (extra?: Record<string, unknown>) => ReactElement, string]> = [
    ["cobros", (e) => <ListaCobros {...props({ cobros: [], hrefEmpresa: () => "/", onRegistrarFactura: vi.fn(), onAnular: vi.fn(), ...e })} />, "Todavía no hay cobros"],
    ["avisos", (e) => <ListaEnviosAvisos {...props({ envios: [], onReintentarEnvio: vi.fn(), ...e })} />, "Todavía no se han enviado avisos"],
    ["operadores", (e) => <ListaOperadores {...props({ operadores: [], onInvitar: vi.fn(), onDesactivar: vi.fn(), ...e })} />, "No hay operadores"],
    ["bitácora", (e) => <BitacoraPlataforma {...props({ entradas: [], ...e })} />, "La bitácora está vacía"],
  ];
  const seis: Array<[string, (extra?: Record<string, unknown>) => ReactElement]> = [
    ...alVacio.map(([n, f]) => [n, f] as [string, (extra?: Record<string, unknown>) => ReactElement]),
    ["planes", (e) => <ListaPlanes {...props({ planes: [], onGuardar: vi.fn(), ...e })} />],
    ["empresas", (e) => <ListaEmpresas {...props({ empresas: [], planes: [], hrefEmpresa: () => "/", ...e })} />],
  ];

  it("C38 · listas vacías y con error", async () => {
    const u = usuario();
    for (const [nombre, dibujar, vacio] of alVacio) {
      render(dibujar());
      expect(texto(), nombre).toContain(vacio);
      cleanup();
    }
    for (const [nombre, dibujar] of seis) {
      const onReintentar = vi.fn();
      render(dibujar({ error: ERROR_CARGA, onReintentar }));
      expect(texto(), nombre).toContain(ERROR_CARGA);
      await u.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(onReintentar, nombre).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });
});
