// @vitest-environment jsdom
/**
 * RF-40 · Campana de avisos del marco (C5 a C11), con el SDK y `next/navigation` simulados.
 * Sin red ni base real. Datos inventados. Se monta el `CampanaAvisos` de `src/marco/campana-avisos.tsx`, sin props.
 * El servidor simulado conserva el estado de lectura: lo que el componente recargue o actualice por su cuenta se ve igual.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { push, replace } = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: {
      notifications: vi.fn(),
      readNotification: vi.fn(),
      readAllNotifications: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { CampanaAvisos } from "./campana-avisos";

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

interface AvisoT {
  id: string;
  evento: string;
  estado: "enviado" | "leido";
  asunto: string;
  cuerpo: string;
  creado: string;
}

const aviso = (n: number, estado: "enviado" | "leido"): AvisoT => ({
  id: `aviso_${n}`,
  evento: "trabajo_listo",
  estado,
  asunto: `Aviso ${n}`,
  cuerpo: `Cuerpo ${n}`,
  creado: `2026-12-0${n}T12:00:00.000Z`,
});

const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const SIN_PERMISO = "Tu rol no permite esta acción";

/** Un servidor simulado: `GET notifications` entrega el estado vigente y las marcas lo cambian. */
function servidor(items: AvisoT[]) {
  const estado = { items };
  const unread = () => estado.items.filter((a) => a.estado !== "leido").length;
  mock.notifications.mockImplementation(async () => ({ items: estado.items.map((a) => ({ ...a })), unread: unread() }));
  mock.readNotification.mockImplementation(async (id: string) => {
    estado.items = estado.items.map((a) => (a.id === id ? { ...a, estado: "leido" } : a));
    return { ok: true };
  });
  mock.readAllNotifications.mockImplementation(async () => {
    estado.items = estado.items.map((a) => ({ ...a, estado: "leido" }));
    return { ok: true };
  });
  return estado;
}

const doce = Array.from({ length: 12 }, (_, i) => ({ ...aviso(1, "enviado"), id: `aviso_${i}`, asunto: `Aviso ${i}` }));

const campana = () => screen.getByRole("button", { name: /^Avisos, \d+ sin leer$/ });

async function abrir() {
  const usuario = userEvent.setup();
  await usuario.click(campana());
  return usuario;
}

async function montar() {
  render(<CampanaAvisos />);
  await waitFor(() => expect(mock.notifications).toHaveBeenCalledTimes(1));
}

/** Los siete avisos de C6: del 1 al 5 leídos, el 6 y el 7 sin leer. */
const SIETE = [1, 2, 3, 4, 5, 6, 7].map((n) => aviso(n, n >= 6 ? "enviado" : "leido"));

const titulos = () => screen.getAllByText(/^Aviso \d+$/).map((el) => el.childNodes[0]?.textContent?.trim());

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  push.mockReset();
  replace.mockReset();
});
afterEach(() => cleanup());

describe("RF-40 · campana de avisos", () => {
  it("C5 · contador de la campana", async () => {
    for (const [total, nombre, insignia] of [
      [12, "Avisos, 12 sin leer", "9+"],
      [3, "Avisos, 3 sin leer", "3"],
      [0, "Avisos, 0 sin leer", null],
    ] as const) {
      mock.notifications.mockReset();
      mock.notifications.mockResolvedValue({ items: doce.slice(0, total), unread: total });
      render(<CampanaAvisos />);
      const boton = await screen.findByRole("button", { name: nombre });
      if (insignia) expect(within(boton).getByText(insignia)).toBeTruthy();
      else expect(boton.textContent ?? "").not.toMatch(/\d/);
      if (insignia === "9+") expect(within(boton).queryByText("12")).toBeNull();
      cleanup();
    }
  });

  it("C6 · lista breve de los 5 más recientes", async () => {
    servidor(SIETE);
    await montar();
    await abrir();

    expect(await screen.findByText("Aviso 7")).toBeTruthy();
    expect(screen.getByText("Avisos")).toBeTruthy();
    expect(titulos()).toEqual(["Aviso 7", "Aviso 6", "Aviso 5", "Aviso 4", "Aviso 3"]);
    for (const n of [7, 6, 5, 4, 3]) expect(screen.getByText(`Cuerpo ${n}`)).toBeTruthy();
    expect(screen.queryByText("Aviso 2")).toBeNull();
    expect(screen.getAllByText("(sin leer)")).toHaveLength(2);
    expect(screen.getByText("Aviso 7").textContent).toContain("(sin leer)");
    expect(screen.getByText("Aviso 6").textContent).toContain("(sin leer)");
    expect(screen.getByText("Aviso 5").textContent).not.toContain("(sin leer)");
    expect(screen.getByRole("link", { name: "Ver todos" }).getAttribute("href")).toBe("/avisos");
    expect(mock.notifications).toHaveBeenCalledTimes(2);
  });

  it("C7 · campana sin avisos", async () => {
    servidor([]);
    await montar();
    await abrir();

    expect(await screen.findByText("No tienes avisos")).toBeTruthy();
    expect(screen.getByText("Aquí verás cuando termine un trabajo o cambie algo en tu empresa.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Marcar todo como leído" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("C8 · marcar todo desde la campana", async () => {
    servidor([aviso(1, "enviado"), aviso(2, "enviado")]);
    const pendiente = controlada<{ ok: true }>();
    await montar();
    const usuario = await abrir();
    await screen.findByText("Aviso 2");
    const original = mock.readAllNotifications.getMockImplementation() as () => Promise<{ ok: true }>;
    mock.readAllNotifications.mockImplementationOnce(async () => {
      await pendiente.promesa;
      return original();
    });

    await usuario.click(screen.getByRole("button", { name: "Marcar todo como leído" }));

    const enVuelo = await screen.findByRole("button", { name: "Marcando…" });
    expect((enVuelo as HTMLButtonElement).disabled).toBe(true);
    expect(mock.readAllNotifications).toHaveBeenCalledTimes(1);

    pendiente.resolver({ ok: true });
    const boton = await screen.findByRole("button", { name: "Marcar todo como leído" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Avisos, 0 sin leer" })).toBeTruthy());
    expect(screen.getByRole("button", { name: "Avisos, 0 sin leer" }).textContent ?? "").not.toMatch(/\d/);
    expect(screen.queryAllByText("(sin leer)")).toHaveLength(0);
    expect((boton as HTMLButtonElement).disabled).toBe(true);
    expect(mock.readAllNotifications).toHaveBeenCalledTimes(1);
  });

  it("C9 · error al marcar todo", async () => {
    servidor([aviso(1, "enviado"), aviso(2, "enviado")]);
    mock.readAllNotifications.mockRejectedValue(new ApiError(403, SIN_PERMISO));
    await montar();
    const usuario = await abrir();
    await screen.findByText("Aviso 2");

    await usuario.click(screen.getByRole("button", { name: "Marcar todo como leído" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toBe(SIN_PERMISO);
    expect(screen.getByRole("button", { name: "Avisos, 2 sin leer" }).textContent).toContain("2");
    const boton = screen.getByRole("button", { name: "Marcar todo como leído" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
  });

  it("C10 · marcar leído un aviso", async () => {
    servidor(SIETE);
    const antes = window.location.href;
    await montar();
    let usuario = await abrir();
    await screen.findByText("Aviso 7");

    await usuario.click(screen.getByText("Aviso 7"));

    await waitFor(() => expect(screen.getByRole("button", { name: "Avisos, 1 sin leer" })).toBeTruthy());
    expect(mock.readNotification).toHaveBeenCalledTimes(1);
    expect(mock.readNotification).toHaveBeenCalledWith("aviso_7");
    expect(push).toHaveBeenCalledTimes(0);
    expect(replace).toHaveBeenCalledTimes(0);
    expect(window.location.href).toBe(antes);
    expect(screen.getByText("Aviso 7").textContent).not.toContain("(sin leer)");
    expect(screen.getByText("Aviso 6").textContent).toContain("(sin leer)");

    // Con un rechazo el aviso sigue sin leer y el error aparece bajo él.
    cleanup();
    for (const f of Object.values(mock)) f.mockReset();
    servidor(SIETE);
    mock.readNotification.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    await montar();
    usuario = await abrir();
    await screen.findByText("Aviso 7");
    await usuario.click(screen.getByText("Aviso 7"));

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toBe(SIN_CONEXION);
    const fila = screen.getByText("Aviso 7").closest("li") as HTMLElement;
    expect(within(fila).getByRole("alert").textContent).toBe(SIN_CONEXION);
    expect(screen.getByRole("button", { name: "Avisos, 2 sin leer" })).toBeTruthy();
    expect(push).toHaveBeenCalledTimes(0);
  });

  it("C11 · error al cargar y reintentar", async () => {
    mock.notifications.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    await montar();
    const usuario = await abrir();

    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toBe(SIN_CONEXION);
    const reintentar = screen.getByRole("button", { name: "Reintentar" });
    expect(reintentar).toBeTruthy();

    const siguiente = controlada<{ items: AvisoT[]; unread: number }>();
    mock.notifications.mockImplementationOnce(() => siguiente.promesa);
    await usuario.click(reintentar);

    const enVuelo = await screen.findByRole("button", { name: "Reintentando…" });
    expect((enVuelo as HTMLButtonElement).disabled).toBe(true);

    siguiente.resolver({ items: [aviso(1, "enviado")], unread: 1 });
    expect(await screen.findByText("Aviso 1")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
  });
});
