// @vitest-environment jsdom
/**
 * RF-38 · Equipo con el SDK, `next/navigation` y `sonner` simulados (C15 a C22).
 * RF-51 · quitar el segundo factor de un miembro (C34).
 * Sin red. Datos inventados. Una fila puede dibujarse dos veces (lista móvil y tabla): se usa el primer elemento.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/equipo",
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
      team: vi.fn(),
      account: vi.fn(),
      invite: vi.fn(),
      setRole: vi.fn(),
      removeMember: vi.fn(),
      sendResetLink: vi.fn(),
      resendInvitation: vi.fn(),
      cancelInvitation: vi.fn(),
      removeMemberTotp: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaEquipo } from "./pagina-equipo";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const NOTA = "Solo un administrador puede cambiar esto.";
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";

type Usuario = ReturnType<typeof userEvent.setup>;

function controlada<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((ok) => {
    resolver = ok;
  });
  return { promesa, resolver };
}

const persona = (rol: string) => ({
  id: "u1",
  name: "Persona Prueba",
  email: "persona@ejemplo.cl",
  role: rol,
  correoVerificado: true,
});

const EQUIPO = (rol: string) => ({
  miembros: [
    persona(rol),
    { id: "u2", name: "Persona Dos", email: "dos@ejemplo.cl", role: "lector", correoVerificado: true },
  ],
  invitaciones: [
    { id: "i1", email: "tres@ejemplo.cl", rol: "editor", enviada: "2026-01-02T10:00:00.000Z", vence: "2026-01-09T10:00:00.000Z" },
  ],
});

function preparar(rol = "admin", limite: number | null = 5) {
  mock.me.mockResolvedValue({ user: persona(rol), org: { id: "o1", name: "Empresa Prueba" } });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.team.mockResolvedValue(EQUIPO(rol));
  mock.account.mockResolvedValue({
    estado: "activa",
    plan: null,
    uso: { trabajosMes: 0, miembros: 2 },
    limites: limite === null ? null : { miembros: limite },
    franjas: [],
    cancelarAlFinal: false,
  });
  for (const f of ["invite", "setRole", "removeMember", "sendResetLink", "resendInvitation", "cancelInvitation"]) {
    mock[f].mockResolvedValue({});
  }
}

async function avisoSalio(texto: string) {
  await waitFor(() => {
    const comoToast = toast.success.mock.calls.some((c) => c[0] === texto);
    expect(comoToast || (document.body.textContent ?? "").includes(texto), `aviso «${texto}»`).toBe(true);
  });
}

const primero = <T,>(lista: T[]): T => lista[0];
const botones = (nombre: string | RegExp) => screen.queryAllByRole("button", { name: nombre }) as HTMLButtonElement[];
const boton = (nombre: string | RegExp) => primero(screen.getAllByRole("button", { name: nombre })) as HTMLButtonElement;

async function montar() {
  render(<PaginaEquipo />);
  await screen.findAllByText("Persona Dos");
}

async function dialogoDe(titulo: string) {
  const t = await screen.findByRole("heading", { name: titulo });
  const d = t.closest('[role="alertdialog"],[role="dialog"]') as HTMLElement | null;
  expect(d, `diálogo «${titulo}»`).not.toBeNull();
  return d as HTMLElement;
}

/** El botón de confirmar es el que no cancela. */
function confirmar(dialogo: HTMLElement) {
  const b = within(dialogo)
    .getAllByRole("button")
    .find((x) => !/cancelar|cerrar$/i.test(x.textContent ?? ""));
  expect(b, "botón de confirmar").toBeTruthy();
  return b as HTMLButtonElement;
}

async function abrirInvitar(u: Usuario) {
  await u.click(boton("Invitar persona"));
  return dialogoDe("Invitar persona");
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
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  preparar();
});
afterEach(() => cleanup());

describe("RF-38 · Equipo", () => {
  it("C15 · contador y límite", async () => {
    await montar();
    const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
    expect(texto()).toMatch(/3 de 5 personas de tu plan/);
    expect(texto()).toMatch(/\(incluye 1 invitación pendiente\)/);
    expect(boton("Invitar persona").disabled).toBe(false);
    expect(screen.getAllByText("Tú").length).toBeGreaterThan(0);
    expect(screen.queryAllByLabelText("Rol de Persona Prueba")).toHaveLength(0);
    expect(botones("Acciones para Persona Prueba")).toHaveLength(0);
    expect(screen.getAllByLabelText("Rol de Persona Dos").length).toBeGreaterThan(0);
    expect(screen.getByText("Invitaciones pendientes")).toBeTruthy();
    expect(screen.getAllByText("tres@ejemplo.cl").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Editor").length).toBeGreaterThan(0);
    cleanup();

    preparar("admin", 3);
    await montar();
    const alcanzado = boton("Tu plan permite 3 personas");
    expect(alcanzado.disabled).toBe(true);
    expect(botones("Invitar persona")).toHaveLength(0);
    const enlace = screen.getByRole("link", { name: "Cambiar plan" });
    expect(enlace.getAttribute("href")).toBe("/configuracion/plan");
    cleanup();

    preparar("admin", null);
    await montar();
    expect(document.body.textContent ?? "").not.toMatch(/personas de tu plan/);
    expect(boton("Invitar persona").disabled).toBe(false);
  });

  it("C16 · invitar", async () => {
    const envio = controlada<unknown>();
    mock.invite.mockReturnValue(envio.promesa);
    const u = userEvent.setup();
    await montar();
    expect(mock.team).toHaveBeenCalledTimes(1);
    const d = await abrirInvitar(u);
    await u.type(within(d).getByLabelText("Correo"), "Nueva.Persona@Ejemplo.cl");
    await u.click(within(d).getByRole("radio", { name: /Lector/ }));
    await u.click(within(d).getByRole("button", { name: "Enviar invitación" }));
    expect(mock.invite).toHaveBeenCalledTimes(1);
    const arg = mock.invite.mock.calls[0][0] as { email: string; role: string; name?: string };
    expect(arg.email).toBe("nueva.persona@ejemplo.cl");
    expect(arg.role).toBe("lector");
    expect(arg.name).toBeUndefined();
    expect((within(d).getByRole("button", { name: "Enviando…" }) as HTMLButtonElement).disabled).toBe(true);

    envio.resolver({});
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    await avisoSalio("Invitación enviada a nueva.persona@ejemplo.cl");
    await waitFor(() => expect(mock.team).toHaveBeenCalledTimes(2));
  });

  it("C17 · error al invitar", async () => {
    const u = userEvent.setup();
    await montar();
    const d = await abrirInvitar(u);
    const correo = within(d).getByLabelText("Correo");
    await u.type(correo, "nombre@");
    await u.click(within(d).getByRole("button", { name: "Enviar invitación" }));
    expect(await within(d).findByText("Escribe un correo válido, por ejemplo nombre@empresa.cl.")).toBeTruthy();
    expect(mock.invite).not.toHaveBeenCalled();

    mock.invite.mockRejectedValue(
      new ApiError(402, "Tu plan permite 5 personas. Cambia de plan o quita a alguien para invitar."),
    );
    await u.clear(correo);
    await u.type(correo, "nombre@empresa.cl");
    await u.click(within(d).getByRole("button", { name: "Enviar invitación" }));
    const alerta = await within(d).findByRole("alert");
    expect(alerta.textContent).toContain("Tu plan permite 5 personas. Cambia de plan o quita a alguien para invitar.");
    expect(mock.invite).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it("C18 · cambiar rol", async () => {
    const cambio = controlada<unknown>();
    mock.setRole.mockReturnValue(cambio.promesa);
    const u = userEvent.setup();
    await montar();
    const selector = primero(screen.getAllByRole("combobox", { name: "Rol de Persona Dos" })) as HTMLButtonElement;
    await u.click(selector);
    await u.click(await screen.findByRole("option", { name: "Editor" }));
    expect(mock.setRole).toHaveBeenCalledTimes(1);
    expect(mock.setRole).toHaveBeenCalledWith("u2", "editor");
    const durante = primero(screen.getAllByRole("combobox", { name: "Rol de Persona Dos" })) as HTMLButtonElement;
    expect(durante.disabled).toBe(true);
    expect(screen.getAllByText("Guardando…").length).toBeGreaterThan(0);

    cambio.resolver({});
    await avisoSalio("Persona Dos ahora es editor");
  });

  it("C19 · restablecer y quitar", async () => {
    const baja = controlada<unknown>();
    mock.removeMember.mockReturnValue(baja.promesa);
    const u = userEvent.setup();
    await montar();

    await u.click(boton("Acciones para Persona Dos"));
    await u.click(await screen.findByRole("menuitem", { name: "Enviar enlace para restablecer contraseña" }));
    expect(mock.sendResetLink).toHaveBeenCalledTimes(1);
    expect(mock.sendResetLink).toHaveBeenCalledWith("u2");
    await avisoSalio("Enviamos el enlace a dos@ejemplo.cl");

    await waitFor(() => expect(botones("Acciones para Persona Dos").length).toBeGreaterThan(0));
    await u.click(boton("Acciones para Persona Dos"));
    await u.click(await screen.findByRole("menuitem", { name: "Quitar de la empresa" }));
    const d = await dialogoDe("Quitar a Persona Dos");
    await u.click(confirmar(d));
    expect(mock.removeMember).toHaveBeenCalledTimes(1);
    expect(mock.removeMember).toHaveBeenCalledWith("u2");
    const pendiente = within(d).getByRole("button", { name: "Quitando…" }) as HTMLButtonElement;
    expect(pendiente.disabled).toBe(true);

    baja.resolver({ ok: true });
    await avisoSalio("Persona Dos ya no es parte de la empresa");
    await waitFor(() => expect(mock.team).toHaveBeenCalledTimes(2));
  });

  it("C20 · reenviar y anular", async () => {
    const reenvio = controlada<unknown>();
    const anulacion = controlada<unknown>();
    mock.resendInvitation.mockReturnValue(reenvio.promesa);
    mock.cancelInvitation.mockReturnValue(anulacion.promesa);
    const u = userEvent.setup();
    await montar();

    await u.click(boton(/^Reenviar/));
    expect(mock.resendInvitation).toHaveBeenCalledTimes(1);
    expect(mock.resendInvitation).toHaveBeenCalledWith("i1");
    expect(botones("Reenviando…").length).toBeGreaterThan(0);
    reenvio.resolver({});
    await avisoSalio("Reenviamos la invitación a tres@ejemplo.cl");

    await waitFor(() => expect(botones(/^Anular/).length).toBeGreaterThan(0));
    await u.click(boton(/^Anular/));
    const d = await dialogoDe("Anular invitación");
    await u.click(within(d).getByRole("button", { name: "Anular invitación" }));
    expect(mock.cancelInvitation).toHaveBeenCalledTimes(1);
    expect(mock.cancelInvitation).toHaveBeenCalledWith("i1");
    expect((within(d).getByRole("button", { name: "Anulando…" }) as HTMLButtonElement).disabled).toBe(true);

    anulacion.resolver({});
    await avisoSalio("Invitación anulada");
    await waitFor(() => expect(mock.team).toHaveBeenCalledTimes(2));
  });

  it("C21 · rol sin edición", async () => {
    preparar("lector");
    await montar();
    expect(screen.getAllByText("Persona Dos").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Lector").length).toBeGreaterThan(0);
    expect(botones("Invitar persona")).toHaveLength(0);
    expect(botones(/^Acciones para/)).toHaveLength(0);
    expect(botones(/^Reenviar/)).toHaveLength(0);
    expect(botones(/^Anular/)).toHaveLength(0);
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
    expect(screen.getByRole("note").textContent).toContain(NOTA);
    cleanup();

    preparar("admin");
    await montar();
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("C22 · carga y error", async () => {
    const primera = controlada<unknown>();
    mock.team.mockReset();
    mock.team.mockReturnValueOnce(primera.promesa).mockResolvedValue(EQUIPO("admin"));
    const u = userEvent.setup();
    render(<PaginaEquipo />);
    const estado = await screen.findByRole("status");
    expect(estado.textContent).toContain("Cargando miembros");

    // El primer intento falla: se reemplaza por un rechazo
    cleanup();
    mock.team.mockReset();
    mock.team.mockRejectedValueOnce(new ApiError(0, SIN_CONEXION)).mockResolvedValue(EQUIPO("admin"));
    render(<PaginaEquipo />);
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(SIN_CONEXION);
    expect(mock.team).toHaveBeenCalledTimes(1);
    await u.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(mock.team).toHaveBeenCalledTimes(2);
    await screen.findAllByText("Persona Dos");
  });
});

describe("RF-51 · segundo factor en Equipo", () => {
  const OPCION = "Quitar segundo factor";

  function conFactor() {
    mock.me.mockResolvedValue({ user: { ...persona("admin"), id: "u9", name: "Admin Prueba" }, org: { id: "o1", name: "Empresa Prueba" } });
    mock.team.mockResolvedValue({
      miembros: [
        { id: "u2", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "editor", correoVerificado: true, segundoFactor: true },
        { id: "u3", name: "Otra Persona", email: "otra@ejemplo.cl", role: "lector", correoVerificado: true, segundoFactor: false },
      ],
      invitaciones: [],
    });
  }

  async function abrirDialogo(u: Usuario) {
    render(<PaginaEquipo />);
    await screen.findAllByText("Persona Prueba");
    await u.click(boton("Acciones para Persona Prueba"));
    await u.click(await screen.findByRole("menuitem", { name: OPCION }));
    return dialogoDe("Quitar el segundo factor de Persona Prueba");
  }

  it("C34 · quitar el segundo factor de un miembro", async () => {
    conFactor();
    const baja = controlada<unknown>();
    mock.removeMemberTotp.mockReturnValue(baja.promesa);
    const u = userEvent.setup();
    const d = await abrirDialogo(u);
    await u.click(within(d).getByRole("button", { name: OPCION }));
    expect(mock.removeMemberTotp).toHaveBeenCalledTimes(1);
    expect(mock.removeMemberTotp).toHaveBeenCalledWith("u2");
    expect((within(d).getByRole("button", { name: "Quitando…" }) as HTMLButtonElement).disabled).toBe(true);
    baja.resolver({ ok: true });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Quitamos el segundo factor de Persona Prueba"));
    cleanup();

    conFactor();
    render(<PaginaEquipo />);
    await screen.findAllByText("Otra Persona");
    await u.click(boton("Acciones para Otra Persona"));
    await screen.findByRole("menuitem", { name: "Quitar de la empresa" });
    expect(screen.queryByRole("menuitem", { name: OPCION })).toBeNull();
    cleanup();

    conFactor();
    toast.success.mockReset();
    mock.removeMemberTotp.mockReset();
    mock.removeMemberTotp.mockRejectedValue(new ApiError(403, "Tu rol no permite esta acción"));
    const e = await abrirDialogo(u);
    await u.click(within(e).getByRole("button", { name: OPCION }));
    expect((await screen.findByRole("alert")).textContent).toContain("Tu rol no permite esta acción");
    expect(toast.success).not.toHaveBeenCalled();
  });
});
