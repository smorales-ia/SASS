// @vitest-environment jsdom
/**
 * RF-42 · Página de precios (C2 a C15). SDK simulado, sin red ni base real. Datos inventados.
 * C20 a C23 son comandos (grep y typecheck), no vitest.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ApiError } from "@capabase/core/client";
import { PaginaPrecios } from "./pagina-precios";
import { TarjetaPlan } from "./tarjeta-plan";
import { cargarPrecios, destinoContacto } from "./cargar-precios";

afterEach(cleanup);

const DESC = "Descripción de prueba";
const CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";

interface PlanT {
  id: string;
  nombre: string;
  descripcion: string;
  precioMensual: string;
  limites: { trabajosMes: number; miembros: number };
  visible: boolean;
  orden: number;
}

const plan = (id: string, nombre: string, precioMensual: string, trabajosMes: number, miembros: number, orden: number, visible = true): PlanT => ({
  id,
  nombre,
  descripcion: DESC,
  precioMensual,
  limites: { trabajosMes, miembros },
  visible,
  orden,
});

const inicial = () => plan("inicial", "Inicial", "", 30, 3, 1);
const profesional = () => plan("profesional", "Profesional", "49000", 150, 10, 2);
const empresa = () => plan("empresa", "Empresa", "190000", 1000, 50, 3);
const oculto = () => plan("oculto", "Oculto", "9000", 5, 1, 0, false);
const cuatro = () => [inicial(), profesional(), empresa(), oculto()];

function controlada<T>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, mal) => {
    resolver = ok;
    rechazar = mal;
  });
  return { promesa, resolver, rechazar };
}

type Props = Partial<React.ComponentProps<typeof PaginaPrecios>>;
function dibujar(props: Props = {}) {
  return render(
    <PaginaPrecios
      productName="Producto Prueba"
      diasPrueba={14}
      planes={[inicial(), profesional(), empresa()]}
      hrefInicio="/"
      hrefEntrar="/entrar"
      hrefCrearCuenta="/crear-cuenta"
      hrefContacto="mailto:soporte@prueba.test"
      {...props}
    />,
  );
}

const texto = (c: HTMLElement) => c.textContent ?? "";

function sdkSimulado(sobre: Record<string, unknown> = {}) {
  return {
    pack: vi.fn(async () => ({ branding: { productName: "Producto Prueba", correoSoporte: "soporte@prueba.test" } })),
    plans: vi.fn(async () => cuatro()),
    trialDays: vi.fn(async () => 14),
    ...sobre,
  };
}

describe("RF-42 · carga de precios", () => {
  it("C2 · cargar precios", async () => {
    const sdk = sdkSimulado();
    const r = await cargarPrecios(sdk as never);
    expect(r).toEqual({
      productName: "Producto Prueba",
      correoSoporte: "soporte@prueba.test",
      planes: cuatro(),
      diasPrueba: 14,
    });
    expect(sdk.pack).toHaveBeenCalledTimes(1);
    expect(sdk.plans).toHaveBeenCalledTimes(1);
    expect(sdk.trialDays).toHaveBeenCalledTimes(1);
  });

  it("C3 · errores de la carga", async () => {
    const a = sdkSimulado({ plans: vi.fn(async () => Promise.reject(new ApiError(0, CONEXION))) });
    await expect(cargarPrecios(a as never)).rejects.toMatchObject({ message: CONEXION });

    const msg = "Algo no salió bien. Inténtalo de nuevo.";
    const b = sdkSimulado({ pack: vi.fn(async () => Promise.reject(new ApiError(500, msg))) });
    await expect(cargarPrecios(b as never)).rejects.toMatchObject({ message: msg });

    const c = sdkSimulado({ trialDays: vi.fn(async () => Promise.reject(new ApiError(0, CONEXION))) });
    const r = await cargarPrecios(c as never);
    expect(r.diasPrueba).toBe(0);
    expect(r.planes).toEqual(cuatro());
  });

  it("C4 · destino de Contactar", () => {
    expect(destinoContacto("soporte@prueba.test")).toBe("mailto:soporte@prueba.test");
    expect(destinoContacto(undefined)).toBe("/crear-cuenta");
    expect(destinoContacto("")).toBe("/crear-cuenta");
  });
});

describe("RF-42 · pantalla de precios", () => {
  it("C5 · planes visibles por orden", () => {
    const { container } = dibujar({ planes: [empresa(), oculto(), profesional(), inicial()] });
    expect(screen.getByRole("heading", { level: 1, name: "Planes" })).toBeTruthy();
    expect(container.querySelectorAll("article")).toHaveLength(3);
    const t = texto(container);
    expect(t.indexOf("Inicial")).toBeGreaterThanOrEqual(0);
    expect(t.indexOf("Inicial")).toBeLessThan(t.indexOf("Profesional"));
    expect(t.indexOf("Profesional")).toBeLessThan(t.indexOf("Empresa"));
    expect(t).not.toContain("Oculto");
  });

  it("C6 · plan con precio", () => {
    const { container } = dibujar({ planes: [profesional(), empresa()] });
    const t = texto(container);
    for (const s of ["$49.000", "+ IVA", "Por mes", "150 trabajos al mes", "Hasta 10 miembros", "$190.000", "1.000 trabajos al mes", "Hasta 50 miembros"]) {
      expect(t).toContain(s);
    }
    const enlace = screen.getByRole("link", { name: "Crear cuenta con el plan Profesional" });
    expect(enlace.getAttribute("href")).toBe("/crear-cuenta");
    expect(enlace.textContent).toBe("Crear cuenta");
  });

  it("C7 · plan sin precio, contacto y singular", () => {
    const { container, unmount } = render(
      <TarjetaPlan plan={inicial()} hrefCrearCuenta="/crear-cuenta" hrefContacto="mailto:soporte@prueba.test" />,
    );
    const t = texto(container);
    expect(t).toContain("A convenir");
    expect(t).toContain("Precio según volumen y condiciones");
    expect(t).not.toContain("+ IVA");
    expect(t).not.toContain("Por mes");
    const enlace = screen.getByRole("link", { name: "Contactar por el plan Inicial" });
    expect(enlace.getAttribute("href")).toBe("mailto:soporte@prueba.test");
    expect(enlace.textContent).toBe("Contactar");
    unmount();

    const otro = render(<TarjetaPlan plan={inicial()} hrefCrearCuenta="/crear-cuenta" hrefContacto="/crear-cuenta" />);
    expect(screen.getByRole("link", { name: "Contactar por el plan Inicial" }).getAttribute("href")).toBe("/crear-cuenta");
    otro.unmount();

    const uno = render(<TarjetaPlan plan={oculto()} hrefCrearCuenta="/crear-cuenta" hrefContacto="/crear-cuenta" />);
    expect(texto(uno.container)).toContain("Hasta 1 miembro");
    expect(texto(uno.container)).not.toContain("miembros");
  });

  it("C8 · cabecera y pie sin enlaces legales", () => {
    const { container } = dibujar();
    const marca = screen.getAllByRole("link").find((a) => a.getAttribute("href") === "/" && a.textContent === "Producto Prueba");
    expect(marca).toBeTruthy();
    const nav = screen.getByRole("navigation", { name: "Cuenta" });
    expect(within(nav).getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/entrar");
    expect(within(nav).getByRole("link", { name: "Crear cuenta" }).getAttribute("href")).toBe("/crear-cuenta");
    const pie = container.querySelector("footer");
    expect(pie).toBeTruthy();
    expect(texto(pie as HTMLElement)).toContain("Producto Prueba");
    const t = texto(container);
    expect(t).not.toContain("Términos");
    expect(t).not.toContain("Política de privacidad");
    const etiquetas = Array.from(container.querySelectorAll("[aria-label]")).map((e) => e.getAttribute("aria-label") ?? "");
    expect(etiquetas.some((e) => /legal/i.test(e))).toBe(false);
  });

  it("C9 · preguntas frecuentes", async () => {
    const user = userEvent.setup();
    const { container } = dibujar();
    const preguntas = ["¿Qué pasa al terminar la prueba?", "¿Puedo cambiar de plan?", "¿Cómo pago?", "¿Puedo cancelar?"];
    expect(texto(container)).toContain("Preguntas frecuentes");
    for (const p of preguntas) expect(texto(container)).toContain(p);
    for (const p of preguntas) await user.click(screen.getByRole("button", { name: p }));
    const t = texto(container);
    for (const r of [
      "Tu cuenta queda en solo lectura: puedes ver y descargar tus documentos. No borramos nada por el término de la prueba. Para seguir generando documentos, eliges un plan.",
      "Sí. El cambio rige desde tu próximo período y no se cobran diferencias.",
      "Con tarjeta, en la página segura de nuestro procesador de pagos. Si prefieres transferencia, escríbenos y la coordinamos. Cada pago tiene su factura y no guardamos datos de tu tarjeta.",
      "Sí, cuando quieras. Tu plan sigue activo hasta el final del período pagado.",
    ]) {
      expect(t).toContain(r);
    }
    for (const frase of ["exportar todo", "transferencia con factura"]) expect(t).not.toContain(frase);
  });

  it("C10 · línea de días de prueba", () => {
    const a = dibujar({ diasPrueba: 14 });
    expect(texto(a.container)).toContain("Empieza con 14 días de prueba con todas las funciones. No pedimos tarjeta.");
    a.unmount();
    const b = dibujar({ diasPrueba: 1 });
    expect(texto(b.container)).toContain("Empieza con 1 día de prueba con todas las funciones. No pedimos tarjeta.");
    b.unmount();
    const c = dibujar({ diasPrueba: 0 });
    expect(texto(c.container)).not.toContain("de prueba con todas las funciones");
    expect(texto(c.container)).not.toContain("No pedimos tarjeta");
  });

  it("C11 · cargando", () => {
    const { container } = dibujar({ cargando: true });
    expect(within(screen.getByRole("status")).getByText("Cargando planes")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Planes disponibles" }).getAttribute("aria-busy")).toBe("true");
    expect(container.querySelectorAll("article")).toHaveLength(0);
    expect(texto(container)).not.toContain("No pudimos mostrar los planes");
  });

  it("C12 · error de lectura", () => {
    const { container } = dibujar({ error: CONEXION, onReintentar: vi.fn() });
    const alerta = screen.getByRole("alert");
    expect(alerta.textContent).toContain("No pudimos mostrar los planes");
    expect(alerta.textContent).toContain(CONEXION);
    const boton = screen.getByRole("button", { name: "Reintentar" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
    expect(container.querySelectorAll("article")).toHaveLength(0);
  });

  it("C13 · reintento en vuelo, error y reset", async () => {
    const user = userEvent.setup();
    const c = controlada<void>();
    const onReintentar = vi.fn(() => c.promesa);
    dibujar({ error: CONEXION, onReintentar });

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    const enVuelo = await screen.findByRole("button", { name: "Reintentando…" });
    expect((enVuelo as HTMLButtonElement).disabled).toBe(true);
    expect(enVuelo.getAttribute("aria-busy")).toBe("true");
    await user.click(enVuelo);
    expect(onReintentar).toHaveBeenCalledTimes(1);

    c.rechazar(new Error("Sigue sin conexión."));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Sigue sin conexión."));
    const vuelta = screen.getByRole("button", { name: "Reintentar" }) as HTMLButtonElement;
    expect(vuelta.disabled).toBe(false);
  });

  it("C14 · sin planes visibles", () => {
    const { container } = dibujar({ planes: [oculto()] });
    const t = texto(container);
    expect(t).toContain("No hay planes publicados en este momento");
    expect(t).toContain("Si necesitas una cotización para tu empresa, contáctanos y te respondemos por correo.");
    expect(screen.getByRole("link", { name: "Contactar" }).getAttribute("href")).toBe("mailto:soporte@prueba.test");
    expect(container.querySelectorAll("article")).toHaveLength(0);
  });

  it("C15 · precio como texto", () => {
    const a = render(<TarjetaPlan plan={{ ...profesional(), precioMensual: "0049000" }} hrefCrearCuenta="/crear-cuenta" hrefContacto="/crear-cuenta" />);
    expect(texto(a.container)).toContain("$49.000");
    a.unmount();
    const b = render(<TarjetaPlan plan={{ ...inicial(), precioMensual: "  " }} hrefCrearCuenta="/crear-cuenta" hrefContacto="/crear-cuenta" />);
    expect(texto(b.container)).toContain("A convenir");
  });
});
