/**
 * Tarea 64 · RF-46 · C7: `next.config.ts` del genérico entrega las cabeceras de seguridad en toda ruta. Sin servidor ni red:
 * `unstable_getResponseFromNextConfig` aplica `headers()` del config a una URL inventada.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { securityHeaders } from "@capabase/core";

const FIJAS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

async function cabecerasDe(entorno: "production" | "test", ruta: string) {
  vi.stubEnv("NODE_ENV", entorno);
  vi.stubEnv("SENTRY_DSN", "");
  vi.resetModules();
  const nextConfig = (await import("./next.config")).default;
  return (await unstable_getResponseFromNextConfig({ url: `http://localhost${ruta}`, nextConfig })).headers;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("RF-46 · cabeceras del nicho genérico", () => {
  it("C7 · genérico: mismas cabeceras que el jurídico", async () => {
    for (const ruta of ["/", "/entrar", "/inicio", "/api/health"]) {
      const cabeceras = await cabecerasDe("production", ruta);
      for (const [k, v] of Object.entries(FIJAS)) expect(cabeceras.get(k), `${ruta} ${k}`).toBe(v);
      expect(cabeceras.get("Strict-Transport-Security"), ruta).toBe("max-age=31536000");
      const esperadas = securityHeaders({ production: true });
      expect(esperadas).toHaveLength(5);
      for (const h of esperadas) expect(cabeceras.get(h.key), `${ruta} ${h.key}`).toBe(h.value);
    }
    const fuera = await cabecerasDe("test", "/");
    for (const [k, v] of Object.entries(FIJAS)) expect(fuera.get(k), k).toBe(v);
    expect(fuera.get("Content-Security-Policy")).toBeTruthy();
    expect(fuera.get("Strict-Transport-Security")).toBeNull();
  });
});
