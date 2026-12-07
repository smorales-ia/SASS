/**
 * RF-35 · C1, C2, C3, C5, C6, C7 y C15 (genérico): el nicho monta `@capabase/estructura`.
 * Lee los archivos relativos a este test (para que valga también en el nicho que copia `nuevo-nicho.mjs`).
 * No prueba el cuerpo provisorio de los módulos del paquete (S1).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const NICHO = __dirname;
const REPO = path.resolve(NICHO, "..");
const PAQUETE = path.join(REPO, "capa_estructura_sass");
const FUENTE = '@source "../../capa_estructura_sass/src";';

function leer(...partes: string[]): string {
  const ruta = path.join(NICHO, ...partes);
  expect(existsSync(ruta), `falta ${path.relative(REPO, ruta)}`).toBe(true);
  return readFileSync(ruta, "utf8");
}

/** Especificadores de `import` y de `export … from`. */
function especificadores(texto: string): string[] {
  const salida: string[] = [];
  for (const m of texto.matchAll(/\b(?:import|export)\s[^;'"]*?\sfrom\s*["']([^"']+)["']/g)) salida.push(m[1]);
  for (const m of texto.matchAll(/\bimport\s*["']([^"']+)["']/g)) salida.push(m[1]);
  return salida;
}

function importaDelMarco(texto: string, nombre: string): boolean {
  return new RegExp(`import\\s*\\{[^}]*\\b${nombre}\\b[^}]*\\}\\s*from\\s*["']@capabase/estructura/marco["']`).test(texto);
}

const RUTAS: Array<{ ruta: string; archivo: string; modulo: string; valores: string[]; extra?: string[] }> = [
  { ruta: "/entrar", archivo: "entrar/page.tsx", modulo: "entrar", valores: ['"/dashboard"'], extra: ["searchParams"] },
  { ruta: "/crear-cuenta", archivo: "crear-cuenta/page.tsx", modulo: "crear-cuenta", valores: ['"/dashboard"'] },
  { ruta: "/acceso/*", archivo: "acceso/[...ruta]/page.tsx", modulo: "acceso", valores: ['"/dashboard"'], extra: ["params"] },
  { ruta: "/precios", archivo: "precios/page.tsx", modulo: "precios", valores: [] },
  { ruta: "/bienvenida", archivo: "bienvenida/page.tsx", modulo: "bienvenida", valores: ['"/dashboard"', '"/nuevo"'] },
  ...["perfil", "empresa", "equipo", "seguridad", "avisos", "plan", "privacidad"].map((x) => ({
    ruta: `/configuracion/${x}`,
    archivo: `(app)/configuracion/${x}/page.tsx`,
    modulo: `configuracion-${x}`,
    valores: [],
  })),
  { ruta: "/avisos", archivo: "(app)/avisos/page.tsx", modulo: "avisos", valores: [] },
  { ruta: "/plataforma/**", archivo: "plataforma/[[...ruta]]/page.tsx", modulo: "plataforma", valores: ['"/dashboard"'], extra: ["params"] },
];

describe("RF-35 · montaje en el nicho genérico", () => {
  it("C1 · dependencia del paquete", () => {
    const lineas = readFileSync(path.join(REPO, "pnpm-workspace.yaml"), "utf8").split(/\r?\n/);
    expect(lineas.some((l) => /^\s*-\s+["']?capa_estructura_sass["']?\s*$/.test(l))).toBe(true);
    const pkg = JSON.parse(leer("package.json"));
    expect(pkg.dependencies["@capabase/estructura"]).toBe("workspace:*");
  });

  it("C2 · transpilePackages", async () => {
    const cfg = (await import("./next.config")).default as unknown as {
      transpilePackages: string[];
      serverExternalPackages: string[];
      experimental: unknown;
    };
    expect([...cfg.transpilePackages].sort()).toEqual(["@capabase/core", "@capabase/estructura"]);
    expect(cfg.serverExternalPackages).toEqual(["pdfkit", "unpdf", "exceljs", "mammoth", "docx", "docxtemplater", "pizzip", "pg"]);
    expect(cfg.experimental).toEqual({ serverActions: { bodySizeLimit: "30mb" } });
  });

  it("C3 · fuente de Tailwind", () => {
    const lineas = leer("app", "globals.css").split(/\r?\n/);
    expect(lineas.filter((l) => l.trim() === FUENTE)).toHaveLength(1);
  });

  it("C5 · rutas comunes montadas con los valores del nicho", () => {
    expect(RUTAS).toHaveLength(14);
    for (const r of RUTAS) {
      const texto = leer("app", r.archivo);
      expect(/export\s+default\b/.test(texto), `${r.ruta}: export default`).toBe(true);
      expect(
        especificadores(texto).some((e) => e.startsWith("@capabase/estructura")),
        `${r.ruta}: importa de @capabase/estructura`,
      ).toBe(true);
      for (const prohibido of ["notFound", '"use client"', "useState", "useEffect", "@capabase/core"]) {
        expect(texto.includes(prohibido), `${r.ruta}: no debe contener ${prohibido}`).toBe(false);
      }
      for (const v of r.valores) expect(texto.includes(v), `${r.ruta}: valor ${v}`).toBe(true);
      for (const e of r.extra ?? []) expect(texto.includes(e), `${r.ruta}: ${e}`).toBe(true);
      const modulo = path.join(PAQUETE, "src", "rutas", `${r.modulo}.tsx`);
      expect(existsSync(modulo), `módulo ${r.modulo}`).toBe(true);
      expect(/export\s+default\b/.test(readFileSync(modulo, "utf8")), `${r.modulo}: export default`).toBe(true);
    }
  });

  it("C6 · piezas del marco", () => {
    const barra = leer("components", "app", "top-nav.tsx");
    expect(importaDelMarco(barra, "CampanaAvisos")).toBe(true);
    expect(barra).toContain("<CampanaAvisos");
    const layout = leer("app", "(app)", "layout.tsx");
    expect(importaDelMarco(layout, "FranjaCuenta")).toBe(true);
    expect(layout).toContain("<FranjaCuenta");
  });

  it("C7 · lista de bienvenida en el inicio", () => {
    const inicio = leer("app", "(app)", "dashboard", "page.tsx");
    expect(importaDelMarco(inicio, "ListaBienvenida")).toBe(true);
    expect(inicio).toContain("<ListaBienvenida");
    expect(inicio).toContain('hrefNuevoTrabajo="/nuevo"');
  });

  it("C15 · la portada enlaza a entrar y crear cuenta", () => {
    const portada = leer("app", "page.tsx");
    expect(portada).toMatch(/href="\/entrar"[\s\S]{0,300}?>\s*Entrar\s*</);
    expect(portada).toMatch(/href="\/crear-cuenta"[\s\S]{0,300}?>\s*Crear una cuenta\s*</);
    for (const prohibido of ["AccessCard", "api.login(", "api.register("]) {
      expect(portada.includes(prohibido), `la portada no debe contener ${prohibido}`).toBe(false);
    }
    expect(existsSync(path.join(NICHO, "components", "app", "access-card.tsx"))).toBe(false);
  });
});
