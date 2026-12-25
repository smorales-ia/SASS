/**
 * RF-35 · C10, C11 y C12 (jurídico): el `matcher` protege solo lo que debe y, sin sesión, se va a `/entrar?volver=<ruta>`.
 * El nombre de la cookie sale de `pack.id` (no escrito a mano).
 */
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { sessionCookieName } from "@capabase/core";
import { config, middleware } from "./middleware";
import { pack } from "./lib/pack";

const url = (ruta: string) => `http://localhost${ruta}`;
const intercepta = (ruta: string) => unstable_doesMiddlewareMatch({ config, url: url(ruta) });

describe("RF-35 · middleware del nicho jurídico", () => {
  it("C10 · matcher del jurídico", () => {
    const protegidas = ["/bienvenida", "/avisos", "/configuracion/equipo", "/configuracion", "/inicio", "/operaciones/abc"];
    const publicas = [
      "/", "/entrar", "/crear-cuenta", "/acceso/restablecer", "/acceso/verificar", "/precios", "/plataforma", "/plataforma/bitacora",
      "/api/health", "/favicon.ico",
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

  it("C16 · el seguimiento por enlace es público", () => {
    // #66 RF-73: quien abre el enlace no tiene cuenta
    expect(intercepta("/seguimiento/abc"), "no debe interceptar /seguimiento/abc").toBe(false);
    for (const r of ["/operaciones/abc", "/inicio", "/seguimientos"]) expect(intercepta(r), `debe interceptar ${r}`).toBe(true);
    const publicas = ["/", "/entrar", "/crear-cuenta", "/acceso/restablecer", "/precios", "/contacto", "/terminos", "/privacidad", "/plataforma", "/api/health"];
    for (const r of publicas) expect(intercepta(r), `no debe interceptar ${r}`).toBe(false);
  });
});
