/**
 * RF-40 · C21: los archivos de avisos y franjas usan solo el tema, caben en 375 px y no simulan tiempos.
 * Lee archivos del repo; sin red ni base. Los verificadores de colores y de anchos son los de RF-34 · C15 y C17
 * (copiados de `src/ui/primitivas.test.tsx`, que es un archivo de prueba y no se importa).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const AVISOS = __dirname;
const SRC = path.resolve(AVISOS, "..");
const PAQUETE = path.resolve(SRC, "..");
const V0_FRANJA = path.join(PAQUETE, "v0/avisos/components/estructura/avisos/franja-cuenta.tsx");

const ADICIONALES = ["marco/campana-avisos.tsx", "marco/franja-cuenta.tsx", "rutas/avisos.tsx"].map((r) => path.join(SRC, r));
const PROPIOS = ["campana-avisos.tsx", "pagina-avisos.tsx", "franja-cuenta.tsx", "use-abrir-aviso.ts", "aviso-de-api.ts"].map((n) => path.join(AVISOS, n));

/** Los .ts y .tsx de `src/avisos/` sin los *.test.ts ni *.test.tsx, más los tres módulos de montaje. */
function archivos(): string[] {
  const propios = readdirSync(AVISOS)
    .filter((n) => /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n))
    .map((n) => path.join(AVISOS, n));
  return [...propios, ...ADICIONALES];
}

function tokens(texto: string): string[] {
  return texto.split(/[\s"'`{},;]+/).filter(Boolean);
}

function partir(token: string): { variantes: string[]; base: string } {
  const partes: string[] = [];
  let profundidad = 0;
  let actual = "";
  for (const c of token) {
    if (c === "[" || c === "(") profundidad++;
    if (c === "]" || c === ")") profundidad--;
    if (c === ":" && profundidad === 0) {
      partes.push(actual);
      actual = "";
    } else actual += c;
  }
  return { variantes: partes, base: actual.replace(/^[!-]+/, "") };
}

const PALETA = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const PREFIJOS = "bg|text|border(?:-[xytrblse])?|ring-offset|ring|outline|fill|stroke|from|via|to|divide|placeholder|caret|accent|shadow|decoration";
const UTILIDAD = new RegExp(`^(?:${PREFIJOS})-(.+?)(?:/\\d+)?$`);
const PROHIBIDAS = new Set([
  "destructive-foreground", "warning-foreground", "success-foreground", "popover", "popover-foreground", "accent",
  "accent-foreground", "secondary", "secondary-foreground", "warning-surface", "warning-soft", "success-surface",
  "success-soft", "sidebar", "ink", "ink-foreground", "brand", "brand-foreground", "link", "gold", "gold-soft",
  "gold-ink", "danger", "danger-soft", "paper", "paper-foreground",
]);

function colorProhibido(color: string): boolean {
  if (color === "white" || color === "black") return true;
  if (new RegExp(`^(?:${PALETA})-\\d+$`).test(color)) return true;
  if (/^sidebar-/.test(color)) return true;
  return PROHIBIDAS.has(color);
}

function apariciones(texto: string): string[] {
  const salida: string[] = [];
  for (const m of texto.matchAll(/#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])/g)) salida.push(m[0]);
  for (const m of texto.matchAll(/\b(?:rgba?|hsla?|oklch|oklab)\(/g)) salida.push(m[0]);
  for (const token of tokens(texto)) {
    const { base } = partir(token);
    const m = base.match(UTILIDAD);
    if (m && colorProhibido(m[1])) salida.push(base);
  }
  for (const m of texto.matchAll(/var\(--([a-z][a-z0-9-]*)[,)]|\(--([a-z][a-z0-9-]*)\)/g)) {
    const nombre = m[1] ?? m[2];
    if (colorProhibido(nombre)) salida.push(m[0]);
  }
  return salida;
}

function anchosMayores(texto: string): string[] {
  const salida: string[] = [];
  const quiebres = new Set(["sm", "md", "lg", "xl", "2xl"]);
  for (const token of tokens(texto)) {
    const { variantes, base } = partir(token);
    if (variantes.some((v) => quiebres.has(v))) continue;
    let m = base.match(/^(?:min-)?w-\[(\d+(?:\.\d+)?)px\]$/);
    if (m && Number(m[1]) > 375) salida.push(base);
    m = base.match(/^(?:min-)?w-\[(\d+(?:\.\d+)?)rem\]$/);
    if (m && Number(m[1]) * 16 > 375) salida.push(base);
    m = base.match(/^(?:min-)?w-(\d+)$/);
    if (m && Number(m[1]) * 4 > 375) salida.push(base);
  }
  return salida;
}

describe("RF-40 · estilo de avisos y franjas", () => {
  it("C21 · avisos y franjas usan el tema, caben en 375 px y no simulan tiempos", () => {
    // Los verificadores marcan lo prohibido y dejan pasar lo permitido.
    expect([...apariciones('class="text-destructive-foreground bg-white ring-accent"')].sort()).toEqual(["bg-white", "ring-accent", "text-destructive-foreground"]);
    expect(apariciones('class="text-muted-foreground text-primary-foreground border-input ring-ring text-background bg-destructive"')).toEqual([]);
    expect(anchosMayores("w-[400px] sm:w-[800px] w-[20rem]")).toEqual(["w-[400px]"]);

    // Hoy, la fuente de v0 trae `text-destructive-foreground` (línea 36): la regla (a) lo encuentra.
    expect(existsSync(V0_FRANJA), "falta la fuente de v0").toBe(true);
    expect(apariciones(readFileSync(V0_FRANJA, "utf8"))).toContain("text-destructive-foreground");

    // Los archivos del bloque existen y cumplen las reglas (a), (b) y (c).
    for (const f of [...PROPIOS, ...ADICIONALES]) expect(existsSync(f), `falta ${path.relative(PAQUETE, f)}`).toBe(true);
    const lista = archivos();
    expect(lista.length).toBeGreaterThanOrEqual(8);
    for (const f of lista) {
      const texto = readFileSync(f, "utf8");
      const nombre = path.relative(PAQUETE, f);
      expect(apariciones(texto), `colores en ${nombre}`).toEqual([]);
      expect(anchosMayores(texto), `anchos en ${nombre}`).toEqual([]);
      expect(/\bsetTimeout\(|\bsetInterval\(/.test(texto), `temporizador en ${nombre}`).toBe(false);
    }
  });
});
