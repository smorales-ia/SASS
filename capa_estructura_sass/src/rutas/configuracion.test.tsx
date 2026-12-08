/**
 * RF-38 · C29: cada módulo de `src/rutas/configuracion-<x>.tsx` dibuja la pantalla de su contenedor.
 * Solo compara valores exportados: no dibuja nada, sin red.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/perfil",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import * as contenedores from "../contenedores/configuracion/index";
import perfil from "./configuracion-perfil";
import empresa from "./configuracion-empresa";
import equipo from "./configuracion-equipo";
import seguridad from "./configuracion-seguridad";
import avisos from "./configuracion-avisos";
import privacidad from "./configuracion-privacidad";

describe("RF-38 · rutas de configuración del paquete", () => {
  it("C29 · las rutas de configuración dibujan su pantalla", () => {
    expect(perfil).toBe(contenedores.PaginaPerfil);
    expect(empresa).toBe(contenedores.PaginaEmpresa);
    expect(equipo).toBe(contenedores.PaginaEquipo);
    expect(seguridad).toBe(contenedores.PaginaSeguridad);
    expect(avisos).toBe(contenedores.PaginaAvisos);
    expect(privacidad).toBe(contenedores.PaginaPrivacidad);
    expect(typeof contenedores.ConfiguracionMarco).toBe("function");
    expect(typeof contenedores.AvisoSoloAdmin).toBe("function");
    for (const pantalla of [perfil, empresa, equipo, seguridad, avisos, privacidad]) {
      expect(typeof pantalla).toBe("function");
    }
  });
});
