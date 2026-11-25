import { NextResponse, type NextRequest } from "next/server";

/** Sin cookie de sesión, cualquier pantalla de la app vuelve al ingreso. La API valida la sesión por su cuenta. */
export function middleware(req: NextRequest) {
  if (!req.cookies.get("cb_session")?.value) {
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
