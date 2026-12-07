// @vitest-environment jsdom
/**
 * RF-36 · componentes de acceso por props (C8, C9, C14 formulario, C15, C16, C25 y C31). Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AccesoMarco, FormCrearCuenta, FormEntrar, FormOlvide, FormRestablecer, TarjetaInvitacion } from "./index";

afterEach(() => cleanup());

const LINEAS = ["Línea uno", "Línea dos", "Línea tres", "Línea cuatro"];

describe("RF-36 · componentes de acceso", () => {
  it("C8 · marco con y sin panel ni pie", () => {
    const { unmount } = render(
      <AccesoMarco productName="Producto Prueba" lineasAcceso={LINEAS} correoSoporte="soporte@prueba.test">
        <p>contenido</p>
      </AccesoMarco>,
    );
    expect(screen.getAllByText("Producto Prueba").length).toBeGreaterThan(0);
    expect(screen.getByText("Así funciona Producto Prueba")).toBeTruthy();
    expect(screen.getByText("Línea uno")).toBeTruthy();
    expect(screen.getByText("Línea dos")).toBeTruthy();
    expect(screen.getByText("Línea tres")).toBeTruthy();
    expect(screen.queryByText("Línea cuatro")).toBeNull();
    expect(screen.getByRole("link", { name: "Escríbenos" }).getAttribute("href")).toBe("mailto:soporte@prueba.test");
    unmount();

    for (const lineas of [undefined, []] as Array<string[] | undefined>) {
      const r = render(
        <AccesoMarco productName="Producto Prueba" lineasAcceso={lineas}>
          <p>contenido</p>
        </AccesoMarco>,
      );
      expect(screen.queryByText(/Así funciona/)).toBeNull();
      expect(screen.queryByText(/¿Necesitas ayuda\?/)).toBeNull();
      expect(document.querySelectorAll('a[href^="mailto:"]').length).toBe(0);
      r.unmount();
    }
  });

  it("C9 · entrar valida antes de llamar", async () => {
    const onEntrar = vi.fn().mockResolvedValue(undefined);
    const u = userEvent.setup();
    render(<FormEntrar productName="Producto Prueba" hrefOlvide="/acceso/olvide" hrefCrearCuenta="/crear-cuenta" onEntrar={onEntrar} />);
    expect(screen.getByText("Entra a Producto Prueba")).toBeTruthy();
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    expect(screen.getByText("Escribe tu correo.")).toBeTruthy();
    expect(screen.getByText("Escribe tu contraseña.")).toBeTruthy();
    await u.type(screen.getByLabelText("Correo"), "ana@");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    expect(screen.getByText("Escribe un correo válido, por ejemplo nombre@empresa.cl.")).toBeTruthy();
    expect(onEntrar).not.toHaveBeenCalled();
  });

  it("C14 · línea de prueba solo con días", () => {
    const props = { productName: "Producto Prueba", hrefEntrar: "/entrar", onCrear: vi.fn().mockResolvedValue(undefined) };
    const linea = "Incluye 14 días de prueba con todas las funciones. No pedimos tarjeta.";
    const a = render(<FormCrearCuenta {...props} diasPrueba={14} />);
    expect(screen.getByText(linea)).toBeTruthy();
    a.unmount();
    const b = render(<FormCrearCuenta {...props} diasPrueba={0} />);
    expect(screen.queryByText(/días de prueba/)).toBeNull();
    b.unmount();
    render(<FormCrearCuenta {...props} />);
    expect(screen.queryByText(/días de prueba/)).toBeNull();
  });

  it("C15 · crear cuenta valida antes de llamar", async () => {
    const onCrear = vi.fn().mockResolvedValue(undefined);
    const u = userEvent.setup();
    render(<FormCrearCuenta productName="Producto Prueba" hrefEntrar="/entrar" onCrear={onCrear} />);
    await u.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByText("Escribe el nombre de tu empresa.")).toBeTruthy();
    expect(screen.getByText("Escribe tu nombre.")).toBeTruthy();
    expect(screen.getByText("Escribe tu correo.")).toBeTruthy();
    expect(screen.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeTruthy();
    await u.type(screen.getByLabelText("Nombre de la empresa"), "Empresa Prueba");
    await u.type(screen.getByLabelText("Tu nombre"), "Ana Prueba");
    await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
    await u.type(screen.getByLabelText("Contraseña"), "1234567");
    await u.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeTruthy();
    expect(onCrear).not.toHaveBeenCalled();
  });

  it("C16 · crear cuenta entrega los datos", async () => {
    const onCrear = vi.fn().mockResolvedValue(undefined);
    const u = userEvent.setup();
    render(<FormCrearCuenta productName="Producto Prueba" hrefEntrar="/entrar" onCrear={onCrear} />);
    await u.type(screen.getByLabelText("Nombre de la empresa"), " Empresa Prueba ");
    await u.type(screen.getByLabelText("Tu nombre"), "Ana Prueba");
    await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
    await u.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(onCrear).toHaveBeenCalledTimes(1);
    expect(onCrear.mock.calls[0][0]).toStrictEqual({
      empresa: "Empresa Prueba",
      nombre: "Ana Prueba",
      email: "ana@prueba.test",
      password: "clave-prueba-1",
    });
  });

  it("C25 · restablecer valida antes de llamar", async () => {
    const onGuardar = vi.fn().mockResolvedValue(undefined);
    const u = userEvent.setup();
    render(<FormRestablecer hrefEntrar="/entrar" hrefPedirNuevo="/acceso/olvide" onGuardar={onGuardar} />);
    expect(screen.getByText("Crea una contraseña nueva")).toBeTruthy();
    await u.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(screen.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeTruthy();
    expect(screen.getByText("Repite la contraseña nueva.")).toBeTruthy();
    await u.type(screen.getByLabelText("Contraseña nueva"), "clave-prueba-1");
    await u.type(screen.getByLabelText("Repite la contraseña"), "clave-prueba-9");
    await u.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(screen.getByText("Las contraseñas no coinciden. Escríbelas de nuevo.")).toBeTruthy();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it("C31 · botón en vuelo y vuelta atrás", async () => {
    const invitacion = { empresa: "Empresa Prueba", invitador: "Ana Prueba", rol: "editor" as const, email: "beto@prueba.test" };
    const casos: Array<{ boton: string; vuelo: string; dibujar: (accion: () => Promise<void>) => { unmount: () => void }; llenar: (u: ReturnType<typeof userEvent.setup>) => Promise<void> }> = [
      {
        boton: "Entrar",
        vuelo: "Entrando…",
        dibujar: (a) => render(<FormEntrar productName="Producto Prueba" hrefOlvide="/acceso/olvide" hrefCrearCuenta="/crear-cuenta" onEntrar={a} />),
        llenar: async (u) => {
          await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
          await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
        },
      },
      {
        boton: "Crear cuenta",
        vuelo: "Creando cuenta…",
        dibujar: (a) => render(<FormCrearCuenta productName="Producto Prueba" hrefEntrar="/entrar" onCrear={a} />),
        llenar: async (u) => {
          await u.type(screen.getByLabelText("Nombre de la empresa"), "Empresa Prueba");
          await u.type(screen.getByLabelText("Tu nombre"), "Ana Prueba");
          await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
          await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
        },
      },
      {
        boton: "Enviar enlace",
        vuelo: "Enviando…",
        dibujar: (a) => render(<FormOlvide hrefEntrar="/entrar" onEnviar={a} />),
        llenar: async (u) => {
          await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
        },
      },
      {
        boton: "Guardar contraseña",
        vuelo: "Guardando…",
        dibujar: (a) => render(<FormRestablecer hrefEntrar="/entrar" hrefPedirNuevo="/acceso/olvide" onGuardar={a} />),
        llenar: async (u) => {
          await u.type(screen.getByLabelText("Contraseña nueva"), "clave-prueba-1");
          await u.type(screen.getByLabelText("Repite la contraseña"), "clave-prueba-1");
        },
      },
      {
        boton: "Aceptar invitación",
        vuelo: "Aceptando…",
        dibujar: (a) => render(<TarjetaInvitacion productName="Producto Prueba" invitacion={invitacion} estado="vigente" onAceptar={a} />),
        llenar: async (u) => {
          await u.type(screen.getByLabelText("Tu nombre"), "Beto Prueba");
          await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-2");
        },
      },
    ];

    for (const c of casos) {
      const u = userEvent.setup();
      let rechazar!: (e: Error) => void;
      const accion = vi.fn(
        () =>
          new Promise<void>((_ok, no) => {
            rechazar = no;
          }),
      );
      const vista = c.dibujar(accion);
      await c.llenar(u);
      await u.click(screen.getByRole("button", { name: c.boton }));
      const enVuelo = await screen.findByRole("button", { name: c.vuelo });
      expect((enVuelo as HTMLButtonElement).disabled, c.boton).toBe(true);
      expect(enVuelo.getAttribute("aria-busy"), c.boton).toBe("true");
      expect(accion, c.boton).toHaveBeenCalledTimes(1);

      rechazar(new Error("Fallo de prueba"));
      const vuelta = await screen.findByRole("button", { name: c.boton });
      expect((vuelta as HTMLButtonElement).disabled, c.boton).toBe(false);
      await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Fallo de prueba"));
      vista.unmount();
    }
  });
});
