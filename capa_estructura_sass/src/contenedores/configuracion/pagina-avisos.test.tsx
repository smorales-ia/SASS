// @vitest-environment jsdom
/**
 * RF-38 · Avisos con el SDK, `next/navigation` y `sonner` simulados (C26 y C27).
 * Sin red. Datos inventados.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/avisos",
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
      notificationPreferences: vi.fn(),
      saveNotificationPreferences: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaAvisos } from "./pagina-avisos";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const ROTULO_1 = "Un documento espera tu revisión";
const ROTULO_2 = "Tu contraseña cambió";
const ROTULO_3 = "Usaste el 80 % de tu plan este mes";

function controlada<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((ok) => {
    resolver = ok;
  });
  return { promesa, resolver };
}

function preparar() {
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "lector", correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.notificationPreferences.mockResolvedValue({
    items: [
      { evento: "trabajo_listo", correo: true, bloqueado: false },
      { evento: "contrasena_cambiada", correo: true, bloqueado: true },
      { evento: "cuota_80", correo: true, bloqueado: false },
    ],
  });
  mock.saveNotificationPreferences.mockResolvedValue({ items: [] });
}

async function avisoSalio(texto: string) {
  await waitFor(() => {
    const comoToast = toast.success.mock.calls.some((c) => c[0] === texto);
    expect(comoToast || (document.body.textContent ?? "").includes(texto), `aviso «${texto}»`).toBe(true);
  });
}

const interruptores = () => screen.getAllByRole("switch") as HTMLButtonElement[];
const filaDe = (rotulo: string) => screen.getByText(rotulo).closest("li") as HTMLElement;

async function montar() {
  render(<PaginaAvisos />);
  await screen.findByText(ROTULO_1);
}

beforeAll(() => {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
});

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  preparar();
});
afterEach(() => cleanup());

describe("RF-38 · Avisos", () => {
  it("C26 · cambiar una preferencia", async () => {
    const guardar = controlada<unknown>();
    mock.saveNotificationPreferences.mockReturnValue(guardar.promesa);
    const u = userEvent.setup();
    await montar();
    expect(screen.getByText(ROTULO_2)).toBeTruthy();
    expect(screen.getByText(ROTULO_3)).toBeTruthy();

    // sin texto de descripción bajo el rótulo
    const textoFila = (rotulo: string) =>
      (filaDe(rotulo).textContent ?? "").replace(/Correo|Guardando…|Siempre se envía: es de seguridad o de cobro/g, "").trim();
    expect(textoFila(ROTULO_1)).toBe(ROTULO_1);
    expect(textoFila(ROTULO_3)).toBe(ROTULO_3);

    const bloqueada = within(filaDe(ROTULO_2)).getByRole("switch") as HTMLButtonElement;
    expect(bloqueada.getAttribute("aria-checked")).toBe("true");
    expect(bloqueada.disabled).toBe(true);
    expect(filaDe(ROTULO_2).textContent).toContain("Siempre se envía: es de seguridad o de cobro");
    expect(filaDe(ROTULO_1).textContent).not.toContain("Siempre se envía");

    await u.click(interruptores()[0]);
    expect(mock.saveNotificationPreferences).toHaveBeenCalledTimes(1);
    expect(mock.saveNotificationPreferences).toHaveBeenCalledWith({ trabajo_listo: false });
    expect(interruptores()[0].disabled).toBe(true);

    guardar.resolver({ items: [] });
    await avisoSalio("Preferencia guardada");
    await waitFor(() => expect(interruptores()[0].disabled).toBe(false));
    expect(interruptores()[0].getAttribute("aria-checked")).toBe("false");
  });

  it("C27 · error al guardar", async () => {
    mock.saveNotificationPreferences.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    const u = userEvent.setup();
    await montar();
    await u.click(interruptores()[0]);
    const alerta = await within(filaDe(ROTULO_1)).findByRole("alert");
    expect(alerta.textContent).toContain(SIN_CONEXION);
    expect(mock.saveNotificationPreferences).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(interruptores()[0].getAttribute("aria-checked")).toBe("true"));
  });
});

describe("RF-78 · aviso de la carpeta vigilada", () => {
  it("C21 · rótulo del aviso de la carpeta vigilada", async () => {
    mock.notificationPreferences.mockResolvedValue({
      items: [
        { evento: "trabajo_listo", correo: true, bloqueado: false },
        { evento: "carpeta_vigilada", correo: true, bloqueado: false },
      ],
    });
    await montar();
    expect(screen.getByText("Llegaron archivos a la carpeta de entrada")).toBeTruthy();
    expect(screen.queryByText("Carpeta vigilada")).toBeNull();
  });
});

describe("RF-80 · aviso de la noche", () => {
  it("C26 · rótulo del resultado de la noche", async () => {
    mock.notificationPreferences.mockResolvedValue({
      items: [
        { evento: "trabajo_listo", correo: true, bloqueado: false },
        { evento: "resumen_noche", correo: true, bloqueado: false },
      ],
    });
    await montar();
    expect(screen.getByText("Resultado de la noche")).toBeTruthy();
    expect(screen.queryByText("Resumen noche")).toBeNull();
  });
});
