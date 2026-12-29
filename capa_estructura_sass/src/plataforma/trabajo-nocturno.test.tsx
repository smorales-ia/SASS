// @vitest-environment jsdom
/**
 * Tarea 67 · bloque 4 · RF-80 · el operador habilita el trabajo nocturno desde el detalle de una empresa (C23). Se simula
 * `fetch`: sin red. Datos inventados.
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { api } from "@capabase/core/client";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/empresas",
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

import { DetalleEmpresa } from "./detalle-empresa";

const HABILITAR = "Habilitar trabajo nocturno";
const DESHABILITAR = "Deshabilitar trabajo nocturno";
const nada = async () => {};
// la pantalla no llama al SDK: lo hace quien le pasa la prop (skill stack-app, componentes por props)
const onTrabajoNocturno = vi.fn(async ({ habilitado, motivo }: { habilitado: boolean; motivo: string }) => {
  await api.plataforma.nightWork("org_1", habilitado, motivo);
});
const props: any = {
  datos: {
    empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" },
    suscripcion: { id: "sus_1", orgId: "org_1", planId: "profesional", estado: "activa", pruebaHasta: "2026-12-20T12:00:00.000Z", periodoInicio: "2027-03-01T12:00:00.000Z", periodoFin: "2027-04-01T12:00:00.000Z" },
    plan: null,
    perfilFacturacion: null,
    uso: { trabajosMes: 1, miembros: 1 },
    limites: null,
    miembros: [],
    cobros: [],
    avisos: [],
    bitacora: [],
    trabajoNocturno: false,
  },
  planes: [],
  hrefVolver: "/plataforma/empresas",
  onSuspender: nada,
  onReactivar: nada,
  onCambiarPlan: nada,
  onExtenderPrueba: nada,
  onRegistrarPago: nada,
  onSincronizar: nada,
  onEntrarSoporte: nada,
  onTrabajoNocturno,
};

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
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Usuario = ReturnType<typeof userEvent.setup>;
/** La acción puede estar como botón de la pantalla o dentro del menú «Acciones» */
async function accion(u: Usuario, nombre: string): Promise<HTMLElement> {
  const directa = screen.queryByRole("button", { name: nombre });
  if (directa) return directa;
  await u.click(screen.getByRole("button", { name: "Acciones" }));
  return screen.findByRole("menuitem", { name: nombre });
}

describe("RF-80 · consola", () => {
  it("C23 · el operador habilita desde la consola", async () => {
    let resolver!: (r: Response) => void;
    const escrituras: Array<{ metodo: string; ruta: string; cuerpo: unknown }> = [];
    const json = (c: unknown) => new Response(JSON.stringify(c), { status: 200, headers: { "Content-Type": "application/json" } });
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      if (!init.method || init.method === "GET") return json({ ...props.datos, trabajoNocturno: escrituras.length > 0 });
      escrituras.push({ metodo: init.method, ruta: String(url), cuerpo: JSON.parse(String(init.body)) });
      return new Promise<Response>((ok) => (resolver = ok));
    });
    const u = userEvent.setup({ pointerEventsCheck: 0 });
    render(<DetalleEmpresa {...props} />);

    await u.click(await accion(u, HABILITAR));
    const dialogo = await screen.findByRole("dialog");
    const confirmar = () => dialogo.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(confirmar().disabled).toBe(true);
    await u.type(within(dialogo).getByRole("textbox"), "Prueba");
    expect(confirmar().disabled).toBe(false);
    await u.click(confirmar());

    await waitFor(() => expect(confirmar().textContent).toContain("Guardando…"));
    expect(confirmar().disabled).toBe(true);
    expect(escrituras).toEqual([{ metodo: "POST", ruta: "/api/plataforma/orgs/org_1/night-work", cuerpo: { habilitado: true, motivo: "Prueba" } }]);

    resolver(json({ ok: true }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await accion(u, DESHABILITAR)).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: HABILITAR })).toBeNull();
    expect(escrituras).toHaveLength(1);
    expect(onTrabajoNocturno.mock.calls).toEqual([[{ habilitado: true, motivo: "Prueba" }]]);
  });
});
