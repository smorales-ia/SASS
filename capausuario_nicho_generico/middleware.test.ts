/**
 * RF-35 · C9, C11 y C12 (genérico): el `matcher` protege solo lo que debe y, sin sesión, se va a `/entrar?volver=<ruta>`.
 * El nombre de la cookie sale de `pack.id` (no escrito a mano), para que valga en el nicho que copia `nuevo-nicho.mjs`.
 */
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { sessionCookieName } from "@capabase/core";
import { config, middleware } from "./middleware";
import { pack } from "./lib/pack";

const url = (ruta: string) => `http://localhost${ruta}`;
const intercepta = (ruta: string) => unstable_doesMiddlewareMatch({ config, url: url(ruta) });

describe("RF-35 · middleware del nicho genérico", () => {
  it("C9 · matcher del genérico", () => {
    const protegidas = [
      "/bienvenida", "/avisos", "/configuracion/perfil", "/configuracion/plan", "/dashboard", "/plantillas", "/historial", "/trabajos/abc",
    ];
    const publicas = [
      "/", "/entrar", "/crear-cuenta", "/acceso/olvide", "/acceso/invitacion", "/precios", "/plataforma", "/plataforma/empresas",
      "/api/health",
    ];
    for (const r of protegidas) expect(intercepta(r), `debe interceptar ${r}`).toBe(true);
    for (const r of publicas) expect(intercepta(r), `no debe interceptar ${r}`).toBe(false);
  });

  it("C11 · sin sesión va a entrar con volver", () => {
    const sin = middleware(new NextRequest(url("/avisos")));
    expect(sin.status).toBe(307);
    const destino = new URL(sin.headers.get("location") ?? "");
    expect(destino.pathname).toBe("/entrar");
    expect(destino.searchParams.get("volver")).toBe("/avisos");

    const con = middleware(
      new NextRequest(url("/avisos"), { headers: { cookie: `${sessionCookieName(pack.id)}=prueba` } }),
    );
    expect(con.status).not.toBe(307);
    expect(con.headers.get("location")).toBeNull();
    expect(con.headers.get("x-middleware-next")).toBe("1");
  });

  it("C12 · volver conserva la consulta", () => {
    const res = middleware(new NextRequest(url("/configuracion/plan?pago=confirmando")));
    expect(res.status).toBe(307);
    const destino = new URL(res.headers.get("location") ?? "");
    expect(destino.pathname).toBe("/entrar");
    expect(destino.searchParams.get("volver")).toBe("/configuracion/plan?pago=confirmando");
    expect([...destino.searchParams.keys()]).toEqual(["volver"]);
  });
});
