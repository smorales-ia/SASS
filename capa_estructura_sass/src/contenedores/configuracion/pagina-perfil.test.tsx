// @vitest-environment jsdom
/**
 * RF-38 · Perfil con el SDK, `next/navigation` y `sonner` simulados (C6 a C10).
 * Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/perfil",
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
      updateProfile: vi.fn(),
      resendVerification: vi.fn(),
      changePassword: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaPerfil } from "./pagina-perfil";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function controlada<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((ok) => {
    resolver = ok;
  });
  return { promesa, resolver };
}

function preparar(opciones: { verificado?: boolean | undefined; sinCampo?: boolean } = {}) {
  const user: Record<string, unknown> = {
    id: "u1",
    name: "Persona Prueba",
    email: "persona@ejemplo.cl",
    role: "lector",
  };
  if (!opciones.sinCampo) user.correoVerificado = opciones.verificado ?? true;
  mock.me.mockResolvedValue({ user, org: { id: "o1", name: "Empresa Prueba" } });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.updateProfile.mockResolvedValue({});
  mock.resendVerification.mockResolvedValue({ ok: true });
  mock.changePassword.mockResolvedValue({ ok: true });
}

/** El aviso puede salir como toast o como texto de la pantalla. */
async function avisoSalio(texto: string) {
  await waitFor(() => {
    const comoToast = toast.success.mock.calls.some((c) => c[0] === texto);
    expect(comoToast || (document.body.textContent ?? "").includes(texto), `aviso «${texto}»`).toBe(true);
  });
}

const boton = (nombre: string | RegExp) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const campo = (nombre: string) => screen.getByLabelText(nombre) as HTMLInputElement;

async function montar() {
  const vista = render(<PaginaPerfil />);
  await screen.findByDisplayValue("Persona Prueba");
  return vista;
}

async function escribirContrasenas(u: ReturnType<typeof userEvent.setup>, actual: string, nueva: string, repetir: string) {
  if (actual) await u.type(campo("Contraseña actual"), actual);
  if (nueva) await u.type(campo("Nueva contraseña"), nueva);
  if (repetir) await u.type(campo("Repetir nueva contraseña"), repetir);
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  preparar();
});
afterEach(() => cleanup());

describe("RF-38 · Perfil", () => {
  it("C6 · guardar nombre", async () => {
    const guardar = controlada<unknown>();
    mock.updateProfile.mockReturnValue(guardar.promesa);
    const u = userEvent.setup();
    await montar();
    expect(boton("Guardar").disabled).toBe(true);

    const nombre = campo("Nombre");
    await u.clear(nombre);
    await u.type(nombre, "Persona Nueva");
    await u.click(boton("Guardar"));
    expect(mock.updateProfile).toHaveBeenCalledTimes(1);
    expect(mock.updateProfile).toHaveBeenCalledWith({ name: "Persona Nueva" });
    expect(boton("Guardando…").disabled).toBe(true);

    guardar.resolver({});
    await avisoSalio("Nombre guardado");
    await waitFor(() => expect(boton("Guardar")).toBeTruthy());
  });

  it("C7 · confirmación de correo", async () => {
    preparar({ verificado: false });
    const envio = controlada<unknown>();
    mock.resendVerification.mockReturnValue(envio.promesa);
    const u = userEvent.setup();
    await montar();
    expect(screen.getByText("Sin confirmar")).toBeTruthy();
    await u.click(boton("Reenviar confirmación"));
    expect(mock.resendVerification).toHaveBeenCalledTimes(1);
    expect(boton("Reenviando…").disabled).toBe(true);
    envio.resolver({ ok: true });
    await avisoSalio("Te enviamos un nuevo enlace a persona@ejemplo.cl");
    cleanup();

    preparar({ verificado: true });
    await montar();
    expect(screen.getByText("Confirmado")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reenviar confirmación" })).toBeNull();
    cleanup();

    preparar({ sinCampo: true });
    await montar();
    expect(screen.getByText("Confirmado")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reenviar confirmación" })).toBeNull();
  });

  it("C8 · cambiar contraseña", async () => {
    const cambio = controlada<unknown>();
    mock.changePassword.mockReturnValue(cambio.promesa);
    const u = userEvent.setup();
    await montar();
    await escribirContrasenas(u, "clave-actual-1", "clave-nueva-1", "clave-nueva-1");
    await u.click(boton("Cambiar contraseña"));
    expect(mock.changePassword).toHaveBeenCalledTimes(1);
    expect(mock.changePassword).toHaveBeenCalledWith("clave-actual-1", "clave-nueva-1");
    expect(boton("Cambiando…").disabled).toBe(true);

    cambio.resolver({ ok: true });
    await avisoSalio("Contraseña cambiada. Cerramos tus demás sesiones.");
    await waitFor(() => expect(campo("Contraseña actual").value).toBe(""));
    expect(campo("Nueva contraseña").value).toBe("");
    expect(campo("Repetir nueva contraseña").value).toBe("");
  });

  it("C9 · validación de contraseña", async () => {
    const u = userEvent.setup();
    await montar();
    expect(screen.getByText("Al menos 8 caracteres.")).toBeTruthy();

    // (a) la actual vacía
    await escribirContrasenas(u, "", "clave-nueva-1", "clave-nueva-1");
    await u.click(boton("Cambiar contraseña"));
    expect(await screen.findByText("Escribe tu contraseña actual.")).toBeTruthy();
    expect(mock.changePassword).not.toHaveBeenCalled();
    cleanup();

    // (b) la nueva de 7 caracteres
    await montar();
    await escribirContrasenas(u, "clave-actual-1", "corta12", "corta12");
    await u.click(boton("Cambiar contraseña"));
    expect(await screen.findByText("Usa al menos 8 caracteres.")).toBeTruthy();
    expect(mock.changePassword).not.toHaveBeenCalled();
    cleanup();

    // (c) repetir distinta
    await montar();
    await escribirContrasenas(u, "clave-actual-1", "clave-nueva-1", "clave-nueva-2");
    await u.click(boton("Cambiar contraseña"));
    expect(await screen.findByText("No coincide con la nueva contraseña. Escríbela de nuevo.")).toBeTruthy();
    expect(mock.changePassword).toHaveBeenCalledTimes(0);
  });

  it("C10 · error del núcleo", async () => {
    mock.changePassword.mockRejectedValue(new ApiError(400, "La contraseña actual no coincide"));
    const u = userEvent.setup();
    await montar();
    await escribirContrasenas(u, "clave-actual-1", "clave-nueva-1", "clave-nueva-1");
    await u.click(boton("Cambiar contraseña"));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("La contraseña actual no coincide");
    expect(campo("Contraseña actual").value).toBe("clave-actual-1");
    expect(campo("Nueva contraseña").value).toBe("clave-nueva-1");
    expect(campo("Repetir nueva contraseña").value).toBe("clave-nueva-1");
    expect(boton("Cambiar contraseña").disabled).toBe(false);
    expect(mock.changePassword).toHaveBeenCalledTimes(1);
  });
});
