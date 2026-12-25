import { NextResponse, type NextRequest } from "next/server";
import { sessionCookieName } from "@capabase/core";

/** Debe coincidir con `pack.id` de lib/pack.ts (cada SaaS tiene su propia cookie). */
const COOKIE = sessionCookieName("juridico");

/**
 * Sin cookie de sesión, cualquier pantalla de la app va a `/entrar?volver=<ruta pedida>` (camino y consulta), para
 * volver allí tras entrar. La API valida la sesión por su cuenta.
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

export const config = {
  // Todo menos la portada (/), las públicas (entrar, crear-cuenta, acceso, precios, contacto, terminos, privacidad,
  // seguimiento por enlace), la consola /plataforma (otra sesión), la API, los recursos de Next y los archivos estáticos
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|(?:entrar|crear-cuenta|acceso|precios|contacto|terminos|privacidad|plataforma|seguimiento)(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|woff2?)$).+)",
  ],
};
