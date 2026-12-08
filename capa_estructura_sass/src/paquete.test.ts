/**
 * RF-34 · C1 a C4 y C18 a C21: el paquete `@capabase/estructura` (manifiesto, workspace y guardas de `src/`).
 * Lee archivos del repo; sin red ni base. C4 (segunda parte) y C5 se miden con comandos (ver 02-pruebas.md).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const PAQUETE = path.resolve(__dirname, "..");
const REPO = path.resolve(PAQUETE, "..");
const SRC = path.join(PAQUETE, "src");

function leerJson(ruta: string): Record<string, any> {
  expect(existsSync(ruta), `falta ${ruta}`).toBe(true);
  return JSON.parse(readFileSync(ruta, "utf8"));
}

function recorrer(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const salida: string[] = [];
  for (const nombre of readdirSync(dir)) {
    const ruta = path.join(dir, nombre);
    if (statSync(ruta).isDirectory()) salida.push(...recorrer(ruta));
    else salida.push(ruta);
  }
  return salida;
}

/** Archivos de `src/`: los .ts y .tsx sin los *.test.ts ni *.test.tsx. */
function archivosSrc(): string[] {
  return recorrer(SRC).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
}

/** Especificadores de `import`, `export … from`, `import()` y `require()`. */
function especificadores(texto: string): string[] {
  const salida: string[] = [];
  const patrones = [
    /\b(?:import|export)\s[^;'"]*?\sfrom\s*["']([^"']+)["']/g,
    /\bimport\s*["']([^"']+)["']/g,
    /\bimport\(\s*["']([^"']+)["']\s*\)/g,
    /\brequire\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const p of patrones) for (const m of texto.matchAll(p)) salida.push(m[1]);
  return salida;
}

describe("RF-34 · paquete @capabase/estructura", () => {
  it("C1 · nombre, exportaciones y scripts del paquete", () => {
    const pkg = leerJson(path.join(PAQUETE, "package.json"));
    expect(pkg.name).toBe("@capabase/estructura");
    expect(pkg.exports["."]).toBe("./src/index.ts");
    expect(pkg.exports["./ui"]).toBe("./src/ui/index.ts");
    expect(pkg.scripts.test).toBe("vitest run");
    expect(pkg.scripts.typecheck).toBe("tsc --noEmit");
  });

  it("C2 · stack igual al de los nichos y estilo radix-nova", () => {
    const pkg = leerJson(path.join(PAQUETE, "package.json"));
    const nicho = leerJson(path.join(REPO, "capausuario_nicho_generico", "package.json"));
    const todas: Record<string, string> = { ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.devDependencies };
    expect(todas.next).toBe(nicho.dependencies.next);
    expect(todas.next).toBe("15.5.29");
    expect(todas.react).toBe(nicho.dependencies.react);
    expect(todas["react-dom"]).toBe(nicho.dependencies["react-dom"]);
    expect(todas.react).toBe("19.1.0");
    expect(todas["react-dom"]).toBe("19.1.0");
    expect(todas["radix-ui"]).toBeTruthy();
    expect(todas["lucide-react"]).toBeTruthy();
    expect(todas.sonner).toBeTruthy();
    expect(todas.tailwindcss).toMatch(/^\^?4/);
    expect(todas["@capabase/core"]).toBe("workspace:*");
    expect(todas).not.toHaveProperty("@base-ui/react");
    expect(todas).not.toHaveProperty("next-themes");
    expect(todas).not.toHaveProperty("input-otp");
    const componentes = leerJson(path.join(PAQUETE, "components.json"));
    expect(componentes.style).toBe("radix-nova");
  });

  it("C3 · dependencias de pruebas con DOM en versión exacta", () => {
    const pkg = leerJson(path.join(PAQUETE, "package.json"));
    const dev: Record<string, string> = pkg.devDependencies ?? {};
    const dep: Record<string, string> = pkg.dependencies ?? {};
    for (const nombre of ["jsdom", "@testing-library/react", "@testing-library/user-event"]) {
      expect(dev[nombre], `${nombre} en devDependencies`).toMatch(/^\d+\.\d+\.\d+$/);
    }
    expect(dev.vitest).toBeTruthy();
    for (const nombre of ["jsdom", "@testing-library/react", "@testing-library/user-event", "vitest"]) {
      expect(dep).not.toHaveProperty(nombre);
    }
  });

  it("C4 · el paquete está en el workspace y v0 no", () => {
    const ruta = path.join(REPO, "pnpm-workspace.yaml");
    expect(existsSync(ruta)).toBe(true);
    const lineas = readFileSync(ruta, "utf8").split(/\r?\n/);
    const inicio = lineas.findIndex((l) => /^packages\s*:/.test(l));
    expect(inicio).toBeGreaterThanOrEqual(0);
    const entradas: string[] = [];
    for (const l of lineas.slice(inicio + 1)) {
      const m = l.match(/^\s*-\s+["']?([^"'#\s]+)["']?\s*(?:#.*)?$/);
      if (m) entradas.push(m[1]);
      else if (/^\S/.test(l)) break;
    }
    expect(entradas).toContain("capa_estructura_sass");
    expect(entradas.filter((e) => e.startsWith("capa_estructura_sass/"))).toEqual([]);
  });

  it("C18 · textos del paquete según RN-06", () => {
    const archivos = archivosSrc();
    expect(archivos.length).toBeGreaterThan(0);
    const exclamacion = /[\p{L}\p{N}]!\s*["'`<]/u;
    const modelos = /\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Llama|Copilot|DeepSeek)\b/i;
    for (const f of archivos) {
      const t = readFileSync(f, "utf8");
      const rel = path.relative(PAQUETE, f);
      expect(t.includes("¡"), `${rel}: signo ¡`).toBe(false);
      expect(exclamacion.test(t), `${rel}: signo de exclamación en un texto`).toBe(false);
      expect(modelos.test(t), `${rel}: nombre de modelo o proveedor de IA`).toBe(false);
    }
  });

  it("C19 · cero términos de rubro en el paquete", () => {
    const archivos = archivosSrc();
    expect(archivos.length).toBeGreaterThan(0);
    const rubro = /jur[ií]dic|\blegal|abogad|tribunal|demanda|notar[ií]|m[ée]dic|paciente|cl[ií]nic|inmobiliari|arriendo/i;
    for (const f of archivos) {
      const t = readFileSync(f, "utf8");
      const m = t.match(rubro);
      expect(m, `${path.relative(PAQUETE, f)}: término de rubro «${m?.[0]}»`).toBeNull();
    }
  });

  it("C20 · nada de lo simulado de v0 en el paquete", () => {
    const archivos = archivosSrc();
    expect(archivos.length).toBeGreaterThan(0);
    for (const ruta of recorrer(SRC)) {
      const relativa = path.relative(SRC, ruta);
      expect(/mock/i.test(relativa), `ruta con mock: ${relativa}`).toBe(false);
      expect(relativa.split(path.sep).includes("demo"), `segmento demo: ${relativa}`).toBe(false);
    }
    for (const f of archivos) {
      const t = readFileSync(f, "utf8");
      const rel = path.relative(PAQUETE, f);
      for (const esp of especificadores(t)) {
        expect(/mock/i.test(esp), `${rel}: importa ${esp}`).toBe(false);
      }
      if (f.startsWith(path.join(SRC, "ui") + path.sep)) {
        expect(t.includes("setTimeout("), `${rel}: setTimeout(`).toBe(false);
        expect(t.includes("setInterval("), `${rel}: setInterval(`).toBe(false);
      }
    }
  });

  it("C21 · el paquete importa por rutas relativas y nunca desde v0", () => {
    const archivos = archivosSrc();
    expect(archivos.length).toBeGreaterThan(0);
    let total = 0;
    for (const f of archivos) {
      const rel = path.relative(PAQUETE, f);
      for (const esp of especificadores(readFileSync(f, "utf8"))) {
        total++;
        expect(esp.startsWith("@/"), `${rel}: ${esp}`).toBe(false);
        expect(esp.includes("v0/"), `${rel}: ${esp}`).toBe(false);
      }
    }
    expect(total).toBeGreaterThan(0);
  });
});
