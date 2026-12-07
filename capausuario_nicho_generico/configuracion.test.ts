/**
 * RF-38 · C30 (genérico): Configuración del nicho. `next/navigation` simulado.
 * Lee los archivos relativos a este test (para que valga también en el nicho que copia `nuevo-nicho.mjs`).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const { redirect } = vi.hoisted(() => ({ redirect: vi.fn() }));

vi.mock("next/navigation", () => ({
  redirect,
  usePathname: () => "/configuracion/perfil",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const CONFIG = path.join(__dirname, "app", "(app)", "configuracion");

beforeEach(() => redirect.mockReset());

describe("RF-38 · Configuración del nicho genérico", () => {
  it("C30 · Configuración del nicho", async () => {
    const rutaLayout = path.join(CONFIG, "layout.tsx");
    expect(existsSync(rutaLayout), "falta app/(app)/configuracion/layout.tsx").toBe(true);
    const layout = readFileSync(rutaLayout, "utf8");
    expect(layout).toMatch(/import\s*\{[^}]*\bConfiguracionMarco\b[^}]*\}\s*from\s*["']@capabase\/estructura\/configuracion["']/);
    expect(layout).toContain('"/configuracion/documentos"');
    expect(layout).toContain('"Documentos"');
    expect(existsSync(path.join(CONFIG, "documentos", "page.tsx")), "falta documentos/page.tsx").toBe(true);

    const pagina = await import("./app/(app)/configuracion/page");
    await Promise.resolve(pagina.default());
    expect(redirect).toHaveBeenCalledTimes(1);
    expect(redirect).toHaveBeenCalledWith("/configuracion/perfil");
  });
});
