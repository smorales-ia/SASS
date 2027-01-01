// @vitest-environment jsdom
/**
 * #90 · «Tus datos» en Configuración → Privacidad: exportar y dar de baja (C10–C15).
 * SDK y `location` simulados, sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/privacidad",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { me: vi.fn(), pack: vi.fn(), deleteOrg: vi.fn(), exportOrgUrl: vi.fn() } };
});

import { api, ApiError, SIN_CONEXION } from "@capabase/core/client";
import { PaginaPrivacidad } from "./pagina-privacidad";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const assign = vi.fn();

const NOMBRE = "Empresa Prueba";
const ETIQUETA = "Escribe el nombre de tu cuenta para confirmar";
const TEXTO_502 = "No pudimos cancelar tu suscripción, así que no dimos de baja la cuenta. Vuelve a intentar en unos minutos.";
const SOPORTE = { operador: "Operador Prueba", hasta: "2027-01-05T15:00:00.000Z" };

function preparar(rol: string, o: { soporte?: typeof SOPORTE; nombre?: string } = {}) {
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: rol, correoVerificado: true },
    org: { id: "o1", name: o.nombre ?? NOMBRE },
    ...(o.soporte ? { soporte: o.soporte } : {}),
  });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.exportOrgUrl.mockReturnValue("/api/org/export");
}

async function montar() {
  render(
    <PaginaPrivacidad>
      <p>Contenido del nicho</p>
    </PaginaPrivacidad>,
  );
  await screen.findByText("Contenido del nicho");
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
}

const dialogo = () => screen.queryByRole("alertdialog") ?? screen.getByRole("dialog");
const hayDialogo = () => !!(screen.queryByRole("alertdialog") ?? screen.queryByRole("dialog"));

async function abrirDialogo() {
  const u = userEvent.setup();
  await u.click(await screen.findByRole("button", { name: "Dar de baja" }));
  await waitFor(() => expect(hayDialogo()).toBe(true));
  return u;
}

const campo = () => within(dialogo()).getByLabelText(ETIQUETA) as HTMLInputElement;
const botonBaja = () => within(dialogo()).getByRole("button", { name: "Dar de baja la cuenta" }) as HTMLButtonElement;

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("#90 · Tus datos", () => {
  it("C10 · solo el admin ve Tus datos, debajo del contenido del nicho", async () => {
    preparar("admin");
    await montar();
    const titulo = screen.getByText("Tus datos");
    expect(screen.getByText("Descargar todos los datos")).toBeTruthy();
    expect(screen.getByText("Un archivo .zip con las personas, las operaciones, los documentos y la bitácora de tu cuenta.")).toBeTruthy();
    expect(screen.getByText("Dar de baja la cuenta")).toBeTruthy();
    expect(screen.getByText("Borra las personas, las operaciones y los documentos de tu cuenta. No se puede deshacer.")).toBeTruthy();
    const contenido = screen.getByText("Contenido del nicho");
    expect(contenido.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    cleanup();

    const sinSeccion: Array<[string, () => void]> = [
      ["editor", () => preparar("editor")],
      ["lector", () => preparar("lector")],
      ["soporte", () => preparar("lector", { soporte: SOPORTE })],
    ];
    for (const [caso, armar] of sinSeccion) {
      armar();
      await montar();
      expect(screen.queryByText("Tus datos"), caso).toBeNull();
      expect(screen.queryByText("Descargar datos"), caso).toBeNull();
      expect(screen.queryByText("Dar de baja"), caso).toBeNull();
      expect(screen.getByText("Contenido del nicho"), caso).toBeTruthy();
      cleanup();
    }
  });

  it("C11 · Descargar datos apunta a la exportación", async () => {
    preparar("admin");
    await montar();
    const enlace = screen.getByRole("link", { name: "Descargar datos" });
    expect(enlace.getAttribute("href")).toBe("/api/org/export");
    expect(mock.deleteOrg).not.toHaveBeenCalled();
  });

  it("C12 · el diálogo explica la baja y pide el nombre exacto", async () => {
    preparar("admin");
    await montar();
    const u = await abrirDialogo();

    expect(screen.getByRole(dialogo().getAttribute("role")!, { name: "Dar de baja la cuenta" })).toBeTruthy();
    const texto = dialogo().textContent ?? "";
    expect(texto).toContain("Se cancela tu plan de inmediato y no se hacen más cobros. El período ya pagado no se devuelve.");
    expect(texto).toContain("Los archivos que quedaron en tu carpeta de OneDrive o Google Drive no se borran: los administras tú.");
    expect(texto).toContain("Los cobros y sus facturas se conservan por ley, y los respaldos se reemplazan en unas 8 semanas.");
    expect(texto).toContain("Descarga antes los datos que necesites.");
    expect(texto).toContain(NOMBRE);

    expect(botonBaja().disabled).toBe(true);
    for (const escrito of ["Empresa", "empresa prueba"]) {
      await u.clear(campo());
      await u.type(campo(), escrito);
      expect(botonBaja().disabled, escrito).toBe(true);
    }
    await u.clear(campo());
    await u.type(campo(), NOMBRE);
    expect(botonBaja().disabled).toBe(false);
    expect(mock.deleteOrg).not.toHaveBeenCalled();
  });

  it("C13 · la baja en vuelo no se repite ni se cierra y al terminar va a la portada", async () => {
    preparar("admin");
    let resolver!: (v: { ok: true }) => void;
    mock.deleteOrg.mockReturnValue(
      new Promise<{ ok: true }>((r) => {
        resolver = r;
      }),
    );
    await montar();
    const u = await abrirDialogo();
    await u.type(campo(), NOMBRE);

    const boton = botonBaja();
    await u.click(boton);
    await u.click(boton);
    await u.keyboard("{Escape}");

    const enVuelo = () => within(dialogo()).getByRole("button", { name: "Dando de baja…" }) as HTMLButtonElement;
    expect(enVuelo().disabled).toBe(true);
    expect((within(dialogo()).getByRole("button", { name: "Cancelar" }) as HTMLButtonElement).disabled).toBe(true);
    expect(mock.deleteOrg.mock.calls).toEqual([[NOMBRE]]);
    expect(assign).not.toHaveBeenCalled();

    await act(async () => {
      resolver({ ok: true });
    });
    expect(assign.mock.calls).toEqual([["/"]]);
    expect(enVuelo().disabled).toBe(true);
  });

  it("C14 · con error se ve el mensaje del servidor, nada se pierde y se puede reintentar", async () => {
    // (a) el 502 de la pasarela y después el reintento con éxito
    preparar("admin");
    mock.deleteOrg.mockRejectedValueOnce(new ApiError(502, TEXTO_502)).mockResolvedValue({ ok: true });
    await montar();
    let u = await abrirDialogo();
    await u.type(campo(), NOMBRE);
    await u.click(botonBaja());

    expect((await within(dialogo()).findByRole("alert")).textContent).toBe(TEXTO_502);
    expect(campo().value).toBe(NOMBRE);
    expect(botonBaja().disabled).toBe(false);
    expect(assign).not.toHaveBeenCalled();

    await u.click(botonBaja());
    await waitFor(() => expect(assign.mock.calls).toEqual([["/"]]));
    expect(mock.deleteOrg).toHaveBeenCalledTimes(2);
    cleanup();

    // (b) sin red
    preparar("admin");
    mock.deleteOrg.mockReset();
    mock.deleteOrg.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    await montar();
    u = await abrirDialogo();
    await u.type(campo(), NOMBRE);
    await u.click(botonBaja());
    expect((await within(dialogo()).findByRole("alert")).textContent).toBe("No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.");
  });

  it("C15 · un nombre largo no desborda el diálogo", async () => {
    const largo = "a".repeat(60);
    preparar("admin", { nombre: largo });
    await montar();
    await abrirDialogo();

    const d = dialogo() as HTMLElement;
    // los elementos más internos que muestran el nombre
    const muestran = Array.from(d.querySelectorAll<HTMLElement>("*")).filter(
      (el) => el.textContent?.includes(largo) && !Array.from(el.children).some((h) => h.textContent?.includes(largo)),
    );
    expect(muestran.length).toBeGreaterThan(0);
    for (const el of muestran) {
      let actual: HTMLElement | null = el;
      let parte = false;
      while (actual && d.contains(actual)) {
        if (actual.classList.contains("break-all") || actual.classList.contains("break-words")) parte = true;
        actual = actual.parentElement;
      }
      expect(parte, el.outerHTML.slice(0, 120)).toBe(true);
    }
  });
});
