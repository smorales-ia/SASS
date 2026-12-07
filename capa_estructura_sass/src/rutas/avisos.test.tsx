// @vitest-environment jsdom
/**
 * RF-40 · Página `/avisos` (C12 a C16), con el SDK y `next/navigation` simulados. Sin red ni base real.
 * Datos inventados. Se monta el `default` de `src/rutas/avisos.tsx`, sin props, con el reloj en 2026-12-06.
 * El servidor simulado conserva el estado de lectura: lo que la página recargue o actualice por su cuenta se ve igual.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { push, replace } = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => "/avisos",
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
import Avisos from "./avisos";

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

const aviso = (letra: string, estado: "enviado" | "leido", creado: string): AvisoT => ({
  id: `aviso_${letra}`,
  evento: "trabajo_listo",
  estado,
  asunto: `Aviso ${letra}`,
  cuerpo: `Cuerpo ${letra}`,
  creado,
});

const A = () => aviso("A", "enviado", "2026-12-06T13:00:00.000Z");
const B = () => aviso("B", "enviado", "2026-12-06T12:00:00.000Z");
const C = () => aviso("C", "leido", "2026-12-05T15:00:00.000Z");

const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const SIN_PERMISO = "Tu rol no permite esta acción";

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

async function montar(items: AvisoT[] = [A(), B(), C()]) {
  servidor(items);
  render(<Avisos />);
  await screen.findByText("Aviso A");
  return userEvent.setup();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse("2026-12-06T15:00:00.000Z"));
  for (const f of Object.values(mock)) f.mockReset();
  push.mockReset();
  replace.mockReset();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("RF-40 · página de avisos", () => {
  it("C12 · página de avisos con datos", async () => {
    const carga = controlada<{ items: AvisoT[]; unread: number }>();
    mock.notifications.mockImplementation(() => carga.promesa);
    const { container } = render(<Avisos />);

    expect(await screen.findByText("Cargando tus avisos…")).toBeTruthy();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();

    carga.resolver({ items: [A(), B(), C()], unread: 2 });
    expect(await screen.findByRole("heading", { level: 1, name: "Avisos" })).toBeTruthy();
    expect(await screen.findByText("Tienes 2 avisos sin leer.")).toBeTruthy();
    expect(screen.getByText("Todos")).toBeTruthy();
    expect(screen.getByText("Sin leer (2)")).toBeTruthy();

    const hoy = screen.getByRole("heading", { name: "Hoy" }).closest("section") as HTMLElement;
    expect(within(hoy).getByText("Aviso A")).toBeTruthy();
    expect(within(hoy).getByText("Aviso B")).toBeTruthy();
    expect(within(hoy).queryByText("Aviso C")).toBeNull();
    const ayer = screen.getByRole("heading", { name: "Ayer" }).closest("section") as HTMLElement;
    expect(within(ayer).getByText("Aviso C")).toBeTruthy();
  });

  it("C13 · filtro sin leer", async () => {
    const usuario = await montar();
    await usuario.click(screen.getByText("Sin leer (2)"));
    expect(screen.getByText("Aviso A")).toBeTruthy();
    expect(screen.getByText("Aviso B")).toBeTruthy();
    expect(screen.queryByText("Aviso C")).toBeNull();

    cleanup();
    for (const f of Object.values(mock)) f.mockReset();
    const leidos = [A(), B(), C()].map((a) => ({ ...a, estado: "leido" as const }));
    const otro = await montar(leidos);
    await otro.click(screen.getByText("Sin leer"));
    expect(screen.getByText("No tienes avisos sin leer")).toBeTruthy();
    expect(screen.getByText("Ya revisaste todo. Puedes ver los avisos anteriores en Todos.")).toBeTruthy();
    expect(screen.queryByText("Aviso A")).toBeNull();
    await otro.click(screen.getByRole("button", { name: "Ver todos" }));
    for (const l of ["A", "B", "C"]) expect(screen.getByText(`Aviso ${l}`)).toBeTruthy();
  });

  it("C14 · marcar leído en la página", async () => {
    const usuario = await montar();
    await usuario.click(screen.getByText("Aviso A"));

    expect(await screen.findByText("Tienes 1 aviso sin leer.")).toBeTruthy();
    expect(mock.readNotification).toHaveBeenCalledTimes(1);
    expect(mock.readNotification).toHaveBeenCalledWith("aviso_A");
    expect(push).toHaveBeenCalledTimes(0);
    expect(replace).toHaveBeenCalledTimes(0);

    await usuario.click(screen.getByText("Aviso B"));
    expect(await screen.findByText("Estás al día.")).toBeTruthy();
    expect(push).toHaveBeenCalledTimes(0);
    expect(replace).toHaveBeenCalledTimes(0);

    cleanup();
    for (const f of Object.values(mock)) f.mockReset();
    const otro = await montar();
    mock.readNotification.mockRejectedValue(new ApiError(403, SIN_PERMISO));
    await otro.click(screen.getByText("Aviso A"));
    const fila = screen.getByText("Aviso A").closest("li") as HTMLElement;
    await waitFor(() => expect(within(fila).getByRole("alert").textContent).toBe(SIN_PERMISO));
    expect(screen.getByText("Tienes 2 avisos sin leer.")).toBeTruthy();
  });

  it("C15 · marcar todo en la página", async () => {
    const usuario = await montar();
    const pendiente = controlada<{ ok: true }>();
    const original = mock.readAllNotifications.getMockImplementation() as () => Promise<{ ok: true }>;
    mock.readAllNotifications.mockImplementationOnce(async () => {
      await pendiente.promesa;
      return original();
    });

    await usuario.click(screen.getByRole("button", { name: "Marcar todo como leído" }));
    const enVuelo = await screen.findByRole("button", { name: "Marcando…" });
    expect((enVuelo as HTMLButtonElement).disabled).toBe(true);

    pendiente.resolver({ ok: true });
    expect(await screen.findByText("Estás al día.")).toBeTruthy();
    const boton = await screen.findByRole("button", { name: "Marcar todo como leído" });
    expect((boton as HTMLButtonElement).disabled).toBe(true);

    cleanup();
    for (const f of Object.values(mock)) f.mockReset();
    const otro = await montar();
    mock.readAllNotifications.mockRejectedValue(new ApiError(403, SIN_PERMISO));
    await otro.click(screen.getByRole("button", { name: "Marcar todo como leído" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toBe(SIN_PERMISO);
    expect((screen.getByRole("button", { name: "Marcar todo como leído" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("C16 · página vacía y error de carga", async () => {
    mock.notifications.mockResolvedValue({ items: [], unread: 0 });
    render(<Avisos />);
    expect(await screen.findByText("No tienes avisos")).toBeTruthy();
    expect(screen.getByText("Aquí verás cuando termine un trabajo, se una un miembro o cambie algo en tu cuenta.")).toBeTruthy();

    cleanup();
    mock.notifications.mockReset();
    mock.notifications.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    render(<Avisos />);
    expect(await screen.findByText("No pudimos cargar tus avisos")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain(SIN_CONEXION);
    const usuario = userEvent.setup();
    const antes = mock.notifications.mock.calls.length;
    await usuario.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(mock.notifications.mock.calls.length).toBe(antes + 1));
  });
});
