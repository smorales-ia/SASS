// @vitest-environment jsdom
/**
 * #64 · INT-1 · integración de la tanda «cierre 2» en las pantallas comunes (C7 y C11 a C15), con el SDK,
 * `next/navigation` y `sonner` simulados. Sin red. Datos inventados.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { replace, toast } = vi.hoisted(() => ({
  replace: vi.fn(),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(""),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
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
      plans: vi.fn(),
      sessions: vi.fn(),
      login: vi.fn(),
      loginTotp: vi.fn(),
      register: vi.fn(),
      trialDays: vi.fn(),
      contact: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaSeguridad } from "../contenedores/configuracion/pagina-seguridad";
import Contacto from "../rutas/contacto";
import CrearCuenta from "../rutas/crear-cuenta";
import Entrar from "../rutas/entrar";
import Venta from "../rutas/venta";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const APP_JURIDICO = join(RAIZ, "capausuario_nicho_juridico", "app");

const ACEPTAR = "Para crear la cuenta debes aceptar los términos y la política de privacidad.";
const TERMINOS_NUEVOS =
  "Actualizamos los términos de servicio y la política de privacidad. Para continuar, revísalos y acéptalos.";
const INACTIVA = "Tu sesión se cerró por inactividad.";
const INSCRIBIR = "Escanea el código con tu app de autenticación. Si no puedes escanearlo, escribe la clave a mano.";
const SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

const LEGALES = { hrefTerminos: "/terminos", hrefPrivacidad: "/privacidad" };
const ENTRAR = { productName: "Producto Prueba", hrefInicio: "/inicio", ...LEGALES };

const href = (e: HTMLElement) => e.getAttribute("href");
const pie = () => within(screen.getByRole("contentinfo"));

beforeAll(() => {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.setPointerCapture ??= () => {};
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

beforeEach(() => {
  replace.mockReset();
  for (const f of Object.values(mock)) f.mockReset();
  mock.trialDays.mockResolvedValue(14);
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  window.history.replaceState(null, "", "/");
});

describe("#64 INT-1 · permisos en las pantallas", () => {
  it("C7 · Seguridad por rol con segundo factor e inactividad", async () => {
    const montajes = [
      { rol: "admin", factor: false, settings: {} },
      { rol: "editor", factor: false, settings: {} },
      { rol: "lector", factor: false, settings: {} },
      { rol: "editor", factor: true, settings: { exigirSegundoFactor: true, inactividadMinutos: 60 } },
    ];
    for (const { rol, factor, settings } of montajes) {
      const etiqueta = `${rol}, factor ${factor}`;
      mock.me.mockResolvedValue({
        user: { id: "u1", name: "Persona Prueba", email: "persona@prueba.cl", role: rol, correoVerificado: true, segundoFactor: factor },
        org: { id: "o1", name: "Empresa Prueba", settings },
      });
      mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
      mock.sessions.mockResolvedValue([{ id: "s1", dispositivo: "Chrome en macOS", ip: "10.0.0.1", ultimoUso: "2026-12-22T12:00:00.000Z", actual: true }]);

      const vista = render(<PaginaSeguridad />);
      await screen.findByText("Chrome en macOS");
      expect(screen.getByText("Segundo factor"), etiqueta).toBeTruthy();
      expect(screen.getByText("Sesiones activas"), etiqueta).toBeTruthy();
      const inactividad = screen.getByText("Cierre por inactividad").closest("form") as HTMLElement;
      const control = within(inactividad).getByRole("combobox", { name: "Cerrar una sesión sin uso después de" }) as HTMLButtonElement;
      const guardar = within(inactividad).queryByRole("button", { name: "Guardar" });
      const interruptor = screen.queryByRole("switch", { name: "Exigir segundo factor a toda la empresa" });

      expect(control.textContent, etiqueta).toContain(factor ? "1 hora" : "8 horas");
      expect(control.disabled, etiqueta).toBe(rol !== "admin");
      expect(Boolean(guardar), `${etiqueta}: «Guardar»`).toBe(rol === "admin");
      expect(Boolean(interruptor), `${etiqueta}: interruptor`).toBe(rol === "admin");
      if (factor) {
        expect(screen.getByText("Activo"), etiqueta).toBeTruthy();
        expect(screen.getByRole("button", { name: "Generar códigos de respaldo nuevos" }), etiqueta).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Desactivar segundo factor" }), etiqueta).toBeNull();
      } else {
        expect(screen.getByText("No activo"), etiqueta).toBeTruthy();
        expect(screen.getByRole("button", { name: "Activar segundo factor" }), etiqueta).toBeTruthy();
      }
      vista.unmount();
    }
  });
});

describe("#64 INT-1 · navegación", () => {
  const plan = (id: string, nombre: string, precioMensual: string, orden: number, trabajosMes: number, miembros: number) => ({
    id,
    nombre,
    descripcion: "Descripción de prueba",
    precioMensual,
    limites: { trabajosMes, miembros },
    visible: true,
    orden,
  });
  const venta = {
    titulo: "Título de prueba",
    bajada: "Bajada de prueba",
    entregables: { titulo: "Entregables de prueba", items: [{ titulo: "Entregable uno", texto: "Texto uno" }] },
    pasos: { titulo: "Pasos de prueba", items: [{ titulo: "Paso uno", texto: "Detalle uno" }] },
    regla: "Regla de prueba",
    resguardo: { titulo: "Resguardo de prueba", items: [{ titulo: "Punto uno", texto: "Detalle del punto" }] },
    preguntas: [{ pregunta: "¿Pregunta uno?", respuesta: "Respuesta uno" }],
  };

  it("C11 · la portada lleva a crear cuenta, contacto y textos legales", async () => {
    mock.me.mockRejectedValue(new ApiError(401, "Tu sesión terminó. Vuelve a entrar."));
    mock.plans.mockResolvedValue([plan("a", "Plan A", "49000", 1, 30, 3), plan("b", "Plan B", "", 2, 10, 1)]);
    render(<Venta productName="Producto Prueba" venta={venta} hrefConSesion="/inicio" jobNounPlural="operaciones" {...LEGALES} />);

    const planA = await screen.findByRole("article", { name: "Plan A" });
    const main = within(screen.getByRole("main"));
    expect(href(main.getByRole("link", { name: "Crear cuenta" }))).toBe("/crear-cuenta");
    expect(href(main.getByRole("link", { name: "Contactar" }))).toBe("/contacto");
    expect(planA.textContent).toContain("30 operaciones al mes");
    expect(planA.textContent).toContain("+ IVA");
    expect(href(within(planA).getByRole("link", { name: "Crear cuenta con el plan Plan A" }))).toBe("/crear-cuenta");
    const planB = screen.getByRole("article", { name: "Plan B" });
    expect(href(within(planB).getByRole("link", { name: "Contactar por el plan Plan B" }))).toBe("/contacto");
    const legales = within(pie().getByRole("navigation", { name: "Términos y privacidad" }));
    expect(href(legales.getByRole("link", { name: "Términos de servicio" }))).toBe("/terminos");
    expect(href(legales.getByRole("link", { name: "Política de privacidad" }))).toBe("/privacidad");
    for (const segmento of ["crear-cuenta", "contacto", "terminos", "privacidad"])
      expect(existsSync(join(APP_JURIDICO, segmento, "page.tsx")), segmento).toBe(true);
    await waitFor(() => expect(mock.me).toHaveBeenCalled());
    expect(replace).not.toHaveBeenCalled();
  });

  it("C12 · contacto enlaza los textos legales", () => {
    mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
    const con = render(<Contacto {...LEGALES} />);
    expect(screen.getByRole("heading", { level: 1, name: "Contacto" })).toBeTruthy();
    const legales = within(pie().getByRole("navigation", { name: "Términos y privacidad" }));
    expect(href(legales.getByRole("link", { name: "Términos de servicio" }))).toBe("/terminos");
    expect(href(legales.getByRole("link", { name: "Política de privacidad" }))).toBe("/privacidad");
    con.unmount();

    render(<Contacto />);
    expect(screen.getByRole("heading", { level: 1, name: "Contacto" })).toBeTruthy();
    const texto = screen.getByRole("contentinfo").textContent ?? "";
    expect(texto).not.toContain("Términos");
    expect(texto).not.toContain("Política de privacidad");
  });

  it("C13 · crear cuenta con casilla y Google", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
    const u = userEvent.setup();
    render(await CrearCuenta({ ...ENTRAR }));

    expect(href(screen.getByRole("link", { name: "Continuar con Google" }))).toBe("/api/auth/google?volver=%2Finicio");
    expect(screen.getByRole("checkbox", { name: /Acepto los términos y la política de privacidad/ })).toBeTruthy();
    expect(href(screen.getByRole("link", { name: "términos" }))).toBe("/terminos");
    expect(href(screen.getByRole("link", { name: "política de privacidad" }))).toBe("/privacidad");

    await u.type(screen.getByLabelText("Nombre de la empresa"), "Empresa Prueba");
    await u.type(screen.getByLabelText("Tu nombre"), "Persona Prueba");
    await u.type(screen.getByLabelText("Correo"), "persona@prueba.cl");
    await u.type(screen.getByLabelText("Contraseña", { selector: "input" }), "clave-prueba-1");
    await u.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText(ACEPTAR)).toBeTruthy();
    expect(mock.register).not.toHaveBeenCalled();
  });

  it("C14 · tras el cierre por inactividad se vuelve a la pantalla con términos y código", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
    mock.login.mockResolvedValueOnce({ terminosPendientes: true }).mockResolvedValueOnce({ segundoFactor: "codigo", challenge: "ch_1" });
    let resolver!: (v: unknown) => void;
    mock.loginTotp.mockReturnValue(new Promise((ok) => (resolver = ok)));
    const u = userEvent.setup();
    render(await Entrar({ ...ENTRAR, searchParams: Promise.resolve({ volver: "/operaciones/abc", motivo: "inactividad" }) }));

    const aviso = screen.getByText(INACTIVA).closest('[role="status"]') as HTMLElement;
    expect(aviso).not.toBeNull();
    const correo = screen.getByLabelText("Correo");
    expect(aviso.compareDocumentPosition(correo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(href(screen.getByRole("link", { name: "Continuar con Google" }))).toBe("/api/auth/google?volver=%2Foperaciones%2Fabc");

    await u.type(correo, "persona@prueba.cl");
    await u.type(screen.getByLabelText("Contraseña", { selector: "input" }), "clave-prueba-1");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    const aceptar = await screen.findByRole("button", { name: "Aceptar y continuar" });
    expect((document.body.textContent ?? "").replace(/\s+/g, " ")).toContain(TERMINOS_NUEVOS);
    await u.click(aceptar);
    expect(await screen.findByText("Código de tu app de autenticación")).toBeTruthy();
    expect(mock.login).toHaveBeenCalledTimes(2);
    expect(mock.login.mock.calls[1]).toEqual(["persona@prueba.cl", "clave-prueba-1", { aceptaTerminos: true }]);

    await u.type(screen.getByLabelText("Código de 6 dígitos"), "123456");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    expect(mock.loginTotp).toHaveBeenCalledTimes(1);
    expect(mock.loginTotp).toHaveBeenCalledWith("ch_1", "123456");
    expect((screen.getByRole("button", { name: "Verificando…" }) as HTMLButtonElement).disabled).toBe(true);
    expect(replace).not.toHaveBeenCalled();

    resolver({ user: { id: "u1" }, org: { id: "o1" } });
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/operaciones/abc");
  });

  it("C15 · Entrar toma el paso que deja la vuelta de Google", async () => {
    const u = userEvent.setup();
    const montar = async (fragmento: string) => {
      cleanup();
      window.history.replaceState(null, "", `/entrar?volver=%2Foperaciones%2Fabc${fragmento}`);
      render(await Entrar({ ...ENTRAR, searchParams: Promise.resolve({ volver: "/operaciones/abc" }) }));
    };
    const enviarCodigo = async () => {
      await u.type(screen.getByLabelText("Código de 6 dígitos"), "123456");
      await u.click(screen.getByRole("button", { name: "Entrar" }));
    };

    mock.loginTotp.mockResolvedValue({ user: { id: "u1" }, org: { id: "o1" } });
    await montar("#segundoFactor=codigo&challenge=ch_g");
    expect(await screen.findByText("Código de tu app de autenticación")).toBeTruthy();
    expect(screen.queryByLabelText("Correo")).toBeNull();
    await waitFor(() => expect(window.location.hash).toBe(""));
    expect(window.location.search).toBe("?volver=%2Foperaciones%2Fabc");
    await enviarCodigo();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/operaciones/abc"));
    expect(mock.loginTotp).toHaveBeenCalledTimes(1);
    expect(mock.loginTotp).toHaveBeenCalledWith("ch_g", "123456");
    expect(mock.login).not.toHaveBeenCalled();

    replace.mockReset();
    mock.loginTotp.mockReset();
    mock.loginTotp.mockRejectedValue(new ApiError(401, "Tu sesión terminó. Vuelve a entrar."));
    await montar("#segundoFactor=codigo&challenge=ch_g");
    await screen.findByText("Código de tu app de autenticación");
    await enviarCodigo();
    expect(await screen.findByText("Tu sesión terminó. Vuelve a entrar.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Entrar" }) as HTMLButtonElement).disabled).toBe(false);
    expect(replace).not.toHaveBeenCalled();

    const otpauth = encodeURIComponent(`otpauth://totp/Prueba?secret=${SECRET}`);
    await montar(`#segundoFactor=inscribir&challenge=ch_i&secret=${SECRET}&otpauth=${otpauth}`);
    expect(await screen.findByText(INSCRIBIR)).toBeTruthy();
    expect(screen.getByLabelText("Primer código de tu app")).toBeTruthy();
    await waitFor(() => expect(window.location.hash).toBe(""));

    await montar("#segundoFactor=otro");
    expect(await screen.findByLabelText("Correo")).toBeTruthy();
    expect(screen.queryByText("Código de tu app de autenticación")).toBeNull();
  });
});
