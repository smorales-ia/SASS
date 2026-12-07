/**
 * INT-1 · C7 (genérico): la matriz efectiva del `middleware.ts` (matcher más respuesta) sobre las rutas de la tanda, sin
 * cookie y con la cookie de sesión del nicho. «Pasa» = la ruta no es interceptada o la respuesta trae `x-middleware-next: 1`.
 * El nombre de la cookie sale de `pack.id`. Datos inventados.
 */
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { sessionCookieName } from "@capabase/core";
import { config, middleware } from "./middleware";
import { pack } from "./lib/pack";

const INICIO = "/dashboard";
const url = (ruta: string) => `http://localhost${ruta}`;

/** El resultado efectivo de un GET: `null` = pasa; si no, la respuesta que da el middleware. */
function efectivo(ruta: string, cookie: boolean): { status: number; location: URL | null } | null {
  if (!unstable_doesMiddlewareMatch({ config, url: url(ruta) })) return null;
  const headers: Record<string, string> = cookie ? { cookie: `${sessionCookieName(pack.id)}=prueba` } : {};
  const res = middleware(new NextRequest(url(ruta), { headers }));
  if (res.headers.get("x-middleware-next") === "1") return null;
  const location = res.headers.get("location");
  return { status: res.status, location: location ? new URL(location) : null };
}

const PUBLICAS = [
  "/",
  "/entrar",
  "/crear-cuenta",
  "/acceso/verificar",
  "/acceso/olvide",
  "/acceso/restablecer",
  "/acceso/invitacion",
  "/precios",
  "/plataforma",
  "/plataforma/entrar",
  "/plataforma/alta",
  "/plataforma/empresas/org_1",
];
const CON_SESION = [
  "/bienvenida",
  "/avisos",
  "/configuracion",
  "/configuracion/perfil",
  "/configuracion/empresa",
  "/configuracion/equipo",
  "/configuracion/seguridad",
  "/configuracion/avisos",
  "/configuracion/plan",
  "/configuracion/privacidad",
  "/configuracion/documentos",
  INICIO,
];

describe("INT-1 · permisos del nicho genérico", () => {
  it("C7 · matriz del middleware de la tanda", () => {
    for (const ruta of PUBLICAS) {
      expect(efectivo(ruta, false), `sin cookie, ${ruta} debe pasar`).toBeNull();
      expect(efectivo(ruta, true), `con cookie, ${ruta} debe pasar`).toBeNull();
    }
    for (const ruta of CON_SESION) {
      const sin = efectivo(ruta, false);
      expect(sin, `sin cookie, ${ruta} debe redirigir`).not.toBeNull();
      expect(sin?.status, ruta).toBe(307);
      expect(sin?.location?.pathname, ruta).toBe("/entrar");
      expect(sin?.location?.searchParams.get("volver"), ruta).toBe(ruta);
      expect(efectivo(ruta, true), `con cookie, ${ruta} debe pasar`).toBeNull();
    }
    const vuelta = "/configuracion/plan?pago=confirmando";
    const sinVuelta = efectivo(vuelta, false);
    expect(sinVuelta?.status).toBe(307);
    expect(sinVuelta?.location?.pathname).toBe("/entrar");
    expect(sinVuelta?.location?.searchParams.get("volver")).toBe(vuelta);
    expect(efectivo(vuelta, true)).toBeNull();
  });
});
