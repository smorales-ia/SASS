// @vitest-environment jsdom
/**
 * RF-36 · contenedores de acceso con el SDK y `next/navigation` simulados (C10 a C14, C17 a C24 y C26 a C30).
 * Sin red. Datos inventados.
 */
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: {
      login: vi.fn(),
      register: vi.fn(),
      trialDays: vi.fn(),
      verifyEmail: vi.fn(),
      resendVerification: vi.fn(),
      forgotPassword: vi.fn(),
      resetPassword: vi.fn(),
      invitation: vi.fn(),
      acceptInvitation: vi.fn(),
      loginTotp: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaCrearCuenta, PaginaEntrar, PaginaInvitacion, PaginaOlvide, PaginaRestablecer, PaginaVerificar } from "./paginas";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const valores = { productName: "Producto Prueba", hrefInicio: "/inicio-prueba" };
const VENCIDO = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const INVITACION = { empresa: "Empresa Prueba", invitador: "Ana Prueba", rol: "editor", email: "beto@prueba.test" };

function controlada<T>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, no) => {
    resolver = ok;
    rechazar = no;
  });
  return { promesa, resolver, rechazar };
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  replace.mockReset();
  mock.trialDays.mockResolvedValue(0);
});
afterEach(() => cleanup());

async function entrarCon(u: ReturnType<typeof userEvent.setup>) {
  await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
  await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
  await u.click(screen.getByRole("button", { name: "Entrar" }));
}

async function crearCon(u: ReturnType<typeof userEvent.setup>) {
  await u.type(screen.getByLabelText("Nombre de la empresa"), " Empresa Prueba ");
  await u.type(screen.getByLabelText("Tu nombre"), "Ana Prueba");
  await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
  await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
  await u.click(screen.getByRole("button", { name: "Crear cuenta" }));
}

describe("RF-36 · contenedores de acceso", () => {
  it("C10 · entrar lleva al inicio del nicho", async () => {
    mock.login.mockResolvedValue({});
    render(<PaginaEntrar {...valores} />);
    expect(screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" }).getAttribute("href")).toBe("/acceso/olvide");
    expect(screen.getByRole("link", { name: "Crear una cuenta" }).getAttribute("href")).toBe("/crear-cuenta");
    await entrarCon(userEvent.setup());
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(mock.login).toHaveBeenCalledTimes(1);
    expect(mock.login).toHaveBeenCalledWith("ana@prueba.test", "clave-prueba-1");
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
  });

  it("C11 · entrar vuelve a la ruta pedida", async () => {
    mock.login.mockResolvedValue({});
    const a = render(<PaginaEntrar {...valores} volver="/configuracion/plan?pago=confirmando" />);
    await entrarCon(userEvent.setup());
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/configuracion/plan?pago=confirmando");
    a.unmount();
    replace.mockReset();

    render(<PaginaEntrar {...valores} volver="https://otro.test/x" />);
    await entrarCon(userEvent.setup());
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
  });

  it("C12 · error de entrar tal como viene", async () => {
    const casos = [new ApiError(401, "El correo o la contraseña no coinciden"), new ApiError(429, "Demasiados intentos. Espera unos minutos y vuelve a intentar.")];
    for (const e of casos) {
      mock.login.mockRejectedValue(e);
      const vista = render(<PaginaEntrar {...valores} />);
      await entrarCon(userEvent.setup());
      const alerta = await screen.findByRole("alert");
      expect(alerta.textContent).toContain(e.message);
      expect(replace).not.toHaveBeenCalled();
      const boton = screen.getByRole("button", { name: "Entrar" }) as HTMLButtonElement;
      expect(boton.disabled).toBe(false);
      vista.unmount();
    }
  });

  it("C13 · crear cuenta con cuatro campos y sin casilla", async () => {
    mock.trialDays.mockResolvedValue(0);
    render(<PaginaCrearCuenta {...valores} />);
    expect(screen.getByText("Crea tu cuenta en Producto Prueba")).toBeTruthy();
    for (const etiqueta of ["Nombre de la empresa", "Tu nombre", "Correo", "Contraseña"]) {
      expect(screen.getByLabelText(etiqueta), etiqueta).toBeTruthy();
    }
    expect(screen.getByText("Mínimo 8 caracteres")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/entrar");
    await waitFor(() => expect(mock.trialDays).toHaveBeenCalled());
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByText(/términos/)).toBeNull();
    expect(screen.queryByText(/política de privacidad/)).toBeNull();
  });

  it("C14 · línea de días de prueba", async () => {
    const linea = "Incluye 14 días de prueba con todas las funciones. No pedimos tarjeta.";
    const c = controlada<number>();
    mock.trialDays.mockReturnValue(c.promesa);
    const a = render(<PaginaCrearCuenta {...valores} />);
    expect(screen.queryByText(/días de prueba/)).toBeNull();
    c.resolver(14);
    expect(await screen.findByText(linea)).toBeTruthy();
    expect(mock.trialDays).toHaveBeenCalledTimes(1);
    a.unmount();

    mock.trialDays.mockReset();
    mock.trialDays.mockResolvedValue(0);
    const b = render(<PaginaCrearCuenta {...valores} />);
    await waitFor(() => expect(mock.trialDays).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/días de prueba/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect((screen.getByRole("button", { name: "Crear cuenta" }) as HTMLButtonElement).disabled).toBe(false);
    b.unmount();

    mock.trialDays.mockReset();
    mock.trialDays.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    render(<PaginaCrearCuenta {...valores} />);
    await waitFor(() => expect(mock.trialDays).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(screen.queryByText(/días de prueba/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect((screen.getByRole("button", { name: "Crear cuenta" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("C17 · crear cuenta abre la sesión y va al inicio", async () => {
    mock.register.mockResolvedValue({});
    render(<PaginaCrearCuenta {...valores} />);
    await crearCon(userEvent.setup());
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(mock.register).toHaveBeenCalledTimes(1);
    expect(mock.register.mock.calls[0][0]).toStrictEqual({
      orgName: "Empresa Prueba",
      name: "Ana Prueba",
      email: "ana@prueba.test",
      password: "clave-prueba-1",
    });
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
  });

  it("C18 · error de crear cuenta tal como viene", async () => {
    const casos = [new ApiError(409, "Ya existe una cuenta con ese correo"), new ApiError(403, "El registro está cerrado. Pide una invitación a tu administrador.")];
    for (const e of casos) {
      mock.register.mockRejectedValue(e);
      const vista = render(<PaginaCrearCuenta {...valores} />);
      await crearCon(userEvent.setup());
      const alerta = await screen.findByRole("alert");
      expect(alerta.textContent).toContain(e.message);
      expect(replace).not.toHaveBeenCalled();
      vista.unmount();
    }
  });

  it("C19 · confirma el correo una sola vez", async () => {
    const c = controlada<{ ok: true }>();
    mock.verifyEmail.mockReturnValue(c.promesa);
    render(
      <StrictMode>
        <PaginaVerificar {...valores} token="tok-ok" />
      </StrictMode>,
    );
    expect(screen.getByText("Confirmando tu correo…")).toBeTruthy();
    c.resolver({ ok: true });
    expect(await screen.findByText("Tu correo quedó confirmado")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ir al inicio" }).getAttribute("href")).toBe("/inicio-prueba");
    expect(mock.verifyEmail).toHaveBeenCalledTimes(1);
    expect(mock.verifyEmail).toHaveBeenCalledWith("tok-ok");
  });

  it("C20 · enlace de confirmación vencido", async () => {
    mock.verifyEmail.mockRejectedValue(new ApiError(410, VENCIDO));
    render(<PaginaVerificar {...valores} token="tok-ok" />);
    expect(await screen.findByText(/Este enlace venció o ya se usó/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enviar un enlace nuevo" })).toBeTruthy();
  });

  it("C21 · pedir otro enlace de confirmación", async () => {
    mock.verifyEmail.mockRejectedValue(new ApiError(410, VENCIDO));
    const c = controlada<{ ok: true }>();
    mock.resendVerification.mockReturnValue(c.promesa);
    render(<PaginaVerificar {...valores} token="tok-ok" />);
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "Enviar un enlace nuevo" }));
    const enVuelo = (await screen.findByRole("button", { name: "Enviando…" })) as HTMLButtonElement;
    expect(enVuelo.disabled).toBe(true);
    c.resolver({ ok: true });
    expect(await screen.findByText("Te enviamos un enlace nuevo. Revisa también la carpeta de spam.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enviar otro enlace" })).toBeTruthy();
    cleanup();

    mock.resendVerification.mockReset();
    mock.resendVerification.mockRejectedValue(new ApiError(401, "Tu sesión terminó. Vuelve a entrar."));
    render(<PaginaVerificar {...valores} token="tok-ok" />);
    await u.click(await screen.findByRole("button", { name: "Enviar un enlace nuevo" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Tu sesión terminó. Vuelve a entrar.");
  });

  it("C22 · error que no es 410 no se disfraza de vencido", async () => {
    mock.verifyEmail.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    render(<PaginaVerificar {...valores} token="tok-ok" />);
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(SIN_CONEXION);
    expect(screen.queryByText("Tu correo quedó confirmado")).toBeNull();
    expect(screen.queryByText(/Este enlace venció o ya se usó/)).toBeNull();
  });

  it("C23 · pedir enlace responde siempre lo mismo", async () => {
    mock.forgotPassword.mockResolvedValue({ ok: true, mensaje: "x" });
    render(<PaginaOlvide {...valores} />);
    const u = userEvent.setup();
    expect(screen.getAllByText("¿Olvidaste tu contraseña?").length).toBeGreaterThan(0);
    await u.click(screen.getByRole("button", { name: "Enviar enlace" }));
    expect(screen.getByText("Escribe el correo de tu cuenta.")).toBeTruthy();
    expect(mock.forgotPassword).not.toHaveBeenCalled();
    await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
    await u.click(screen.getByRole("button", { name: "Enviar enlace" }));
    expect(await screen.findByText("Revisa tu correo")).toBeTruthy();
    expect(mock.forgotPassword).toHaveBeenCalledTimes(1);
    expect(mock.forgotPassword).toHaveBeenCalledWith("ana@prueba.test");
    expect(screen.getByText("Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Volver a entrar" }).getAttribute("href")).toBe("/entrar");
  });

  it("C24 · error al pedir enlace", async () => {
    mock.forgotPassword.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    render(<PaginaOlvide {...valores} />);
    const u = userEvent.setup();
    await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
    await u.click(screen.getByRole("button", { name: "Enviar enlace" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(SIN_CONEXION);
    expect(screen.getByRole("button", { name: "Enviar enlace" })).toBeTruthy();
    expect(screen.queryByText("Revisa tu correo")).toBeNull();
  });

  it("C26 · contraseña nueva guardada", async () => {
    mock.resetPassword.mockResolvedValue({ ok: true });
    render(<PaginaRestablecer {...valores} token="tok-reset" />);
    const u = userEvent.setup();
    await u.type(screen.getByLabelText("Contraseña nueva"), "clave-prueba-1");
    await u.type(screen.getByLabelText("Repite la contraseña"), "clave-prueba-1");
    await u.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(await screen.findByText("Tu contraseña cambió")).toBeTruthy();
    expect(mock.resetPassword).toHaveBeenCalledTimes(1);
    expect(mock.resetPassword).toHaveBeenCalledWith("tok-reset", "clave-prueba-1");
    expect(screen.getByText("Cerramos tus demás sesiones.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/entrar");
    expect(replace).not.toHaveBeenCalled();
  });

  it("C27 · enlace de restablecer vencido", async () => {
    const u = userEvent.setup();
    const llenar = async () => {
      await u.type(screen.getByLabelText("Contraseña nueva"), "clave-prueba-1");
      await u.type(screen.getByLabelText("Repite la contraseña"), "clave-prueba-1");
      await u.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    };
    mock.resetPassword.mockRejectedValue(new ApiError(410, VENCIDO));
    const a = render(<PaginaRestablecer {...valores} token="tok-reset" />);
    await llenar();
    expect(await screen.findByText(/Este enlace venció o ya se usó/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Pedir un enlace nuevo" }).getAttribute("href")).toBe("/acceso/olvide");
    a.unmount();

    const corta = "La contraseña debe tener al menos 8 caracteres";
    mock.resetPassword.mockReset();
    mock.resetPassword.mockRejectedValue(new ApiError(400, corta));
    render(<PaginaRestablecer {...valores} token="tok-reset" />);
    await llenar();
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(corta);
    expect(screen.getByRole("button", { name: "Guardar contraseña" })).toBeTruthy();
  });

  it("C28 · muestra la invitación", async () => {
    const c = controlada<typeof INVITACION>();
    mock.invitation.mockReturnValue(c.promesa);
    render(<PaginaInvitacion {...valores} token="tok-inv" />);
    expect(screen.queryByRole("button", { name: "Aceptar invitación" })).toBeNull();
    c.resolver(INVITACION);
    expect(await screen.findByText("Ana Prueba te invitó a Empresa Prueba")).toBeTruthy();
    expect(screen.getByText("Editor")).toBeTruthy();
    expect(screen.getByText("Crea y revisa trabajos.")).toBeTruthy();
    const correo = screen.getByLabelText("Correo") as HTMLInputElement;
    expect(correo.readOnly).toBe(true);
    expect(correo.value).toBe("beto@prueba.test");
    expect(screen.getByText("La invitación es para este correo.")).toBeTruthy();
    expect(mock.invitation).toHaveBeenCalledWith("tok-inv");
  });

  it("C29 · aceptar la invitación abre la sesión", async () => {
    mock.invitation.mockResolvedValue(INVITACION);
    mock.acceptInvitation.mockResolvedValue({});
    render(<PaginaInvitacion {...valores} token="tok-inv" />);
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "Aceptar invitación" }));
    expect(screen.getByText("Escribe tu nombre.")).toBeTruthy();
    expect(mock.acceptInvitation).not.toHaveBeenCalled();
    await u.type(screen.getByLabelText("Tu nombre"), "Beto Prueba");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-2");
    await u.click(screen.getByRole("button", { name: "Aceptar invitación" }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(mock.acceptInvitation).toHaveBeenCalledTimes(1);
    expect(mock.acceptInvitation).toHaveBeenCalledWith("tok-inv", { name: "Beto Prueba", password: "clave-prueba-2" });
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
  });

  it("C30 · invitación vencida o correo con cuenta", async () => {
    const texto = "Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.";
    mock.invitation.mockRejectedValue(new ApiError(410, texto));
    const a = render(<PaginaInvitacion {...valores} token="tok-inv" />);
    expect(await screen.findByText(/Esta invitación venció o fue anulada/)).toBeTruthy();
    expect(screen.getByText("Pide a quien te invitó que la envíe de nuevo.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aceptar invitación" })).toBeNull();
    a.unmount();

    const llenar = async (u: ReturnType<typeof userEvent.setup>) => {
      await u.type(await screen.findByLabelText("Tu nombre"), "Beto Prueba");
      await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-2");
      await u.click(screen.getByRole("button", { name: "Aceptar invitación" }));
    };
    mock.invitation.mockReset();
    mock.invitation.mockResolvedValue(INVITACION);
    mock.acceptInvitation.mockRejectedValue(new ApiError(410, texto));
    const b = render(<PaginaInvitacion {...valores} token="tok-inv" />);
    await llenar(userEvent.setup());
    expect(await screen.findByText(/Esta invitación venció o fue anulada/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aceptar invitación" })).toBeNull();
    b.unmount();

    mock.acceptInvitation.mockReset();
    mock.acceptInvitation.mockRejectedValue(new ApiError(409, "Ya existe una cuenta con ese correo"));
    render(<PaginaInvitacion {...valores} token="tok-inv" />);
    await llenar(userEvent.setup());
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Ya existe una cuenta con ese correo");
  });

  it("C31 · el botón sigue en vuelo tras un éxito que navega", async () => {
    const enVuelo = async (nombre: string, gerundio: string) => {
      const boton = screen.getByRole("button", { name: gerundio }) as HTMLButtonElement;
      expect(boton.disabled, nombre).toBe(true);
      expect(boton.getAttribute("aria-busy"), nombre).toBe("true");
    };

    // entrar
    const e = controlada<object>();
    mock.login.mockReturnValue(e.promesa);
    const a = render(<PaginaEntrar {...valores} />);
    await entrarCon(userEvent.setup());
    await enVuelo("entrar pendiente", "Entrando…");
    await act(async () => e.resolver({}));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
    await enVuelo("entrar tras éxito", "Entrando…");
    expect(mock.login).toHaveBeenCalledTimes(1);
    a.unmount();
    replace.mockReset();

    // crear cuenta
    const r = controlada<object>();
    mock.register.mockReturnValue(r.promesa);
    const b = render(<PaginaCrearCuenta {...valores} />);
    await crearCon(userEvent.setup());
    await enVuelo("crear pendiente", "Creando cuenta…");
    await act(async () => r.resolver({}));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
    await enVuelo("crear tras éxito", "Creando cuenta…");
    expect(mock.register).toHaveBeenCalledTimes(1);
    b.unmount();
    replace.mockReset();

    // aceptar invitación
    const i = controlada<object>();
    mock.invitation.mockResolvedValue(INVITACION);
    mock.acceptInvitation.mockReturnValue(i.promesa);
    render(<PaginaInvitacion {...valores} token="tok-inv" />);
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText("Tu nombre"), "Beto Prueba");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-2");
    await u.click(screen.getByRole("button", { name: "Aceptar invitación" }));
    await enVuelo("invitación pendiente", "Aceptando…");
    await act(async () => i.resolver({}));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
    await enVuelo("invitación tras éxito", "Aceptando…");
    expect(mock.acceptInvitation).toHaveBeenCalledTimes(1);
  });
});

describe("RF-52 · cierre por inactividad", () => {
  const AVISO = "Tu sesión se cerró por inactividad.";
  const conMotivo = (motivo: string): Record<string, string> => ({ motivo });

  it("C13 · aviso de cierre por inactividad", async () => {
    mock.login.mockResolvedValue({});
    const a = render(<PaginaEntrar {...valores} volver="/operaciones/abc" {...conMotivo("inactividad")} />);
    const aviso = screen.getByText(AVISO);
    expect(aviso.closest('[role="status"]')).not.toBeNull();
    const antesDelFormulario = aviso.compareDocumentPosition(screen.getByLabelText("Correo")) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(antesDelFormulario).toBeTruthy();
    await entrarCon(userEvent.setup());
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/operaciones/abc");
    a.unmount();

    const b = render(<PaginaEntrar {...valores} />);
    expect(screen.getByLabelText("Correo")).toBeTruthy();
    expect(screen.queryByText(AVISO)).toBeNull();
    b.unmount();

    render(<PaginaEntrar {...valores} {...conMotivo("otro")} />);
    expect(screen.getByLabelText("Correo")).toBeTruthy();
    expect(screen.queryByText(AVISO)).toBeNull();
  });
});

describe("RF-51 · segundo factor al entrar", () => {
  const ERRADO = "El código no es válido. Revisa tu app de autenticación y vuelve a intentar.";
  const SECRETO = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
  const CODIGOS = Array.from({ length: 10 }, (_, i) => `AAAA-BBBB-CCCC-DDD${"ABCDEFGHIJ"[i]}`);

  async function alPasoDelCodigo() {
    mock.login.mockResolvedValue({ segundoFactor: "codigo", challenge: "ch_1" });
    const u = userEvent.setup();
    render(<PaginaEntrar {...valores} />);
    await entrarCon(u);
    await screen.findByText("Código de tu app de autenticación");
    return u;
  }

  it("C26 · paso del código al entrar", async () => {
    const paso = controlada<object>();
    mock.loginTotp.mockReturnValue(paso.promesa);
    const u = await alPasoDelCodigo();
    expect(replace).not.toHaveBeenCalled();
    await u.type(screen.getByLabelText("Código de 6 dígitos"), "123456");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    expect((screen.getByRole("button", { name: "Verificando…" }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => paso.resolver({ user: {}, org: {} }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith("/inicio-prueba");
    expect(mock.loginTotp).toHaveBeenCalledTimes(1);
    expect(mock.loginTotp).toHaveBeenCalledWith("ch_1", "123456");
    cleanup();

    const v = await alPasoDelCodigo();
    await v.click(screen.getByText("Usar un código de respaldo"));
    expect(screen.getByLabelText("Código de respaldo")).toBeTruthy();
  });

  it("C27 · código errado al entrar", async () => {
    mock.loginTotp.mockRejectedValue(new ApiError(401, ERRADO));
    const u = await alPasoDelCodigo();
    await u.type(screen.getByLabelText("Código de 6 dígitos"), "123456");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    expect((await screen.findByRole("alert")).textContent).toContain(ERRADO);
    expect((screen.getByRole("button", { name: "Entrar" }) as HTMLButtonElement).disabled).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it("C28 · inscribir al entrar", async () => {
    mock.login.mockResolvedValue({
      segundoFactor: "inscribir",
      challenge: "ch_2",
      secret: SECRETO,
      otpauth: `otpauth://totp/Prueba:editor%40prueba.test?secret=${SECRETO}&issuer=Prueba`,
    });
    mock.loginTotp.mockResolvedValue({ user: {}, org: {}, backupCodes: CODIGOS });
    const u = userEvent.setup();
    render(<PaginaEntrar {...valores} />);
    await entrarCon(u);
    expect(await screen.findByText("Escanea el código con tu app de autenticación. Si no puedes escanearlo, escribe la clave a mano.")).toBeTruthy();
    expect(document.body.textContent).toContain("JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP");
    await u.type(screen.getByLabelText("Primer código de tu app"), "123456");
    await u.click(screen.getByRole("button", { name: "Confirmar" }));
    const lista = await screen.findByRole("list", { name: "Códigos de respaldo" });
    for (const c of CODIGOS) expect(lista.textContent).toContain(c);
    expect(mock.loginTotp).toHaveBeenCalledTimes(1);
    expect(mock.loginTotp).toHaveBeenCalledWith("ch_2", "123456");
    expect(screen.getByText("Guárdalos en un lugar seguro: cada uno sirve una vez.")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
    await u.click(screen.getByText("Ya los guardé, continuar"));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/inicio-prueba"));
    expect(replace).toHaveBeenCalledTimes(1);
  });
});
