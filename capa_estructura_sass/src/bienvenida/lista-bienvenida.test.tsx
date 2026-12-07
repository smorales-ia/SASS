// @vitest-environment jsdom
/**
 * RF-37 · tarjeta «Primeros pasos» con el SDK, `next/navigation` y `sonner` simulados (C19 a C29).
 * Sin red. Datos inventados.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { replace, push, toast } = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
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
      onboarding: vi.fn(),
      hideOnboarding: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { ListaBienvenida } from "./lista-bienvenida";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const SIN_PERMISO = "Tu rol no permite esta acción";
const CLAVE = "capabase:bienvenida-vista:usr_1";

function controlada<T>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, no) => {
    resolver = ok;
    rechazar = no;
  });
  return { promesa, resolver, rechazar };
}

const estado = (hechos: Partial<Record<string, boolean>> = {}, oculta = false) => ({
  pasos: [
    { id: "empresa", hecho: hechos.empresa ?? false, omitible: false },
    { id: "equipo", hecho: hechos.equipo ?? false, omitible: true },
    { id: "primer_trabajo", hecho: hechos.primer_trabajo ?? false, omitible: false },
    { id: "listo", hecho: hechos.listo ?? false, omitible: false },
  ],
  oculta,
});

function preparar(
  opciones: { rol?: string; lastLoginAt?: string; sustantivo?: string; estado?: ReturnType<typeof estado> } = {},
) {
  mock.me.mockResolvedValue({
    user: {
      id: "usr_1",
      name: "Ana Prueba",
      email: "ana@ejemplo.cl",
      role: opciones.rol ?? "admin",
      ...(opciones.lastLoginAt ? { lastLoginAt: opciones.lastLoginAt } : {}),
    },
    org: { id: "org_1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({
    id: "generador",
    name: "Generador de Prueba",
    branding: {
      productName: "Generador de Prueba",
      jobNoun: { singular: opciones.sustantivo ?? "documento", plural: "documentos" },
    },
  });
  mock.onboarding.mockResolvedValue(opciones.estado ?? estado({ empresa: true }));
  mock.hideOnboarding.mockResolvedValue({});
}

const CON_LOGIN = "2026-12-01T10:00:00Z";
const montar = () => render(<ListaBienvenida hrefNuevoTrabajo="/nuevo-prueba" />);
const boton = (nombre: string | RegExp) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const filaDe = (titulo: string) => screen.getByText(titulo).closest("li") as HTMLElement;
const reposo = () => new Promise((r) => setTimeout(r, 30));

/** Algo que no está en pantalla: ausente del documento o dentro de un `hidden`. */
function oculto(texto: string) {
  const e = screen.queryByText(texto);
  return e === null || e.closest("[hidden]") !== null;
}

beforeAll(() => {
  // jsdom no trae lo que Radix mide o captura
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
  replace.mockReset();
  push.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  window.localStorage.clear();
  preparar({ lastLoginAt: CON_LOGIN });
});
afterEach(() => cleanup());

async function abrirDialogo(u: ReturnType<typeof userEvent.setup>) {
  await screen.findByText("Primeros pasos");
  await u.click(boton("Opciones de primeros pasos"));
  await u.click(await screen.findByRole("menuitem", { name: "Ocultar" }));
  return screen.findByRole("alertdialog");
}

describe("RF-37 · tarjeta Primeros pasos", () => {
  it("C19 · pasos y enlaces", async () => {
    montar();
    expect(await screen.findByRole("heading", { level: 2, name: "Primeros pasos" })).toBeTruthy();
    expect(screen.getByText("1 de 3")).toBeTruthy();

    const empresa = filaDe("Confirma tu empresa");
    expect(within(empresa).getByText("Hecho")).toBeTruthy();
    expect(within(empresa).queryByRole("link")).toBeNull();

    const equipo = filaDe("Invita a tu equipo");
    expect(within(equipo).getByText("Pendiente")).toBeTruthy();
    expect(within(equipo).getByRole("link", { name: "Invitar personas" }).getAttribute("href")).toBe(
      "/configuracion/equipo",
    );

    const prueba = filaDe("Haz una primera prueba");
    expect(within(prueba).getByText("Pendiente")).toBeTruthy();
    expect(within(prueba).getByRole("link", { name: "Crear documento" }).getAttribute("href")).toBe("/nuevo-prueba");
  });

  it("C20 · enlace del paso empresa", async () => {
    preparar({ lastLoginAt: CON_LOGIN, estado: estado() });
    montar();
    await screen.findByText("Primeros pasos");
    expect(screen.getByText("0 de 3")).toBeTruthy();
    const empresa = filaDe("Confirma tu empresa");
    expect(within(empresa).getByRole("link", { name: "Revisar datos" }).getAttribute("href")).toBe(
      "/configuracion/empresa",
    );
  });

  it("C21 · oculta u otro rol: no se muestra", async () => {
    const casos = [
      { estado: estado({ empresa: true }, true) },
      { rol: "lector", estado: estado({ empresa: true }) },
      { rol: "editor", estado: estado({ empresa: true }) },
    ];
    for (const caso of casos) {
      mock.me.mockReset();
      mock.onboarding.mockReset();
      preparar({ lastLoginAt: CON_LOGIN, ...caso });
      const vista = montar();
      await waitFor(() => expect(mock.me).toHaveBeenCalled());
      await reposo();
      expect(screen.queryByText("Primeros pasos")).toBeNull();
      expect(replace).not.toHaveBeenCalled();
      vista.unmount();
    }
  });

  it("C22 · carga, error y reintento", async () => {
    const primera = controlada<unknown>();
    const segunda = controlada<unknown>();
    mock.onboarding.mockReset();
    mock.onboarding.mockReturnValueOnce(primera.promesa).mockReturnValueOnce(segunda.promesa);
    const u = userEvent.setup();
    const { container } = montar();
    expect(container.querySelector('section[aria-busy="true"]')).not.toBeNull();
    expect(screen.getByText("Primeros pasos: cargando")).toBeTruthy();

    primera.rechazar(new ApiError(0, SIN_CONEXION));
    expect(await screen.findByText(SIN_CONEXION)).toBeTruthy();
    await u.click(boton("Reintentar"));
    expect(boton("Reintentando…").disabled).toBe(true);
    expect(mock.onboarding).toHaveBeenCalledTimes(2);

    segunda.resolver(estado({ empresa: true }));
    expect(await screen.findByText("1 de 3")).toBeTruthy();
  });

  it("C23 · plegar y desplegar", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByText("Invita a tu equipo");
    await u.click(boton("Plegar primeros pasos"));
    expect(oculto("Invita a tu equipo")).toBe(true);
    const desplegar = boton("Desplegar primeros pasos");
    expect(desplegar.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByText("Primeros pasos")).toBeTruthy();
    expect(screen.getByText("1 de 3")).toBeTruthy();

    await u.click(desplegar);
    expect(screen.getByText("Invita a tu equipo")).toBeTruthy();
    expect(boton("Plegar primeros pasos")).toBeTruthy();
  });

  it("C24 · ocultar con confirmación", async () => {
    const ocultando = controlada<unknown>();
    mock.hideOnboarding.mockReturnValue(ocultando.promesa);
    const u = userEvent.setup();
    montar();
    const dialogo = await abrirDialogo(u);
    expect(within(dialogo).getByText("Ocultar primeros pasos")).toBeTruthy();
    expect(
      within(dialogo).getByText(
        "Aún te quedan 2 pasos. La tarjeta dejará de aparecer en el inicio y tendrás que completarlos por tu cuenta.",
      ),
    ).toBeTruthy();
    expect(mock.hideOnboarding).not.toHaveBeenCalled();

    await u.click(within(dialogo).getByRole("button", { name: "Ocultar" }));
    expect(mock.hideOnboarding).toHaveBeenCalledTimes(1);
    expect((within(dialogo).getByRole("button", { name: "Ocultando…" }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(dialogo).getByRole("button", { name: "Cancelar" }) as HTMLButtonElement).disabled).toBe(true);

    ocultando.resolver({});
    await waitFor(() => expect(screen.queryByText("Primeros pasos")).toBeNull());
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith("Ocultaste los primeros pasos");
  });

  it("C25 · error al ocultar", async () => {
    mock.hideOnboarding.mockRejectedValue(new ApiError(403, SIN_PERMISO));
    const u = userEvent.setup();
    montar();
    const dialogo = await abrirDialogo(u);
    await u.click(within(dialogo).getByRole("button", { name: "Ocultar" }));
    expect(await within(dialogo).findByText(SIN_PERMISO)).toBeTruthy();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    const volver = within(dialogo).getByRole("button", { name: "Ocultar" }) as HTMLButtonElement;
    expect(volver.disabled).toBe(false);
    expect(screen.getByText("Primeros pasos")).toBeTruthy();
    expect(toast).not.toHaveBeenCalled();
  });

  it("C26 · todo listo", async () => {
    preparar({ lastLoginAt: CON_LOGIN, estado: estado({ empresa: true, equipo: true, primer_trabajo: true }) });
    const u = userEvent.setup();
    montar();
    await screen.findByText("Completaste los primeros pasos en Generador de Prueba. Ya puedes ocultar esta tarjeta.");
    expect(screen.getAllByText("Todo listo")).toHaveLength(2);
    expect(mock.hideOnboarding).not.toHaveBeenCalled();
    await u.click(boton("Ocultar"));
    expect(mock.hideOnboarding).toHaveBeenCalledTimes(1);
  });

  it("C27 · primera vez abre el asistente", async () => {
    preparar({ estado: estado({ empresa: true }) });
    montar();
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/bienvenida");
    expect(window.localStorage.getItem(CLAVE)).toBe("1");
  });

  it("C28 · sin primera vez no redirige", async () => {
    const casos: Array<{ nombre: string; antes?: () => void; opciones: Parameters<typeof preparar>[0] }> = [
      { nombre: "a", antes: () => window.localStorage.setItem(CLAVE, "1"), opciones: { estado: estado({ empresa: true }) } },
      { nombre: "b", opciones: { lastLoginAt: CON_LOGIN, estado: estado({ empresa: true }) } },
      { nombre: "c", opciones: { estado: estado({ empresa: true, listo: true }) } },
      { nombre: "d", opciones: { estado: estado({ empresa: true }, true) } },
    ];
    for (const caso of casos) {
      window.localStorage.clear();
      replace.mockReset();
      for (const f of Object.values(mock)) f.mockReset();
      preparar(caso.opciones);
      caso.antes?.();
      const vista = montar();
      await waitFor(() => expect(mock.onboarding).toHaveBeenCalled());
      await reposo();
      expect(replace, `caso ${caso.nombre}`).not.toHaveBeenCalled();
      vista.unmount();
    }
  });

  it("C29 · enlace con un sustantivo femenino", async () => {
    preparar({ lastLoginAt: CON_LOGIN, sustantivo: "operación" });
    montar();
    await screen.findByText("Primeros pasos");
    const prueba = filaDe("Haz una primera prueba");
    expect(within(prueba).getByRole("link", { name: "Crear operación" }).getAttribute("href")).toBe("/nuevo-prueba");
    expect(screen.queryByText(/Crear un operación/)).toBeNull();
  });
});
