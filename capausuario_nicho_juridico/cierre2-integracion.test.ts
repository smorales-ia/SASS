/**
 * #64 · INT-1 · integración de la tanda «cierre 2» en el nicho jurídico (C10, C16 y C17). Sin servidor ni red. Datos
 * inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch, unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { securityHeaders } from "@capabase/core";
import { config, middleware } from "./middleware";

const url = (ruta: string) => `http://localhost${ruta}`;
const leer = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("#64 INT-1 · el nicho jurídico", () => {
  it("C10 · páginas públicas de la tanda y las que piden sesión", () => {
    const intercepta = (ruta: string) => unstable_doesMiddlewareMatch({ config, url: url(ruta) });
    for (const r of ["/", "/contacto", "/terminos", "/privacidad", "/precios", "/entrar", "/crear-cuenta", "/acceso/google"])
      expect(intercepta(r), `no debe interceptar ${r}`).toBe(false);
    for (const r of ["/inicio", "/configuracion/seguridad", "/operaciones/abc"]) expect(intercepta(r), `debe interceptar ${r}`).toBe(true);

    const res = middleware(new NextRequest(url("/configuracion/seguridad")));
    const destino = new URL(res.headers.get("location") ?? "");
    expect(destino.pathname).toBe("/entrar");
    expect(destino.searchParams.get("volver")).toBe("/configuracion/seguridad");
  });

  it("C16 · el nicho pasa los enlaces legales y la unidad", () => {
    const portada = leer("./app/page.tsx");
    for (const fuente of [portada, leer("./app/contacto/page.tsx")]) {
      expect(fuente).toContain('hrefTerminos="/terminos"');
      expect(fuente).toContain('hrefPrivacidad="/privacidad"');
    }
    expect(portada).toContain('hrefConSesion="/inicio"');
    expect(portada).toContain("jobNounPlural=");
    expect(portada).toContain("jobNoun.plural");
  });

  it("C17 · la API también lleva la CSP de los nichos", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SENTRY_DSN", "");
    vi.resetModules();
    const nextConfig = (await import("./next.config")).default;
    const { headers } = await unstable_getResponseFromNextConfig({ url: url("/api/jobs/job_x/files/fil_x"), nextConfig });
    const esperada = securityHeaders({ production: true }).find((h) => h.key === "Content-Security-Policy")!.value;
    const csp = headers.get("content-security-policy") ?? "";
    expect(csp).toBe(esperada);
    expect(csp).toContain("frame-ancestors 'self'");
    for (const no of ["sandbox", "object-src 'none'", "default-src 'none'"]) expect(csp).not.toContain(no);
  });
});
