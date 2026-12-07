// @vitest-environment jsdom
/**
 * INT-1 · navegación de la tanda C (C3, C4 y C6), con el SDK, `next/navigation` y `sonner` simulados.
 * Sin red. Datos inventados. Los enlaces se miden contra el árbol `app/` de los dos nichos con la regla de ruta de la spec.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { replace, push, rutaActual } = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  rutaActual: { valor: "/" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => rutaActual.valor,
  useSearchParams: () => new URLSearchParams(""),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
  },
}));

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  const lento = () => new Promise<never>(() => {});
  return {
    ...real,
    api: {
      login: vi.fn(),
      register: vi.fn(),
      trialDays: vi.fn(lento),
      me: vi.fn(),
      pack: vi.fn(lento),
      account: vi.fn(lento),
      plans: vi.fn(lento),
      payments: vi.fn(lento),
      billingProfile: vi.fn(lento),
    },
  };
});

import { api } from "@capabase/core/client";
import { PaginaCrearCuenta, PaginaEntrar } from "../acceso/index";
import { ConfiguracionMarco } from "../contenedores/configuracion/index";
import { AltaOperador, hrefPlataforma, type PantallaPlataforma } from "../plataforma/index";
import { PaginaPrecios, destinoContacto } from "../publico/index";
import Entrar from "../rutas/entrar";
import ConfiguracionPlan from "../rutas/configuracion-plan";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

// ── árbol de los nichos y regla de ruta (spec §5, «Regla de ruta») ──
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const NICHOS = { generico: join(RAIZ, "capausuario_nicho_generico", "app"), juridico: join(RAIZ, "capausuario_nicho_juridico", "app") } as const;

function paginas(dir: string, base: string[] = []): string[][] {
  const salida: string[][] = [];
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) salida.push(...paginas(ruta, [...base, nombre]));
    else if (nombre === "page.tsx") salida.push(base.filter((s) => !/^\(.*\)$/.test(s)));
  }
  return salida;
}

function tienePagina(arbol: string[][], ruta: string): boolean {
  const partes = ruta.split("?")[0].split("#")[0].split("/").filter(Boolean);
  if (arbol.some((p) => p.length === partes.length && p.every((s, i) => s === partes[i]))) return true;
  const unTramo = (s: string) => /^\[[^.\]][^\]]*\]$/.test(s);
  if (arbol.some((p) => p.length === partes.length && p.every((s, i) => s === partes[i] || unTramo(s)))) return true;
  return arbol.some((p) => {
    const ultimo = p[p.length - 1] ?? "";
    const prefijo = p.slice(0, -1);
    const coincide = prefijo.length <= partes.length && prefijo.every((s, i) => s === partes[i]);
    if (!coincide) return false;
    if (/^\[\.\.\.[^\]]+\]$/.test(ultimo)) return partes.length > prefijo.length;
    if (/^\[\[\.\.\.[^\]]+\]\]$/.test(ultimo)) return partes.length >= prefijo.length;
    return false;
  });
}

function hrefsInternos(): string[] {
  return [...document.querySelectorAll("a[href]")]
    .map((a) => a.getAttribute("href") ?? "")
    .filter((h) => h.startsWith("/") && !h.startsWith("//") && !h.startsWith("/api/"));
}

const PROFESIONAL = {
  id: "profesional",
  nombre: "Profesional",
  descripcion: "Plan Profesional de prueba",
  precioMensual: "49000",
  limites: { trabajosMes: 150, miembros: 10 },
  visible: true,
  orden: 1,
};
const SIN_PRECIO = { ...PROFESIONAL, id: "convenio", nombre: "A medida", precioMensual: "", orden: 2 };

beforeEach(() => {
  replace.mockReset();
  push.mockReset();
  rutaActual.valor = "/";
  mock.login.mockReset();
});
afterEach(() => cleanup());

describe("INT-1 · navegación de la tanda", () => {
  it("C3 · los enlaces de las pantallas llevan a una página", () => {
    const hrefs: string[] = [];
    const recoger = (arbol: React.ReactElement) => {
      const vista = render(arbol);
      hrefs.push(...hrefsInternos());
      vista.unmount();
    };

    rutaActual.valor = "/";
    recoger(
      <PaginaPrecios
        productName="Producto Prueba"
        diasPrueba={14}
        planes={[PROFESIONAL, SIN_PRECIO]}
        hrefInicio="/"
        hrefEntrar="/entrar"
        hrefCrearCuenta="/crear-cuenta"
        hrefContacto={destinoContacto(undefined)}
      />,
    );
    // el enlace «Contactar» del plan sin precio, antes de seguir
    const vistaPrecios = render(
      <PaginaPrecios
        productName="Producto Prueba"
        diasPrueba={14}
        planes={[PROFESIONAL, SIN_PRECIO]}
        hrefInicio="/"
        hrefEntrar="/entrar"
        hrefCrearCuenta="/crear-cuenta"
        hrefContacto={destinoContacto(undefined)}
      />,
    );
    const contactar = screen.getByRole("link", { name: "Contactar por el plan A medida" });
    expect(contactar.getAttribute("href")).toBe("/crear-cuenta");
    vistaPrecios.unmount();

    recoger(<PaginaEntrar productName="Producto Prueba" hrefInicio="/dashboard" />);
    recoger(<PaginaCrearCuenta productName="Producto Prueba" hrefInicio="/dashboard" />);

    rutaActual.valor = "/configuracion/perfil";
    recoger(
      <ConfiguracionMarco entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}>
        <p>Contenido del nicho</p>
      </ConfiguracionMarco>,
    );

    const codigos = ["a1b2c3d4", "b1b2c3d4", "c1b2c3d4", "d1b2c3d4", "e1b2c3d4", "f1b2c3d4", "g1b2c3d4", "h1b2c3d4"];
    recoger(
      <AltaOperador
        productName="Producto Prueba"
        email="olga@prueba.test"
        claveSecreta="JBSWY3DPEHPK3PXP"
        otpauth="otpauth://totp/Prueba:olga@prueba.test?secret=JBSWY3DPEHPK3PXP"
        onConfirmar={async () => {}}
        codigosRespaldo={codigos}
      />,
    );

    const pantallas: PantallaPlataforma[] = [
      { tipo: "entrar" },
      { tipo: "alta" },
      { tipo: "resumen" },
      { tipo: "empresas" },
      { tipo: "empresa", id: "org_1" },
      { tipo: "planes" },
      { tipo: "cobros" },
      { tipo: "avisos" },
      { tipo: "bitacora" },
      { tipo: "operadores" },
    ];
    hrefs.push(...pantallas.map(hrefPlataforma));

    for (const requerido of ["/", "/entrar", "/crear-cuenta", "/acceso/olvide", "/configuracion/plan", "/configuracion/documentos", "/plataforma/entrar"]) {
      expect(hrefs, `falta el enlace ${requerido}`).toContain(requerido);
    }

    const generico = paginas(NICHOS.generico);
    const juridico = paginas(NICHOS.juridico);
    for (const href of new Set(hrefs)) {
      expect(tienePagina(generico, href), `el genérico no tiene página para ${href}`).toBe(true);
      if (href !== "/dashboard") expect(tienePagina(juridico, href), `el jurídico no tiene página para ${href}`).toBe(true);
    }
  });

  it("C4 · Plan se ve dentro de un solo marco de Configuración", () => {
    rutaActual.valor = "/configuracion/plan";
    mock.me.mockResolvedValue({
      user: { id: "usr_1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: "admin" },
      org: { id: "org_1", name: "Empresa Prueba" },
    });

    render(
      <ConfiguracionMarco entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}>
        <ConfiguracionPlan />
      </ConfiguracionMarco>,
    );

    expect(screen.getAllByRole("heading", { name: "Configuración" })).toHaveLength(1);
    const planes = screen.getAllByRole("link", { name: "Plan" });
    expect(planes).toHaveLength(1);
    expect(planes[0].getAttribute("href")).toBe("/configuracion/plan");

    const menu = screen.getByRole("navigation", { name: "Secciones de configuración" });
    const enlaces = within(menu).getAllByRole("link");
    expect(enlaces.map((a) => a.textContent)).toEqual(["Perfil", "Empresa", "Equipo", "Seguridad", "Avisos", "Plan", "Privacidad", "Documentos"]);
    expect(enlaces.filter((a) => a.getAttribute("aria-current") === "page").map((a) => a.textContent)).toEqual(["Plan"]);
    expect(screen.getByRole("status", { name: "Cargando tu plan" })).toBeTruthy();
  });

  it("C6 · tras entrar vuelve a la ruta pedida", async () => {
    const URL_PEDIDA = "http://localhost/entrar?volver=%2Fconfiguracion%2Fplan%3Fpago%3Dconfirmando";
    mock.login.mockResolvedValue({ user: { id: "usr_1" }, org: { id: "org_1" } });

    const elemento = await Entrar({
      productName: "Producto Prueba",
      hrefInicio: "/inicio-prueba",
      searchParams: Promise.resolve(Object.fromEntries(new URL(URL_PEDIDA).searchParams)),
    });
    expect(elemento.type).toBe(PaginaEntrar);
    expect((elemento.props as { volver?: string }).volver).toBe("/configuracion/plan?pago=confirmando");

    const vista = render(elemento);
    const u = userEvent.setup();
    await u.type(screen.getByLabelText("Correo"), "persona@ejemplo.cl");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(mock.login).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/configuracion/plan?pago=confirmando");
    vista.unmount();

    replace.mockReset();
    const otro = await Entrar({
      productName: "Producto Prueba",
      hrefInicio: "/inicio-prueba",
      searchParams: Promise.resolve(Object.fromEntries(new URL("http://localhost/entrar?volver=https%3A%2F%2Fotro.ejemplo%2Fx").searchParams)),
    });
    render(otro);
    const u2 = userEvent.setup();
    await u2.type(screen.getByLabelText("Correo"), "persona@ejemplo.cl");
    await u2.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
    await u2.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
    expect(existsSync(NICHOS.generico)).toBe(true);
  });
});
