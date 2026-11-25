import { NextResponse, type NextRequest } from "next/server";
import { sessionCookieName } from "@capabase/core";

/** Debe coincidir con `pack.id` de lib/pack.ts (cada SaaS tiene su propia cookie). */
const COOKIE = sessionCookieName("juridico");

/** Sin cookie de sesión, cualquier pantalla de la app vuelve al ingreso. La API valida la sesión por su cuenta. */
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
  // Todo menos el ingreso (/), la API, los recursos de Next y los archivos estáticos
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|woff2?)$).+)"],
};
