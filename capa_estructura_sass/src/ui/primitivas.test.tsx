/**
 * RF-34 · C6, C7 y C12 a C17: las 22 primitivas de `src/ui/` en el servidor (entorno node, sin DOM).
 * Los criterios de lectura de archivos usan un verificador propio de colores y de anchos (C16 prueba el verificador).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";

const UI = __dirname;

const NOMBRES = [
  "Accordion", "Alert", "AlertDialog", "Badge", "Button", "Card", "Checkbox", "Dialog", "DropdownMenu", "Input", "Label",
  "Popover", "Progress", "Select", "Separator", "Sheet", "Skeleton", "Toaster", "Switch", "Table", "Tabs", "Textarea",
];

/** Archivos de `src/ui/` sin los *.test.ts ni *.test.tsx. */
function archivosUi(): string[] {
  if (!existsSync(UI)) return [];
  return readdirSync(UI)
    .filter((n) => /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n))
    .map((n) => path.join(UI, n));
}

/** Divide un atributo o texto en tokens de clase sin romper corchetes. */
function tokens(texto: string): string[] {
  return texto.split(/[\s"'`{},;]+/).filter(Boolean);
}

/** Parte un token en variantes y utilidad base, respetando corchetes y paréntesis. */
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

/** Verificador de colores (C15 y C16): devuelve cada aparición prohibida. */
function apariciones(texto: string): string[] {
  const salida: string[] = [];
  // (a) colores literales
  for (const m of texto.matchAll(/#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])/g)) salida.push(m[0]);
  for (const m of texto.matchAll(/\b(?:rgba?|hsla?|oklch|oklab)\(/g)) salida.push(m[0]);
  // (b) y (c) utilidades de color
  for (const token of tokens(texto)) {
    const { base } = partir(token);
    const m = base.match(UTILIDAD);
    if (m && colorProhibido(m[1])) salida.push(base);
  }
  // (c) variables escritas como var(--x) o (--x)
  for (const m of texto.matchAll(/var\(--([a-z][a-z0-9-]*)[,)]|\(--([a-z][a-z0-9-]*)\)/g)) {
    const nombre = m[1] ?? m[2];
    if (colorProhibido(nombre)) salida.push(m[0]);
  }
  return salida;
}

/** Anchos sin prefijo de punto de quiebre mayores a 375 px (C17). */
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

/** Clases del primer elemento cuya etiqueta de apertura cumple `cond`. */
function clasesDe(html: string, cond: RegExp): string[] {
  for (const m of html.matchAll(/<[a-zA-Z][^>]*>/g)) {
    if (!cond.test(m[0])) continue;
    const c = m[0].match(/\sclass="([^"]*)"/);
    if (c) return c[1].split(/\s+/).filter(Boolean);
  }
  return [];
}

const RAIZ = /^<[a-zA-Z]/;

async function cargarUi() {
  return (await import("./index")) as Record<string, unknown>;
}

describe("RF-34 · primitivas de src/ui", () => {
  it("C6 · las 22 primitivas se exportan desde ui y desde la raíz", async () => {
    const ui = await cargarUi();
    const raiz = (await import("../index")) as Record<string, unknown>;
    for (const nombre of NOMBRES) {
      for (const [donde, modulo] of [["ui", ui], ["raíz", raiz]] as const) {
        const v = modulo[nombre];
        // Los componentes de radix pueden ser objetos con $$typeof (forwardRef o memo): se aceptan como componente.
        const esComponente = typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in (v as object));
        expect(esComponente, `${nombre} exportado desde ${donde}`).toBe(true);
      }
    }
  });

  it("C7 · las primitivas sin portal se dibujan en el servidor", async () => {
    const { Button, Input, Textarea, Label, Table, Alert, Badge, Card, Progress, Separator, Skeleton } =
      (await cargarUi()) as any;
    const casos: Array<[string, () => string, string | null]> = [
      ["Button", () => renderToStaticMarkup(<Button>Guardar</Button>), "<button"],
      ["Input", () => renderToStaticMarkup(<Input />), "<input"],
      ["Textarea", () => renderToStaticMarkup(<Textarea />), "<textarea"],
      ["Label", () => renderToStaticMarkup(<Label>Correo</Label>), "<label"],
      [
        "Table",
        () =>
          renderToStaticMarkup(
            <Table>
              <tbody>
                <tr>
                  <td>Dato</td>
                </tr>
              </tbody>
            </Table>,
          ),
        "<table",
      ],
      ["Alert", () => renderToStaticMarkup(<Alert>Aviso</Alert>), null],
      ["Badge", () => renderToStaticMarkup(<Badge>Nuevo</Badge>), null],
      ["Card", () => renderToStaticMarkup(<Card>Contenido</Card>), null],
      ["Progress", () => renderToStaticMarkup(<Progress value={40} />), null],
      ["Separator", () => renderToStaticMarkup(<Separator />), null],
      ["Skeleton", () => renderToStaticMarkup(<Skeleton />), null],
    ];
    for (const [nombre, dibujar, etiqueta] of casos) {
      const html = dibujar();
      expect(html.length, `${nombre} salida vacía`).toBeGreaterThan(0);
      if (etiqueta) expect(html, nombre).toContain(etiqueta);
    }
  });

  it("C12 · texto sobre primario y sobre destructivo", async () => {
    const { Button, Badge } = (await cargarUi()) as any;
    const primarios = [
      clasesDe(renderToStaticMarkup(<Button>Guardar</Button>), RAIZ),
      clasesDe(renderToStaticMarkup(<Badge>Nuevo</Badge>), RAIZ),
    ];
    const destructivos = [
      clasesDe(renderToStaticMarkup(<Button variant="destructive">Borrar</Button>), RAIZ),
      clasesDe(renderToStaticMarkup(<Badge variant="destructive">Error</Badge>), RAIZ),
    ];
    for (const c of primarios) {
      expect(c).toContain("bg-primary");
      expect(c).toContain("text-primary-foreground");
    }
    for (const c of destructivos) {
      expect(c).toContain("bg-destructive");
      expect(c).toContain("text-background");
    }
    for (const c of [...primarios, ...destructivos]) {
      expect(c.filter((t) => t.startsWith("text-destructive-foreground") || t.startsWith("text-white"))).toEqual([]);
    }
  });

  it("C13 · el foco visible usa la variable ring", async () => {
    const { Button, Input, Textarea, Checkbox, Switch } = (await cargarUi()) as any;
    const foco = /^focus-visible:ring-ring(\/\d+)?$/;
    const casos: Array<[string, string, RegExp]> = [
      ["Button", renderToStaticMarkup(<Button>Guardar</Button>), /^<button\b/],
      ["Input", renderToStaticMarkup(<Input />), /^<input\b/],
      ["Textarea", renderToStaticMarkup(<Textarea />), /^<textarea\b/],
      ["Checkbox", renderToStaticMarkup(<Checkbox aria-label="Acepto" />), /role="checkbox"/],
      ["Switch", renderToStaticMarkup(<Switch aria-label="Recibir avisos" />), /role="switch"/],
    ];
    for (const [nombre, html, cond] of casos) {
      const clases = clasesDe(html, cond);
      expect(clases.length, `${nombre}: elemento con clases`).toBeGreaterThan(0);
      expect(clases.some((t) => foco.test(t)), `${nombre}: focus-visible:ring-ring`).toBe(true);
    }
  });

  it("C14 · las primitivas interactivas son de cliente", () => {
    const archivos = archivosUi();
    expect(archivos.length).toBeGreaterThanOrEqual(22);
    let exigen = 0;
    for (const f of archivos) {
      const texto = readFileSync(f, "utf8");
      let necesita = /from\s*["']sonner["']/.test(texto);
      for (const m of texto.matchAll(/import\s+(?:type\s+)?([^;]*?)\s+from\s*["']radix-ui["']/g)) {
        const nombres = m[1]
          .replace(/[{}]/g, "")
          .split(",")
          .map((s) => s.trim().split(/\s+as\s+/)[0])
          .filter(Boolean);
        if (nombres.some((n) => n !== "Slot")) necesita = true;
      }
      if (!necesita) continue;
      exigen++;
      const primera = texto.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
      expect(primera.trim(), `${path.basename(f)}: primera línea`).toMatch(/^(["'])use client\1;?$/);
    }
    expect(exigen).toBeGreaterThan(0);
  });

  it("C15 · las primitivas usan solo las variables de tema permitidas", () => {
    const archivos = archivosUi();
    expect(archivos.length).toBeGreaterThanOrEqual(22);
    for (const f of archivos) {
      expect(apariciones(readFileSync(f, "utf8")), path.basename(f)).toEqual([]);
    }
  });

  it("C16 · el verificador de colores marca lo prohibido y deja pasar lo permitido", () => {
    const malo = 'className="bg-white text-destructive-foreground ring-accent/50 border-[#e3e0d8] text-red-600"';
    expect([...apariciones(malo)].sort()).toEqual(
      ["#e3e0d8", "bg-white", "ring-accent/50", "text-destructive-foreground", "text-red-600"].sort(),
    );
    const bueno =
      'className="bg-primary text-primary-foreground border-input text-muted-foreground bg-card text-card-foreground focus-visible:ring-ring/50 ring-offset-background rounded-lg ring-2"';
    expect(apariciones(bueno)).toEqual([]);
  });

  it("C17 · ninguna primitiva fija un ancho mayor a 375 px en móvil", () => {
    // El verificador de anchos marca lo prohibido y deja pasar lo permitido.
    expect(anchosMayores("w-[400px] sm:w-[800px] min-w-[30rem] w-96 w-80 min-w-[375px] md:w-96 w-[20rem]").sort()).toEqual(
      ["min-w-[30rem]", "w-96", "w-[400px]"].sort(),
    );
    const archivos = archivosUi();
    expect(archivos.length).toBeGreaterThanOrEqual(22);
    for (const f of archivos) {
      expect(anchosMayores(readFileSync(f, "utf8")), path.basename(f)).toEqual([]);
    }
  });
});
