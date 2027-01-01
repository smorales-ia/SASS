/**
 * Guardia (tarea 48): el día de America/Santiago se calcula solo en `src/util/chile.ts`. Otro archivo de `src` que defina
 * `diaEnSantiago` o arme su propio formateador de zona horaria hace fallar esta prueba: usa `santiagoDay`,
 * `santiagoDateTime` o `santiagoMonth`, o agrega la función que falte a `util/chile.ts`. La prueba solo lee la fuente.
 */
import { describe, expect, it } from "vitest";
import path from "node:path";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PERMITIDO = "util/chile.ts";

const SENALES = {
  definicion: /\b(?:function|const|let|var)\s+diaEnSantiago\b/,
  formateador: /Intl\.DateTimeFormat/,
  zona: /timeZone/,
};

/**
 * El texto sin comentarios (RO-119). Reconoce cadenas, plantillas y expresiones regulares, para que un "https://…" o un
 * "image/*" no se lea como el comienzo de un comentario y esconda el código que sigue.
 */
function sinComentarios(texto: string): string {
  let salida = "";
  let i = 0;
  // Una entrada por cada `${` abierto: cuántas llaves propias lleva sin cerrar.
  const huecos: number[] = [];
  const plantilla = () => {
    while (i < texto.length) {
      if (texto[i] === "\\") {
        salida += texto.slice(i, i + 2);
        i += 2;
      } else if (texto[i] === "`") {
        salida += texto[i++];
        return;
      } else if (texto.startsWith("${", i)) {
        salida += "${";
        i += 2;
        huecos.push(0);
        return;
      } else salida += texto[i++];
    }
  };
  /** Copia una cadena o una expresión regular; las dos terminan a más tardar al final de la línea */
  const literal = (cierre: string) => {
    let enClase = false;
    salida += texto[i++];
    while (i < texto.length && texto[i] !== "\n") {
      const c = texto[i];
      if (c === "\\") {
        salida += texto.slice(i, i + 2);
        i += 2;
        continue;
      }
      salida += texto[i++];
      if (cierre === "/" && c === "[") enClase = true;
      else if (c === "]") enClase = false;
      else if (c === cierre && !enClase) return;
    }
  };
  while (i < texto.length) {
    const c = texto[i];
    if (texto.startsWith("//", i)) {
      while (i < texto.length && texto[i] !== "\n") i++;
    } else if (texto.startsWith("/*", i)) {
      const fin = texto.indexOf("*/", i + 2);
      i = fin < 0 ? texto.length : fin + 2;
      salida += " ";
    } else if (c === '"' || c === "'") literal(c);
    else if (c === "/" && /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\breturn)\s*$/.test(salida)) literal("/");
    else if (c === "`") {
      salida += texto[i++];
      plantilla();
    } else if (c === "}" && huecos.length && huecos[huecos.length - 1] === 0) {
      huecos.pop();
      salida += texto[i++];
      plantilla();
    } else {
      if (huecos.length && c === "{") huecos[huecos.length - 1]++;
      if (huecos.length && c === "}") huecos[huecos.length - 1]--;
      salida += texto[i++];
    }
  }
  return salida;
}

/** Rutas (relativas a `capabase_core/src`, ordenadas) que traen una copia del día de Santiago fuera de `util/chile.ts` */
function buscarCopias(archivos: Record<string, string>): string[] {
  const senales = Object.values(SENALES);
  return Object.entries(archivos)
    .filter(([ruta, texto]) => {
      if (ruta === PERMITIDO) return false;
      const codigo = sinComentarios(texto);
      return senales.some((senal) => senal.test(codigo));
    })
    .map(([ruta]) => ruta)
    .sort();
}

function leerFuente(): Record<string, string> {
  const src = fileURLToPath(new URL("../src", import.meta.url));
  const textos: Record<string, string> = {};
  const recorrer = (dir: string) => {
    for (const nombre of readdirSync(dir)) {
      const ruta = path.join(dir, nombre);
      if (statSync(ruta).isDirectory()) recorrer(ruta);
      else if (nombre.endsWith(".ts")) textos[path.relative(src, ruta).split(path.sep).join("/")] = readFileSync(ruta, "utf8");
    }
  };
  recorrer(src);
  return textos;
}

const COPIA_FN =
  'function diaEnSantiago(t: Date): string { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(t); }';

describe("el día de Santiago se calcula en un solo lugar", () => {
  const fuente = leerFuente();

  it("C1 · el día de Santiago vive solo en util/chile.ts", () => {
    expect(buscarCopias(fuente)).toEqual([]);
    const chile = sinComentarios(fuente[PERMITIDO] ?? "");
    expect(chile).toMatch(SENALES.formateador);
    expect(chile).toMatch(SENALES.zona);
  });

  it("C2 · encuentra otra definición de diaEnSantiago", () => {
    const copias = buscarCopias({
      [PERMITIDO]: fuente[PERMITIDO],
      "cobro/copia.ts": COPIA_FN,
      "avisos/alias.ts": "const diaEnSantiago = (t: Date) => santiagoDay(t);",
    });
    expect(copias).toEqual(["avisos/alias.ts", "cobro/copia.ts"]);
  });

  it("C3 · encuentra un formateador de zona horaria con otro nombre", () => {
    const copias = buscarCopias({
      "tareas/hora.ts": 'const f = new Intl.DateTimeFormat("es-CL", { hour: "2-digit" });',
      "plataforma/dia.ts": 'export const hoy = (d: Date) => d.toLocaleDateString("es-CL", { timeZone: "America/Santiago" });',
      "cobro/limpio.ts": 'import { santiagoDay } from "../util/chile";\nexport const dia = (d: Date) => santiagoDay(d);',
    });
    expect(copias).toEqual(["plataforma/dia.ts", "tareas/hora.ts"]);
  });

  it("C4 · no cuenta comentarios ni util/chile.ts", () => {
    const copias = buscarCopias({
      "cobro/comentado.ts": "// " + COPIA_FN + "\nexport const x = 1;",
      "avisos/bloque.ts": "/* " + COPIA_FN + " */\nexport const y = 2;",
      [PERMITIDO]: "export " + COPIA_FN,
    });
    expect(copias).toEqual([]);
    // Gemelo de presencia: lo que parece un comentario dentro de una cadena, una plantilla o una expresión no esconde código.
    const escondidas = buscarCopias({
      "a/url.ts": 'const u = "https://ejemplo.test"; ' + COPIA_FN,
      "b/tipo.ts": 'const acepta = "image/*";\n' + COPIA_FN + "\n/* fin */",
      "c/plantilla.ts": "const u = `${base ? `https://${base}` : \"\"}/x`; " + COPIA_FN,
      "d/expresion.ts": "const r = /[\"'`/]\\/*/g; " + COPIA_FN,
    });
    expect(escondidas).toEqual(["a/url.ts", "b/tipo.ts", "c/plantilla.ts", "d/expresion.ts"]);
  });
});
