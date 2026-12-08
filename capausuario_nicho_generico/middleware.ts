import { NextResponse, type NextRequest } from "next/server";
import { sessionCookieName } from "@capabase/core";

/** Debe coincidir con `pack.id` de lib/pack.ts (cada SaaS tiene su propia cookie). */
const COOKIE = sessionCookieName("generico");

/**
 * Rutas de la app: sin cookie de sesión se va a `/entrar?volver=<ruta pedida>` (camino y consulta), para volver
 * allí tras entrar. La validez real la comprueba la API.
 */
export function middleware(req: NextRequest) {
  if (!req.cookies.get(COOKIE)?.value) {
    const url = req.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = new URLSearchParams({ volver: `${req.nextUrl.pathname}${req.nextUrl.search}` }).toString();
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

/** Públicas (fuera del matcher): `/`, `/entrar`, `/crear-cuenta`, `/acceso/*`, `/precios` y `/plataforma/**` (otra sesión). */
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/plantillas/:path*",
    "/nuevo/:path*",
    "/trabajos/:path*",
    "/historial/:path*",
    "/configuracion/:path*",
    "/bienvenida/:path*",
    "/avisos/:path*",
  ],
};
