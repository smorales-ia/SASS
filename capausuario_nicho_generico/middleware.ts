import { NextResponse, type NextRequest } from "next/server";
import { sessionCookieName } from "@capabase/core";

/** Debe coincidir con `pack.id` de lib/pack.ts (cada SaaS tiene su propia cookie). */
const COOKIE = sessionCookieName("generico");

/** Rutas de la app: sin cookie de sesión se vuelve a la portada. La validez real la comprueba la API. */
export function middleware(req: NextRequest) {
  if (!req.cookies.get(COOKIE)?.value) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/plantillas/:path*", "/nuevo/:path*", "/trabajos/:path*", "/historial/:path*", "/configuracion/:path*"],
};
