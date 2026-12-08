// @vitest-environment jsdom
/**
 * INT-1 · documentos de la tanda (C10, C11 y C12): el correo de confirmación, la invitación y la factura salen por el SDK
 * REAL de `@capabase/core/client` con `fetch` simulado (`vi.stubGlobal`); nunca un correo ni una llamada reales.
 * `next/navigation` y `sonner` simulados. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { replace, push } = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/configuracion/plan",
  useSearchParams: () => new URLSearchParams(""),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
  },
}));

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

import { api } from "@capabase/core/client";
import { PaginaVerificar } from "../acceso/index";
import { ConfiguracionMarco, PaginaEquipo, PaginaPerfil } from "../contenedores/configuracion/index";
import { FranjaCuenta } from "../marco/index";
import { crearControlador } from "../plataforma/index";
import Bienvenida from "../rutas/bienvenida";
import ConfiguracionPlan from "../rutas/configuracion-plan";

// ── fetch simulado ──
type Respuesta = { status?: number; body?: unknown; binario?: boolean };
type Manejador = Respuesta | ((init: RequestInit | undefined) => Respuesta);
const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
let rutas: Record<string, Manejador> = {};

function instalarFetch(manejadores: Record<string, Manejador>) {
  rutas = manejadores;
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url, init) => {
    const metodo = (init?.method ?? "GET").toUpperCase();
    const clave = `${metodo} ${url}`;
    const m = rutas[clave];
    const r = typeof m === "function" ? m(init) : (m ?? { status: 404, body: { error: `Sin ruta de prueba para ${clave}` } });
    if (r.binario) return new Response("%PDF-1.4 prueba", { status: r.status ?? 200, headers: { "Content-Type": "application/pdf" } });
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers: { "Content-Type": "application/json" } });
  });
  vi.stubGlobal("fetch", fetchMock);
}

const llamadas = () => fetchMock.mock.calls.map(([url, init]) => ({ metodo: (init?.method ?? "GET").toUpperCase(), url, init }));
const posts = () => llamadas().filter((c) => c.metodo === "POST");

const PERIODO_FIN = "2027-01-05T15:00:00.000Z";
const plan = (id: string, nombre: string, precioMensual: string, trabajosMes: number, miembros: number, orden: number) => ({
  id,
  nombre,
  descripcion: `Plan ${nombre} de prueba`,
  precioMensual,
  limites: { trabajosMes, miembros },
  visible: true,
  orden,
});
const PROFESIONAL = plan("profesional", "Profesional", "49000", 150, 10, 1);
const EMPRESA = plan("empresa", "Empresa", "190000", 1000, 50, 2);

const persona = (extra: Record<string, unknown> = {}) => ({
  id: "usr_1",
  name: "Persona Prueba",
  email: "persona@ejemplo.cl",
  role: "admin",
  lastLoginAt: "2026-12-01T10:00:00Z",
  ...extra,
});
const sesion = (extra: Record<string, unknown> = {}) => ({ user: persona(extra), org: { id: "org_1", name: "Empresa Prueba" } });
const pack = {
  id: "producto",
  name: "Producto Prueba",
  branding: { productName: "Producto Prueba", tagline: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" }, locale: "es-CL" },
};
const cuenta = (franjas: unknown[] = []) => ({
  estado: "activa",
  plan: PROFESIONAL,
  periodoInicio: "2026-12-05T15:00:00.000Z",
  periodoFin: PERIODO_FIN,
  uso: { trabajosMes: 12, miembros: 2 },
  limites: PROFESIONAL.limites,
  franjas,
  cancelarAlFinal: false,
});
const onboarding = {
  pasos: [
    { id: "empresa", hecho: false, omitible: false },
    { id: "equipo", hecho: false, omitible: true },
    { id: "primer_trabajo", hecho: false, omitible: false },
    { id: "listo", hecho: false, omitible: false },
  ],
  oculta: false,
};
const equipo = {
  miembros: [persona(), { id: "usr_2", name: "Otra Persona", email: "otra@ejemplo.cl", role: "editor", lastLoginAt: "2026-11-20T10:00:00Z" }],
  invitaciones: [],
};

const DEMASIADOS = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
const SIN_CUPO = "Tu plan permite 10 personas. Cambia de plan o quita a alguien para invitar.";

beforeEach(() => {
  replace.mockReset();
  push.mockReset();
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
  vi.restoreAllMocks();
});

describe("INT-1 · documentos de la tanda", () => {
  it("C10 · el correo de confirmación sale igual desde las tres pantallas", async () => {
    const u = userEvent.setup();
    const reenvio = (status: number, body: unknown): Manejador => ({ status, body });

    const casos: Array<{
      nombre: string;
      montar: () => ReturnType<typeof render>;
      boton: string;
      base: Record<string, Manejador>;
      /** POST que la pantalla hace sola al montarse. */
      propios: number;
    }> = [
      {
        nombre: "PaginaVerificar",
        montar: () => render(<PaginaVerificar token="tok-ok" productName="Producto Prueba" hrefInicio="/inicio-prueba" />),
        boton: "Enviar un enlace nuevo",
        base: { "POST /api/auth/verify": { status: 410, body: { error: "Este enlace venció o ya se usó. Pide un enlace nuevo." } } },
        propios: 1,
      },
      {
        nombre: "PaginaPerfil",
        montar: () => render(<PaginaPerfil />),
        boton: "Reenviar confirmación",
        base: { "GET /api/auth/me": { body: sesion({ correoVerificado: false }) }, "GET /api/pack": { body: pack } },
        propios: 0,
      },
      {
        nombre: "FranjaCuenta",
        montar: () => render(<FranjaCuenta />),
        boton: "Reenviar",
        base: { "GET /api/account": { body: cuenta([{ tipo: "correo_sin_verificar", texto: "Confirma tu correo" }]) } },
        propios: 0,
      },
    ];

    for (const caso of casos) {
      // el reenvío sale bien
      instalarFetch({ ...caso.base, "POST /api/auth/verify/resend": reenvio(200, { ok: true }) });
      let vista = caso.montar();
      await u.click(await screen.findByRole("button", { name: caso.boton }));
      await waitFor(() => expect(posts().filter((p) => p.url === "/api/auth/verify/resend")).toHaveLength(1));
      await act(async () => void (await new Promise((r) => setTimeout(r, 30))));
      expect(posts(), caso.nombre).toHaveLength(caso.propios + 1);
      const reenviado = posts().find((p) => p.url === "/api/auth/verify/resend");
      expect(reenviado?.init?.credentials, caso.nombre).toBe("same-origin");
      vista.unmount();

      // el núcleo responde 429: se lee tal cual
      instalarFetch({ ...caso.base, "POST /api/auth/verify/resend": reenvio(429, { error: DEMASIADOS }) });
      vista = caso.montar();
      await u.click(await screen.findByRole("button", { name: caso.boton }));
      expect((await screen.findAllByText(DEMASIADOS, { exact: false })).length, caso.nombre).toBeGreaterThan(0);
      expect(posts().filter((p) => p.url === "/api/auth/verify/resend"), caso.nombre).toHaveLength(1);
      vista.unmount();
    }
  });

  it("C11 · la invitación sale igual desde la bienvenida y desde Equipo", async () => {
    const u = userEvent.setup();
    const baseBienvenida = (invitar: Manejador): Record<string, Manejador> => ({
      "GET /api/auth/me": { body: sesion() },
      "GET /api/pack": { body: pack },
      "GET /api/onboarding": { body: onboarding },
      "PATCH /api/settings": { body: { id: "org_1", name: "Empresa Prueba" } },
      "POST /api/team": invitar,
    });
    const baseEquipo = (invitar: Manejador): Record<string, Manejador> => ({
      "GET /api/auth/me": { body: sesion() },
      "GET /api/pack": { body: pack },
      "GET /api/team": { body: equipo },
      "GET /api/account": { body: cuenta() },
      "POST /api/team": invitar,
    });

    async function bienvenidaHastaEquipo() {
      render(<Bienvenida hrefInicio="/inicio-prueba" hrefNuevoTrabajo="/nuevo-prueba" />);
      await screen.findByRole("heading", { level: 1, name: "Confirma tu empresa" });
      await u.click(screen.getByRole("button", { name: "Continuar" }));
      await screen.findByRole("heading", { level: 1, name: "Invita a tu equipo" });
    }
    async function abrirInvitar() {
      render(<PaginaEquipo />);
      await u.click(await screen.findByRole("button", { name: "Invitar persona" }));
      return screen.getByRole("dialog");
    }
    const cuerpoDe = (init?: RequestInit) => JSON.parse(String(init?.body)) as Record<string, unknown>;

    // ── bien: un POST /api/team por pantalla, con los campos de la Spec ──
    instalarFetch(baseBienvenida({ body: { id: "inv_1" } }));
    await bienvenidaHastaEquipo();
    await u.type(screen.getByLabelText("Correo de la persona 1"), "persona.uno@ejemplo.cl");
    await u.click(screen.getByRole("button", { name: "Enviar invitaciones" }));
    await waitFor(() => expect(posts().filter((p) => p.url === "/api/team")).toHaveLength(1));
    expect(cuerpoDe(posts().find((p) => p.url === "/api/team")?.init)).toEqual({ email: "persona.uno@ejemplo.cl", role: "editor" });
    cleanup();

    instalarFetch(baseEquipo({ body: { id: "inv_2" } }));
    let d = await abrirInvitar();
    await u.type(within(d).getByLabelText("Correo"), "Nueva.Persona@Ejemplo.cl");
    await u.click(within(d).getByRole("radio", { name: /Lector/ }));
    await u.click(within(d).getByRole("button", { name: "Enviar invitación" }));
    await waitFor(() => expect(posts().filter((p) => p.url === "/api/team")).toHaveLength(1));
    const cuerpo = cuerpoDe(posts().find((p) => p.url === "/api/team")?.init);
    expect(cuerpo.email).toBe("nueva.persona@ejemplo.cl");
    expect(cuerpo.role).toBe("lector");
    expect("name" in cuerpo ? cuerpo.name : undefined).toBeUndefined();
    cleanup();

    // ── 402: las dos pantallas muestran el texto del núcleo en un role="alert" ──
    instalarFetch(baseBienvenida({ status: 402, body: { error: SIN_CUPO } }));
    await bienvenidaHastaEquipo();
    await u.type(screen.getByLabelText("Correo de la persona 1"), "persona.uno@ejemplo.cl");
    await u.click(screen.getByRole("button", { name: "Enviar invitaciones" }));
    const alertaBienvenida = await screen.findByRole("alert");
    expect(alertaBienvenida.textContent).toContain(SIN_CUPO);
    cleanup();

    instalarFetch(baseEquipo({ status: 402, body: { error: SIN_CUPO } }));
    d = await abrirInvitar();
    await u.type(within(d).getByLabelText("Correo"), "nueva.persona@ejemplo.cl");
    await u.click(within(d).getByRole("button", { name: "Enviar invitación" }));
    const alertaEquipo = await within(d).findByRole("alert");
    expect(alertaEquipo.textContent).toContain(SIN_CUPO);
  });

  it("C12 · la factura que sube el operador es la que descarga el admin", async () => {
    const u = userEvent.setup();
    const archivo = new File(["%PDF-1.4 prueba"], "factura.pdf", { type: "application/pdf" });
    const crearUrl = vi.fn(() => "blob:prueba");
    (URL as unknown as Record<string, unknown>).createObjectURL = crearUrl;
    (URL as unknown as Record<string, unknown>).revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const cobroConsola = { id: "cob_1", orgId: "org_1", monto: "49000", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-12-01", factura: { folio: "100", archivo: "factura.pdf" } };
    let descargas = 0;
    instalarFetch({
      "PUT /api/plataforma/payments/cob_1/invoice": { body: cobroConsola },
      "GET /api/plataforma/payments?estado=pagado": { body: { items: [cobroConsola] } },
      "GET /api/auth/me": { body: sesion() },
      "GET /api/pack": { body: pack },
      "GET /api/account": { body: cuenta() },
      "GET /api/plans": { body: { items: [PROFESIONAL, EMPRESA] } },
      "GET /api/account/billing-profile": { body: {} },
      "GET /api/account/payments": {
        body: { items: [{ id: "cob_1", fecha: "2026-12-01", periodo: "2026-12", monto: "49000", estado: "pagado", folio: "100" }] },
      },
      "GET /api/account/payments/cob_1/invoice": () => {
        descargas += 1;
        return descargas === 1 ? { binario: true } : { status: 404, body: { error: "El cobro no tiene factura" } };
      },
    });

    // el operador sube la factura con el SDK real
    const controlador = crearControlador(api, { hrefInicio: "/inicio-prueba" });
    const subida = await controlador.registrarFactura("cob_1", "100", archivo, { estado: "pagado" });
    expect(subida.ok).toBe(true);
    const primero = llamadas()[0];
    expect(primero.metodo).toBe("PUT");
    expect(primero.url).toBe("/api/plataforma/payments/cob_1/invoice");
    expect(primero.init?.body).toBeInstanceOf(FormData);
    const form = primero.init?.body as FormData;
    expect(form.get("folio")).toBe("100");
    const enviado = form.get("file") as File;
    expect(enviado.name).toBe("factura.pdf");
    expect(new Headers(primero.init?.headers).get("content-type")).toBeNull();

    // el admin la ve y la descarga
    render(
      <ConfiguracionMarco entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}>
        <ConfiguracionPlan />
      </ConfiguracionMarco>,
    );
    await screen.findAllByText(/Historial de cobros/);
    expect((await screen.findAllByText("100")).length).toBeGreaterThan(0);
    const botones = await screen.findAllByRole("button", { name: /Descargar factura/ });
    expect(botones.length).toBeGreaterThan(0);

    await u.click(botones[0]);
    await waitFor(() => expect(llamadas().filter((c) => c.url === "/api/account/payments/cob_1/invoice")).toHaveLength(1));
    await waitFor(() => expect(crearUrl).toHaveBeenCalledTimes(1));
    expect(llamadas().find((c) => c.url === "/api/account/payments/cob_1/invoice")?.metodo).toBe("GET");

    // segunda descarga: el núcleo responde 404 y el texto se lee en la fila
    await u.click((await screen.findAllByRole("button", { name: /Descargar factura/ }))[0]);
    expect((await screen.findAllByText("El cobro no tiene factura")).length).toBeGreaterThan(0);
    expect((await screen.findAllByRole("button", { name: /Descargar factura/ })).length).toBeGreaterThan(0);
  });
});
