/** Tarea 64 · RF-46 · `securityHeaders({ production })`: las cabeceras de seguridad de los nichos (función pura). */
import { describe, expect, it } from "vitest";
import { securityHeaders } from "@capabase/core";

const FIJAS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};
const PERMITIDAS = ["'self'", "'none'", "'unsafe-inline'", "data:", "blob:"];

const valores = (production: boolean) => new Map(securityHeaders({ production }).map((h) => [h.key, h.value]));
const csp = () => valores(true).get("Content-Security-Policy") ?? "";
/** Directivas de la CSP de producción: nombre → fuentes */
const directivas = () =>
  new Map(
    csp()
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter(([nombre]) => nombre)
      .map(([nombre, ...fuentes]) => [nombre, fuentes] as const),
  );

describe("RF-46 · cabeceras de seguridad", () => {
  it("C1 · cabeceras en producción", () => {
    const lista = securityHeaders({ production: true });
    expect(lista.map((h) => h.key).sort()).toEqual(["Content-Security-Policy", "Permissions-Policy", "Referrer-Policy", "Strict-Transport-Security", "X-Content-Type-Options"]);
    for (const [k, v] of Object.entries(FIJAS)) expect(valores(true).get(k), k).toBe(v);
    expect(valores(true).get("Strict-Transport-Security")).toBe("max-age=31536000");
  });

  it("C2 · sin HSTS fuera de producción", () => {
    const lista = securityHeaders({ production: false });
    expect(lista.map((h) => h.key).sort()).toEqual(["Content-Security-Policy", "Permissions-Policy", "Referrer-Policy", "X-Content-Type-Options"]);
    for (const [k, v] of Object.entries(FIJAS)) expect(valores(false).get(k), k).toBe(v);
  });

  it("C3 · CSP sin orígenes ajenos", () => {
    const d = directivas();
    expect(d.get("default-src")).toEqual(["'self'"]);
    expect(d.get("frame-ancestors")).toEqual(["'self'"]);
    for (const [nombre, fuentes] of d) for (const f of fuentes) expect(PERMITIDAS, `${nombre} ${f}`).toContain(f);
    expect(csp()).not.toContain("'unsafe-eval'");
  });

  it("C4 · visor y paso a pago no quedan bloqueados", () => {
    const d = directivas();
    expect(d.has("default-src")).toBe(true);
    expect(d.has("form-action")).toBe(false);
    expect(d.has("navigate-to")).toBe(false);
    expect(d.get("connect-src") ?? d.get("default-src")).toContain("'self'");
  });
});
