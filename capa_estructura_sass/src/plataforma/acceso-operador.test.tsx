// @vitest-environment jsdom
/**
 * RF-41 · entrar y alta del operador (C21 a C24), con `next/navigation`, `sonner` y el SDK simulados. Sin red ni base
 * real. Datos inventados. «En vuelo» = la promesa sigue pendiente hasta que la prueba la resuelve.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { push, replace, busqueda, toast } = vi.hoisted(() => {
  const router = vi.fn();
  return {
    push: router,
    replace: router,
    busqueda: { actual: "" },
    toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/plataforma/alta",
  useSearchParams: () => new URLSearchParams(busqueda.actual),
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("sonner", () => ({ toast, Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: {
      pack: vi.fn(),
      plataforma: { me: vi.fn(), setupInfo: vi.fn(), completeSetup: vi.fn(), login: vi.fn(), verifyCode: vi.fn(), logout: vi.fn() },
    },
  };
});

import { api } from "@capabase/core/client";
import { AltaOperador } from "./alta-operador";
import { ContenedorPlataforma } from "./contenedor";
import { EntrarOperador } from "./entrar-operador";

const sdk = api as unknown as { pack: ReturnType<typeof vi.fn>; plataforma: Record<string, ReturnType<typeof vi.fn>> };

const OTPAUTH =
  "otpauth://totp/Producto%20Prueba:olga%40prueba.test?secret=JBSWY3DPEHPK3PXP&issuer=Producto%20Prueba&algorithm=SHA1&digits=6&period=30";
const CODIGOS = Array.from({ length: 8 }, (_, i) => `AAAA-BBBB-CCCC-DDD${i + 1}`);

function controlada<T = void>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, mal) => {
    resolver = ok;
    rechazar = mal;
  });
  return { promesa, resolver, rechazar };
}

const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const boton = (nombre: string | RegExp) => screen.getByRole("button", { name: nombre });

beforeEach(() => {
  push.mockReset();
  busqueda.actual = "";
  sdk.pack.mockReset().mockResolvedValue({ branding: { productName: "Producto Prueba" } });
  for (const f of Object.values(sdk.plataforma)) f.mockReset();
});
afterEach(() => cleanup());

describe("RF-41 · entrar del operador", () => {
  it("C21 · entrar, paso 1", async () => {
    const u = userEvent.setup();
    const enVuelo = controlada();
    const onEntrar = vi.fn(() => enVuelo.promesa);
    render(<EntrarOperador productName="Producto Prueba" onEntrar={onEntrar} onVerificar={vi.fn()} />);

    expect(texto()).toContain("Entrar a la plataforma");
    expect(texto()).toContain("Usa tu correo de operador.");
    expect(texto()).toContain("Acceso exclusivo para el equipo que opera Producto Prueba.");

    await u.type(screen.getByLabelText("Correo"), "olga@prueba.test");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
    await u.click(boton("Continuar"));

    expect(onEntrar).toHaveBeenCalledTimes(1);
    expect(onEntrar).toHaveBeenCalledWith({ email: "olga@prueba.test", password: "clave-prueba-1" });
    const enCurso = boton("Verificando…");
    expect((enCurso as HTMLButtonElement).disabled).toBe(true);
    expect(enCurso.getAttribute("aria-busy")).toBe("true");

    enVuelo.rechazar(new Error("El correo o la contraseña no coinciden"));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("El correo o la contraseña no coinciden");
    const volver = boton("Continuar");
    expect((volver as HTMLButtonElement).disabled).toBe(false);
  });

  it("C22 · entrar, paso 2 con app o respaldo", async () => {
    const u = userEvent.setup();
    const onEntrar = vi.fn(async () => {});
    const onVerificar = vi.fn(async () => {});
    render(<EntrarOperador productName="Producto Prueba" onEntrar={onEntrar} onVerificar={onVerificar} />);

    await u.type(screen.getByLabelText("Correo"), "olga@prueba.test");
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
    await u.click(boton("Continuar"));

    await waitFor(() => expect(texto()).toContain("Código de tu app de autenticación"));
    expect(texto()).toContain("Abre tu app de autenticación y escribe el código de 6 dígitos para olga@prueba.test.");
    const campo = document.querySelector("input[inputmode='numeric']") as HTMLInputElement | null;
    expect(campo).not.toBeNull();
    expect(campo!.getAttribute("autocomplete")).toBe("one-time-code");
    expect(campo!.getAttribute("maxlength")).toBe("6");
    expect(texto()).toContain("Volver al correo y contraseña");

    await u.click(boton("Usar un código de respaldo"));
    expect(texto()).toContain("Código de respaldo");
    expect(texto()).toContain("Escribe uno de los códigos de respaldo que guardaste al crear tu cuenta. Cada código sirve una vez.");

    await u.click(boton("Usar el código de tu app de autenticación"));
    await u.type(document.querySelector("input[inputmode='numeric']") as HTMLInputElement, "123456");
    await u.click(boton("Entrar"));

    expect(onVerificar).toHaveBeenCalledTimes(1);
    expect(onVerificar).toHaveBeenCalledWith({ codigo: "123456", tipo: "app" });
    expect(document.body.innerHTML).not.toContain("input-otp");
  });
});

describe("RF-41 · alta del operador", () => {
  const montar = (extra: Record<string, unknown> = {}) =>
    render(<AltaOperador productName="Producto Prueba" email="olga@prueba.test" claveSecreta="JBSWY3DPEHPK3PXP" otpauth={OTPAUTH} onConfirmar={vi.fn(async () => {})} {...(extra as object)} />);

  it("C23 · alta, formulario", async () => {
    const u = userEvent.setup();
    const enVuelo = controlada();
    const onConfirmar = vi.fn(() => enVuelo.promesa);
    render(<AltaOperador productName="Producto Prueba" email="olga@prueba.test" claveSecreta="JBSWY3DPEHPK3PXP" otpauth={OTPAUTH} onConfirmar={onConfirmar} />);

    expect(texto()).toContain("Crea tu cuenta de operador");
    expect(texto()).toContain("olga@prueba.test");
    expect(texto()).toContain("Configura tu app de autenticación");
    const qr = screen.getByRole("img", { name: "Código QR para configurar tu app de autenticación" });
    expect(qr.querySelector("svg")).not.toBeNull();
    expect(texto()).toContain("Clave");
    expect(texto()).toContain("JBSW Y3DP EHPK 3PXP");
    expect(boton("Copiar")).not.toBeNull();
    expect((boton("Confirmar y crear cuenta") as HTMLButtonElement).disabled).toBe(true);

    await u.type(screen.getByLabelText("Nombre"), "Olga Prueba");
    await u.type(screen.getByLabelText("Contraseña"), "clave12");
    expect(texto()).toContain("Faltan 1 caracteres. Usa al menos 8.");
    await u.clear(screen.getByLabelText("Contraseña"));
    await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
    await u.type(screen.getByLabelText("Primer código de tu app"), "123456");
    expect((boton("Confirmar y crear cuenta") as HTMLButtonElement).disabled).toBe(false);

    await u.click(boton("Confirmar y crear cuenta"));
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(onConfirmar).toHaveBeenCalledWith({ nombre: "Olga Prueba", password: "clave-prueba-1", codigo: "123456" });
    const enCurso = boton("Confirmando…");
    expect(enCurso.getAttribute("aria-busy")).toBe("true");

    enVuelo.rechazar(new Error("El código no es válido. Revisa tu app de autenticación y vuelve a intentar."));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("El código no es válido. Revisa tu app de autenticación y vuelve a intentar.");
  });

  it("C24 · alta, códigos de respaldo y enlace vencido", async () => {
    const u = userEvent.setup();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

    montar({ codigosRespaldo: CODIGOS });
    expect(texto()).toContain("Tus códigos de respaldo");
    expect(texto()).toContain("Guárdalos en un lugar seguro: cada uno sirve una vez.");
    const lista = screen.getByRole("list", { name: "Códigos de respaldo" });
    expect(lista.tagName).toBe("OL");
    expect(lista.querySelectorAll("li")).toHaveLength(8);
    expect(texto()).toContain("Descargar .txt");
    const enlace = screen.getByRole("link", { name: "Ya los guardé, ir a la plataforma" });
    expect(enlace.getAttribute("href")).toBe("/plataforma/entrar");

    await u.click(boton("Copiar"));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(CODIGOS.join("\n"));
    expect(await screen.findByRole("button", { name: "Copiado" })).not.toBeNull();
    cleanup();

    busqueda.actual = "";
    render(<ContenedorPlataforma pantalla={{ tipo: "alta" }} hrefInicio="/inicio-prueba" />);
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Este enlace venció o ya se usó. Pide un enlace nuevo.");
    expect(texto()).not.toContain("Confirmar y crear cuenta");
    expect(document.querySelector("form")).toBeNull();
    expect(sdk.plataforma.setupInfo).not.toHaveBeenCalled();
    expect(sdk.plataforma.me).not.toHaveBeenCalled();
  });
});
