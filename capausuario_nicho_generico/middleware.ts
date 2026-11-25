import { NextResponse, type NextRequest } from "next/server";

/** Rutas de la app: sin cookie de sesión se vuelve a la portada. La validez real la comprueba la API. */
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
  matcher: ["/dashboard/:path*", "/nuevo/:path*", "/trabajos/:path*", "/historial/:path*", "/configuracion/:path*"],
};
