/**
 * #64 · RF-48 · Sentry en el nicho jurídico (C15 a C18), con `@sentry/nextjs` simulado: nunca hay red. Datos inventados.
 * Los módulos nuevos se cargan por ruta calculada: así cada caso falla por sí mismo mientras no existan.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { securityHeaders } from "@capabase/core";

const sentry = vi.hoisted(() => ({ init: vi.fn(), captureException: vi.fn(), captureRequestError: vi.fn(), captureRouterTransitionStart: vi.fn() }));
vi.mock("@sentry/nextjs", () => sentry);
vi.mock("server-only", () => ({}));

const DSN = "https://clavepublicaprueba@o0.ingest.sentry.io/0";
const AQUI = path.dirname(fileURLToPath(import.meta.url));

type Contexto = { origen: string; ruta: string; metodo?: string };
const cargar = async <T>(ruta: string) => (await import(/* @vite-ignore */ path.join(AQUI, ruta))) as T;
const servidor = () => cargar<{ reportarError: (e: unknown, c: Contexto) => unknown }>("lib/errores");
const arranque = () =>
  cargar<{ register: () => unknown; onRequestError: (e: unknown, req: unknown, ctx: unknown) => unknown }>("instrumentation");
const cliente = () => cargar<{ reportarErrorPantalla: (e: unknown, pathname: string) => unknown }>("lib/errores-cliente");

/** Variables del caso, desde cero: `undefined` borra la que traiga la máquina */
function entorno(vars: Record<string, string | undefined>) {
  vi.unstubAllEnvs();
  const base = [
    "SENTRY_DSN", "RAILWAY_ENVIRONMENT_NAME", "RAILWAY_GIT_COMMIT_SHA", "NEXT_RUNTIME",
    "NEXT_PUBLIC_SENTRY_DSN", "NEXT_PUBLIC_SENTRY_AMBIENTE", "NEXT_PUBLIC_SENTRY_VERSION",
  ];
  for (const k of base) vi.stubEnv(k, vars[k]);
  vi.stubEnv("NODE_ENV", "production");
  vi.resetModules();
}

beforeEach(() => {
  for (const f of Object.values(sentry)) f.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("#64 RF-48 · Sentry en el nicho jurídico", () => {
  it("C15 · ayudante de servidor apagado sin DSN", async () => {
    const err = new Error("falla de prueba");
    const contexto = { origen: "api", metodo: "GET", ruta: "plans" };

    entorno({ SENTRY_DSN: DSN });
    await (await servidor()).reportarError(err, contexto);
    expect(sentry.captureException).toHaveBeenCalledTimes(1);
    expect(sentry.captureException).toHaveBeenCalledWith(err, { tags: contexto });

    sentry.captureException.mockClear();
    entorno({});
    await (await servidor()).reportarError(err, contexto);
    expect(sentry.captureException).not.toHaveBeenCalled();

    entorno({ SENTRY_DSN: DSN });
    sentry.captureException.mockImplementation(() => {
      throw new Error("sentry caído");
    });
    const { reportarError } = await servidor();
    expect(() => reportarError(err, contexto)).not.toThrow();
    expect(sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it("C16 · arranque de servidor en dev y production y errores de render", async () => {
    for (const ambiente of ["dev", "production"]) {
      sentry.init.mockClear();
      entorno({ NEXT_RUNTIME: "nodejs", SENTRY_DSN: DSN, RAILWAY_ENVIRONMENT_NAME: ambiente, RAILWAY_GIT_COMMIT_SHA: "abc1234" });
      await (await arranque()).register();
      expect(sentry.init, ambiente).toHaveBeenCalledTimes(1);
      expect(sentry.init.mock.calls[0]![0]).toMatchObject({ dsn: DSN, environment: ambiente, release: "abc1234", sendDefaultPii: false });
    }

    sentry.init.mockClear();
    entorno({ NEXT_RUNTIME: "nodejs", RAILWAY_ENVIRONMENT_NAME: "dev", RAILWAY_GIT_COMMIT_SHA: "abc1234" });
    await (await arranque()).register();
    expect(sentry.init).not.toHaveBeenCalled();

    entorno({ NEXT_RUNTIME: "nodejs", SENTRY_DSN: DSN, RAILWAY_ENVIRONMENT_NAME: "dev" });
    await (await arranque()).onRequestError(
      new Error("x"),
      { path: "/operaciones/abc123", method: "GET", headers: { cookie: "cb_session_juridico=tok-prueba" } },
      { routerKind: "App Router", routePath: "/operaciones/[id]", routeType: "render" },
    );
    expect(sentry.captureException).toHaveBeenCalledTimes(1);
    const opciones = sentry.captureException.mock.calls[0]![1];
    expect(opciones).toEqual({ tags: { origen: "pantalla", metodo: "GET", ruta: "/operaciones/[id]" } });
    expect(JSON.stringify(opciones)).not.toContain("tok-prueba");
    expect(JSON.stringify(opciones)).not.toContain("abc123");
  });

  it("C17 · navegador apagado sin DSN, con ambiente y ruta como patrón", async () => {
    entorno({ NEXT_PUBLIC_SENTRY_DSN: DSN, NEXT_PUBLIC_SENTRY_AMBIENTE: "dev" });
    await cargar("instrumentation-client");
    expect(sentry.init).toHaveBeenCalledTimes(1);
    expect(sentry.init.mock.calls[0]![0]).toMatchObject({ dsn: DSN, environment: "dev" });

    sentry.init.mockClear();
    entorno({ NEXT_PUBLIC_SENTRY_AMBIENTE: "dev" });
    await cargar("instrumentation-client");
    expect(sentry.init).not.toHaveBeenCalled();

    const err = new Error("falla de prueba");
    await (await cliente()).reportarErrorPantalla(err, "/operaciones/abc123/revision");
    expect(sentry.captureException).not.toHaveBeenCalled();

    entorno({ NEXT_PUBLIC_SENTRY_DSN: DSN, NEXT_PUBLIC_SENTRY_AMBIENTE: "dev" });
    await (await cliente()).reportarErrorPantalla(err, "/operaciones/abc123/revision");
    expect(sentry.captureException).toHaveBeenCalledTimes(1);
    expect(sentry.captureException).toHaveBeenCalledWith(err, { tags: { origen: "pantalla", ruta: "/operaciones/[id]/revision" } });
  });

  it("C18 · configuración y montaje en el nicho", async () => {
    type Config = { env?: Record<string, string>; headers: () => Promise<Array<{ source: string; headers: Array<{ key: string; value: string }> }>> };
    const config = async () => (await import("./next.config")).default as unknown as Config;
    const cabeceras = async (c: Config) => (await c.headers()).find((h) => h.source === "/:path*")!.headers;
    const csp = (h: Array<{ key: string; value: string }>) => h.find((x) => x.key === "Content-Security-Policy")!.value;

    entorno({ SENTRY_DSN: DSN, RAILWAY_ENVIRONMENT_NAME: "dev", RAILWAY_GIT_COMMIT_SHA: "abc1234" });
    const con = await config();
    expect(con.env).toEqual({ NEXT_PUBLIC_SENTRY_DSN: DSN, NEXT_PUBLIC_SENTRY_AMBIENTE: "dev", NEXT_PUBLIC_SENTRY_VERSION: "abc1234" });
    const connect = csp(await cabeceras(con)).split("; ").find((d) => d.startsWith("connect-src "));
    expect(connect).toContain("https://o0.ingest.sentry.io");
    expect(connect).not.toContain("clavepublicaprueba");

    entorno({});
    const sin = await config();
    expect(sin.env).toEqual({ NEXT_PUBLIC_SENTRY_DSN: "", NEXT_PUBLIC_SENTRY_AMBIENTE: "", NEXT_PUBLIC_SENTRY_VERSION: "" });
    expect(csp(await cabeceras(sin))).toBe(csp(securityHeaders({ production: true })));

    const motor = readFileSync(path.join(AQUI, "lib", "capabase.ts"), "utf8");
    expect(motor).toMatch(/import\s*\{[^}]*\breportarError\b[^}]*\}\s*from\s*["']\.\/errores["']/);
    expect(motor.slice(motor.indexOf("defineCapabase({"))).toMatch(/\breportarError\b/);

    const global = path.join(AQUI, "app", "global-error.tsx");
    expect(existsSync(global), "falta app/global-error.tsx").toBe(true);
    const pantalla = readFileSync(global, "utf8");
    expect(pantalla.startsWith('"use client"')).toBe(true);
    expect(pantalla).toMatch(/import\s*["']\.\/globals\.css["']/);
    expect(pantalla).toMatch(/import\s+\w+\s+from\s*["']@capabase\/estructura\/rutas\/error-global["']/);
    expect(pantalla).toContain("reportarErrorPantalla");
  });
});
