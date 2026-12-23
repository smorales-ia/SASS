// @vitest-environment jsdom
/**
 * #64 · RF-54 · página de contacto (C14 a C16), con el SDK y `next/navigation` simulados. Sin red. Datos inventados.
 * Los módulos que la spec crea se cargan dentro de cada prueba.
 */
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/contacto",
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { pack: vi.fn(), contact: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const OK = "Recibimos tu mensaje. Te respondemos por correo.";
const M = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
const CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const B = {
  nombre: "Persona Prueba",
  correo: "persona@prueba.cl",
  empresa: "Estudio Prueba",
  telefono: "+56 9 0000 0000",
  mensaje: "Quiero una demostración.",
};
const CAMPOS: Array<[keyof typeof B, string]> = [
  ["nombre", "Nombre"],
  ["correo", "Correo"],
  ["empresa", "Empresa"],
  ["telefono", "Teléfono (opcional)"],
  ["mensaje", "Mensaje"],
];

type Componente = ComponentType<Record<string, unknown>>;
async function cargar(ruta: string, nombre: string): Promise<Componente> {
  const modulo = (await import(/* @vite-ignore */ ruta)) as Record<string, Componente>;
  return modulo[nombre];
}

async function montar() {
  const Contacto = await cargar("../rutas/contacto", "default");
  return render(<Contacto />);
}

const campo = (etiqueta: string) => screen.getByLabelText(etiqueta) as HTMLInputElement;
async function llenar(u: ReturnType<typeof userEvent.setup>) {
  for (const [clave, etiqueta] of CAMPOS) await u.type(screen.getByLabelText(etiqueta), B[clave]);
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  mock.pack.mockResolvedValue({ branding: { productName: "Producto Prueba" } });
});
afterEach(cleanup);

describe("RF-54 · formulario de contacto", () => {
  it("C14 · campos y errores del formulario", async () => {
    const u = userEvent.setup();
    const onEnviar = vi.fn(async () => {});
    const Pagina = await cargar("./pagina-contacto", "PaginaContacto");
    render(<Pagina productName="Producto Prueba" onEnviar={onEnviar} />);
    expect(screen.getByRole("heading", { level: 1, name: "Contacto" })).toBeTruthy();
    for (const [, etiqueta] of CAMPOS) expect(screen.getByLabelText(etiqueta)).toBeTruthy();
    expect(campo("Mensaje").tagName).toBe("TEXTAREA");
    expect(campo("Mensaje").maxLength).toBe(4000);

    await u.click(screen.getByRole("button", { name: "Enviar" }));
    for (const t of ["Escribe tu nombre.", "Escribe tu correo.", "Escribe el nombre de tu empresa.", "Escribe tu mensaje."]) expect(screen.getByText(t)).toBeTruthy();
    expect(onEnviar).not.toHaveBeenCalled();
    // el foco pasa al primer error en el cuadro siguiente: sin esperarlo, puede quitarle letras al correo que se escribe
    await waitFor(() => expect(document.activeElement).toBe(campo("Nombre")));

    await u.type(campo("Correo"), "persona@");
    await u.click(screen.getByRole("button", { name: "Enviar" }));
    expect(screen.getByText("Escribe un correo válido, por ejemplo nombre@empresa.cl.")).toBeTruthy();
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it("C15 · enviar con feedback", async () => {
    const u = userEvent.setup();
    let resolver!: (v: unknown) => void;
    mock.contact.mockReturnValue(new Promise((ok) => (resolver = ok)));
    await montar();
    await llenar(u);
    await u.click(screen.getByRole("button", { name: "Enviar" }));
    const enVuelo = screen.getByRole("button", { name: "Enviando…" }) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    await u.click(enVuelo);
    expect(mock.contact).toHaveBeenCalledTimes(1);
    await act(async () => resolver({ mensaje: OK }));
    expect(await screen.findByText(OK)).toBeTruthy();
    expect(screen.queryByLabelText("Mensaje")).toBeNull();
    cleanup();

    for (const e of [new ApiError(429, M), new ApiError(0, CONEXION)]) {
      mock.contact.mockReset().mockRejectedValue(e);
      await montar();
      await llenar(u);
      await u.click(screen.getByRole("button", { name: "Enviar" }));
      expect(await screen.findByText(e.message)).toBeTruthy();
      expect((screen.getByRole("button", { name: "Enviar" }) as HTMLButtonElement).disabled).toBe(false);
      for (const [clave, etiqueta] of CAMPOS) expect(campo(etiqueta).value, etiqueta).toBe(B[clave]);
      cleanup();
    }
  });

  it("C16 · campo trampa oculto", async () => {
    const u = userEvent.setup();
    mock.contact.mockResolvedValue({ mensaje: OK });
    const { container } = await montar();
    const trampa = container.querySelector('input[name="sitio"]') as HTMLInputElement;
    expect(trampa).toBeTruthy();
    expect(trampa.closest(".hidden")).toBeTruthy();
    expect(trampa.getAttribute("tabindex")).toBe("-1");
    expect(trampa.getAttribute("autocomplete")).toBe("off");
    await llenar(u);
    await u.click(screen.getByRole("button", { name: "Enviar" }));
    expect(mock.contact).toHaveBeenCalledTimes(1);
    expect(mock.contact).toHaveBeenCalledWith({ ...B, sitio: "" });
  });
});
