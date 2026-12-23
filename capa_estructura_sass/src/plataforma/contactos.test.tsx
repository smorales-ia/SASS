// @vitest-environment jsdom
/**
 * #64 · RF-54 · sección «Contactos» de la consola (C19), con `next/navigation`, `sonner` y el SDK simulados. Sin red.
 * Datos inventados.
 */
import type { ComponentType } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/contactos",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast, Toaster: () => null }));
vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { pack: vi.fn(), plataforma: { me: vi.fn(), contacts: vi.fn(), markContactAnswered: vi.fn() } } };
});

import { ApiError, api } from "@capabase/core/client";
import { ContenedorPlataforma } from "./contenedor";
import { hrefPlataforma, resolverPantalla } from "./secciones";

const sdk = api as unknown as { pack: ReturnType<typeof vi.fn>; plataforma: Record<string, ReturnType<typeof vi.fn>> };
const p = sdk.plataforma;
const CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const PENDIENTE = {
  id: "c1",
  nombre: "Persona Pendiente",
  correo: "pendiente@prueba.cl",
  empresa: "Estudio Uno",
  telefono: "+56 9 0000 0001",
  mensaje: "Quiero una demostración.",
  creado: "2026-12-01T15:00:00.000Z",
};
const RESPONDIDO = {
  id: "c2",
  nombre: "Persona Atendida",
  correo: "atendida@prueba.cl",
  empresa: "Estudio Dos",
  telefono: "+56 9 0000 0002",
  mensaje: "Consulta por los planes.",
  creado: "2026-12-02T15:00:00.000Z",
  respondido: "2026-12-03T15:00:00.000Z",
  respondidoPor: "op_1",
};

const Contenedor = ContenedorPlataforma as unknown as ComponentType<Record<string, unknown>>;
const dibujar = () => render(<Contenedor pantalla={{ tipo: "contactos" }} hrefInicio="/inicio-prueba" />);
const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const botones = () => screen.queryAllByRole("button", { name: /Marcar respondido/ });

beforeAll(() => {
  (globalThis as unknown as Record<string, unknown>).ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  toast.success.mockReset();
  sdk.pack.mockReset().mockResolvedValue({ branding: { productName: "Producto Prueba" } });
  for (const f of Object.values(p)) f.mockReset();
  p.me.mockResolvedValue({ nombre: "Olga Prueba", email: "olga@prueba.test" });
});
afterEach(cleanup);

describe("RF-54 · contactos en la consola", () => {
  it("C19 · sección Contactos de la consola", async () => {
    const u = userEvent.setup();
    expect(resolverPantalla(["contactos"])).toEqual({ tipo: "contactos" });
    expect(hrefPlataforma({ tipo: "contactos" } as never)).toBe("/plataforma/contactos");

    p.contacts.mockResolvedValue([PENDIENTE, RESPONDIDO]);
    dibujar();
    await waitFor(() => expect(texto()).toContain("Persona Pendiente"));
    const menu = screen.getByRole("link", { name: "Contactos" });
    expect(menu.getAttribute("href")).toBe("/plataforma/contactos");
    expect(menu.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Operadores" }).compareDocumentPosition(menu) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Contactos" })).toBeTruthy();
    expect(texto()).toContain("Mensajes recibidos desde la página de contacto.");
    for (const c of [PENDIENTE, RESPONDIDO]) for (const dato of [c.nombre, c.correo, c.empresa, c.telefono, c.mensaje]) expect(texto()).toContain(dato);
    expect(texto()).toMatch(/1 (de )?dic/i);
    expect(texto()).toMatch(/2 (de )?dic/i);
    expect(screen.getByText("Pendiente")).toBeTruthy();
    expect(screen.getByText("Respondido")).toBeTruthy();
    expect(botones()).toHaveLength(1);
    expect(botones()[0].closest("tr, li, article")?.textContent).toContain("Persona Pendiente");

    let resolver!: (v: unknown) => void;
    p.markContactAnswered.mockReturnValue(new Promise((ok) => (resolver = ok)));
    await u.click(botones()[0]);
    const enVuelo = screen.getByRole("button", { name: /Marcando…/ }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    expect(p.markContactAnswered).toHaveBeenCalledTimes(1);
    expect(p.markContactAnswered).toHaveBeenCalledWith("c1");
    expect(p.contacts).toHaveBeenCalledTimes(1);
    resolver({ ok: true });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Mensaje marcado como respondido."));
    await waitFor(() => expect(p.contacts).toHaveBeenCalledTimes(2));
    cleanup();

    p.contacts.mockReset().mockResolvedValue([PENDIENTE]);
    p.markContactAnswered.mockReset().mockRejectedValue(new ApiError(0, CONEXION));
    dibujar();
    await waitFor(() => expect(botones()).toHaveLength(1));
    await u.click(botones()[0]);
    expect(await screen.findByText(CONEXION)).toBeTruthy();
    expect((botones()[0] as HTMLButtonElement).disabled).toBe(false);
    cleanup();

    p.contacts.mockReset().mockResolvedValue([]);
    dibujar();
    await waitFor(() => expect(texto()).toContain("Todavía no hay mensajes de contacto"));
    expect(texto()).toContain("Los mensajes que lleguen desde la página de contacto aparecerán aquí.");
    expect(botones()).toHaveLength(0);
  });
});
