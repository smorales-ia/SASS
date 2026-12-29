// @vitest-environment jsdom
/**
 * Tarea 82 · C4: `/crear-cuenta` lleva `l` al alta y al inicio con Google. SDK y `next/navigation` simulados; variables
 * de Google inventadas. Sin red.
 */
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { register: vi.fn(), trialDays: vi.fn() } };
});

import { api } from "@capabase/core/client";
import CrearCuenta from "./crear-cuenta";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const TOKEN = "tok.Prueba-123_abc";
const nicho = { productName: "Producto Prueba", hrefInicio: "/inicio" };

/** Monta la ruta, completa el formulario, pulsa «Crear cuenta» y devuelve lo que recibió `register` y el `href` de Google */
async function crearCon(searchParams: Record<string, string>) {
  const ruta = CrearCuenta as unknown as (p: Record<string, unknown>) => Promise<ReactElement>;
  render(await ruta({ ...nicho, searchParams: Promise.resolve(searchParams) }));
  const href = screen.getByRole("link", { name: "Continuar con Google" }).getAttribute("href")!;
  const u = userEvent.setup();
  await u.type(screen.getByLabelText("Nombre de la empresa"), "Empresa Prueba");
  await u.type(screen.getByLabelText("Tu nombre"), "Ana Prueba");
  await u.type(screen.getByLabelText("Correo"), "ana@prueba.test");
  await u.type(screen.getByLabelText("Contraseña"), "clave-prueba-1");
  await u.click(screen.getByRole("button", { name: "Crear cuenta" }));
  await waitFor(() => expect(mock.register).toHaveBeenCalledTimes(1));
  return { enviado: mock.register.mock.calls[0][0] as Record<string, unknown>, url: new URL(href, "http://x") };
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  mock.trialDays.mockResolvedValue(0);
  mock.register.mockResolvedValue({});
  vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("tarea 82 · /crear-cuenta y el embudo", () => {
  it("C4 · crear cuenta lleva l al alta y al inicio con Google", async () => {
    const con = await crearCon({ origen: "embudo", l: TOKEN, utm_source: "boletin" });
    expect(con.enviado).toMatchObject({ orgName: "Empresa Prueba", email: "ana@prueba.test", l: TOKEN });
    expect(con.enviado).not.toHaveProperty("origen");
    expect(con.enviado).not.toHaveProperty("utm_source");
    expect(con.url.searchParams.get("l")).toBe(TOKEN);

    cleanup();
    mock.register.mockClear();
    const sin = await crearCon({});
    expect(sin.enviado).toMatchObject({ orgName: "Empresa Prueba" });
    expect(sin.enviado).not.toHaveProperty("l");
    expect(sin.url.searchParams.has("l")).toBe(false);
  });
});
