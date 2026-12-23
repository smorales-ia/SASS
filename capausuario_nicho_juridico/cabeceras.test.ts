/**
 * Tarea 64 · RF-46 · C5 y C6: `next.config.ts` entrega las cabeceras de seguridad en toda ruta. Sin servidor ni red:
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

describe("RF-46 · cabeceras del nicho jurídico", () => {
  it("C5 · jurídico en producción: cabeceras en toda ruta", async () => {
    for (const ruta of ["/", "/entrar", "/inicio", "/configuracion/plan?pago=confirmando", "/plataforma", "/api/health"]) {
      const cabeceras = await cabecerasDe("production", ruta);
      for (const [k, v] of Object.entries(FIJAS)) expect(cabeceras.get(k), `${ruta} ${k}`).toBe(v);
      expect(cabeceras.get("Strict-Transport-Security"), ruta).toBe("max-age=31536000");
      const esperadas = securityHeaders({ production: true });
      expect(esperadas).toHaveLength(5);
      for (const h of esperadas) expect(cabeceras.get(h.key), `${ruta} ${h.key}`).toBe(h.value);
    }
  });

  it("C6 · jurídico fuera de producción: sin HSTS", async () => {
    for (const ruta of ["/", "/api/health"]) {
      const cabeceras = await cabecerasDe("test", ruta);
      for (const [k, v] of Object.entries(FIJAS)) expect(cabeceras.get(k), `${ruta} ${k}`).toBe(v);
      expect(cabeceras.get("Content-Security-Policy"), ruta).toBeTruthy();
      expect(cabeceras.get("Strict-Transport-Security"), ruta).toBeNull();
    }
  });
});
