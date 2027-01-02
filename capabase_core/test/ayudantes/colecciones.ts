/**
 * Ayudante de pruebas (tarea 166 · RF-03 (b) · RO-99 · RO-119): descubre las colecciones por empresa leyendo el texto
 * de `capabase_core/src/`, sin una lista de nombres escrita a mano. Una colección es «por empresa» si se abre con
 * `paraEmpresa(...).collection(...)` (RF-01). El nombre sale, en este orden, de un texto literal, de una constante del
 * mismo archivo, de una constante exportada en un solo otro archivo o de una fila de `NOMBRES_POR_VARIABLE`; si nada lo
 * resuelve, la apertura queda «sin resolver» y la prueba que la usa falla con ruta, línea y argumento.
 * Trabaja sobre el texto sin comentarios (TypeScript 7 no expone `createSourceFile`).
 */
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { COLECCIONES_DE_TRABAJO } from "../../src/engine/retencion";

export type Fuente = { ruta: string; texto: string };

/**
 * Aperturas cuyo argumento es una variable que recorre una constante del código: la fila dice qué nombres toma. Los
 * nombres se importan de la constante, nunca se escriben aquí.
 */
export const NOMBRES_POR_VARIABLE: ReadonlyArray<{ ruta: string; argumento: string; nombres: readonly string[]; razon: string }> = [
  {
    ruta: "capabase_core/src/engine/capabase.ts",
    argumento: "coleccion",
    nombres: COLECCIONES_DE_TRABAJO.map((c) => c.coleccion),
    razon: "la limpieza de un trabajo recorre COLECCIONES_DE_TRABAJO (engine/retencion.ts) y abre cada una por paraEmpresa",
  },
];

/** Colecciones que se sacan a propósito del conjunto vigilado; una fila sin razón escrita no excluye */
export const EXCLUIDAS: ReadonlyArray<{ nombre: string; razon: string }> = [];

// ───────────── texto sin comentarios ─────────────

/** Palabras tras las que una `/` empieza una expresión regular y no una división */
const ANTES_DE_REGEX = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "instanceof", "yield", "await"]);

/**
 * El texto con cada comentario (`//…` y `/* … *\/`) fuera de textos literales cambiado por espacios; conserva los saltos
 * de línea, así la línea de cada apertura es la real. Respeta comillas, plantillas con `${…}` y expresiones regulares.
 */
export function sinComentarios(texto: string): string {
  const n = texto.length;
  const pila: Array<{ tipo: "codigo"; llaves: number } | { tipo: "plantilla" }> = [{ tipo: "codigo", llaves: 0 }];
  const blanco = (s: string) => s.replace(/[^\n]/g, " ");
  let out = "";
  let previo = ""; // último carácter significativo del código
  let i = 0;
  while (i < n) {
    const tope = pila[pila.length - 1];
    const c = texto[i];
    if (tope.tipo === "plantilla") {
      if (c === "\\") {
        out += texto.slice(i, i + 2);
        i += 2;
      } else if (c === "`") {
        out += c;
        i++;
        pila.pop();
        previo = "`";
      } else if (c === "$" && texto[i + 1] === "{") {
        out += "${";
        i += 2;
        pila.push({ tipo: "codigo", llaves: 0 });
        previo = "{";
      } else {
        out += c;
        i++;
      }
      continue;
    }
    if (c === "/" && texto[i + 1] === "/") {
      const fin = texto.indexOf("\n", i);
      const hasta = fin < 0 ? n : fin;
      out += blanco(texto.slice(i, hasta));
      i = hasta;
      continue;
    }
    if (c === "/" && texto[i + 1] === "*") {
      const fin = texto.indexOf("*/", i + 2);
      const hasta = fin < 0 ? n : fin + 2;
      out += blanco(texto.slice(i, hasta));
      i = hasta;
      continue;
    }
    if (c === '"' || c === "'") {
      const hasta = finDeComillas(texto, i);
      out += texto.slice(i, hasta);
      i = hasta;
      previo = c;
      continue;
    }
    if (c === "`") {
      out += c;
      i++;
      pila.push({ tipo: "plantilla" });
      continue;
    }
    if (c === "/" && empiezaRegex(previo, out)) {
      const hasta = finDeRegex(texto, i);
      out += texto.slice(i, hasta);
      i = hasta;
      previo = "a";
      continue;
    }
    if (c === "{") tope.llaves++;
    if (c === "}") {
      if (tope.llaves === 0 && pila.length > 1) {
        pila.pop();
        out += c;
        i++;
        previo = "}";
        continue;
      }
      tope.llaves--;
    }
    out += c;
    if (!/\s/.test(c)) previo = c;
    i++;
  }
  return out;
}

/** Índice siguiente al cierre de un texto entre comillas simples o dobles (o el fin de la línea si no cierra) */
function finDeComillas(texto: string, i: number): number {
  const q = texto[i];
  let j = i + 1;
  while (j < texto.length && texto[j] !== q && texto[j] !== "\n") j += texto[j] === "\\" ? 2 : 1;
  return Math.min(j + 1, texto.length);
}

function empiezaRegex(previo: string, out: string): boolean {
  if (previo === "") return true;
  if (/[\w$]/.test(previo)) {
    const palabra = /([A-Za-z_$][\w$]*)\s*$/.exec(out);
    return palabra ? ANTES_DE_REGEX.has(palabra[1]) : false;
  }
  return !/[)\]"'`]/.test(previo);
}

/** Índice siguiente a una expresión regular literal y sus banderas (no cruza un salto de línea) */
function finDeRegex(texto: string, i: number): number {
  let j = i + 1;
  let enClase = false;
  while (j < texto.length && texto[j] !== "\n") {
    const c = texto[j];
    if (c === "\\") {
      j += 2;
      continue;
    }
    if (c === "[") enClase = true;
    else if (c === "]") enClase = false;
    else if (c === "/" && !enClase) {
      j++;
      while (j < texto.length && /[a-z]/i.test(texto[j])) j++;
      return j;
    }
    j++;
  }
  return j;
}

// ───────────── descubrimiento ─────────────

const lineaDe = (texto: string, indice: number) => texto.slice(0, indice).split("\n").length;

/** Índice del cierre que empareja la apertura en `i` (`(`/`)` o `<`/`>`), saltando textos; -1 si no cierra */
function cierre(texto: string, i: number, abre: string, cierra: string): number {
  let prof = 0;
  for (let j = i; j < texto.length; j++) {
    const c = texto[j];
    if (c === '"' || c === "'") {
      j = finDeComillas(texto, j) - 1;
      continue;
    }
    if (c === "`") {
      const fin = texto.indexOf("`", j + 1);
      if (fin < 0) return -1;
      j = fin;
      continue;
    }
    if (c === abre) prof++;
    else if (c === cierra && !(cierra === ">" && texto[j - 1] === "=")) {
      prof--;
      if (prof === 0) return j;
    }
  }
  return -1;
}

const saltarBlancos = (texto: string, i: number) => {
  let j = i;
  while (j < texto.length && /\s/.test(texto[j])) j++;
  return j;
};

/** Cada `paraEmpresa(...).collection(<argumento>)` del texto: el argumento tal como está escrito y el índice del `.` */
function aperturasPorEmpresa(limpio: string): Array<{ argumento: string; indice: number }> {
  const out: Array<{ argumento: string; indice: number }> = [];
  const re = /(?<![\w$])paraEmpresa\s*\(/g;
  for (let m = re.exec(limpio); m; m = re.exec(limpio)) {
    const finArgs = cierre(limpio, m.index + m[0].length - 1, "(", ")");
    if (finArgs < 0) continue;
    const punto = saltarBlancos(limpio, finArgs + 1);
    if (!/^\.collection(?![\w$])/.test(limpio.slice(punto, punto + 12))) continue;
    let k = saltarBlancos(limpio, punto + ".collection".length);
    if (limpio[k] === "<") {
      const finGenerico = cierre(limpio, k, "<", ">");
      if (finGenerico < 0) continue;
      k = saltarBlancos(limpio, finGenerico + 1);
    }
    if (limpio[k] !== "(") continue;
    const fin = cierre(limpio, k, "(", ")");
    if (fin < 0) continue;
    out.push({ argumento: limpio.slice(k + 1, fin).trim(), indice: punto });
  }
  return out;
}

/** Nombre → valores de cada `const <ID> = "<texto>"` del texto (con o sin `export`) */
function constantesDe(limpio: string): { todas: Map<string, Set<string>>; exportadas: Map<string, Set<string>> } {
  const todas = new Map<string, Set<string>>();
  const exportadas = new Map<string, Set<string>>();
  const re =
    /(?<![\w$.])(export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::\s*[\w$.]+\s*)?=\s*(?:"([^"\\\n]*)"|'([^'\\\n]*)'|`([^`\\]*)`)(?=[ \t]*(?:as[ \t]+const)?[ \t]*(?:[;,\r\n]|$))/g;
  for (let m = re.exec(limpio); m; m = re.exec(limpio)) {
    const valor = m[3] ?? m[4] ?? m[5];
    if (valor === undefined || (m[5] !== undefined && valor.includes("${"))) continue;
    for (const mapa of m[1] ? [todas, exportadas] : [todas]) {
      if (!mapa.has(m[2])) mapa.set(m[2], new Set());
      mapa.get(m[2])!.add(valor);
    }
  }
  return { todas, exportadas };
}

/** El texto de un argumento que es un literal (comillas simples, dobles o plantilla sin `${`), o `undefined` */
function literal(argumento: string): string | undefined {
  const m = /^(?:"([^"\\\n]*)"|'([^'\\\n]*)'|`([^`\\]*)`)$/.exec(argumento);
  if (!m) return undefined;
  if (m[3] !== undefined && m[3].includes("${")) return undefined;
  return m[1] ?? m[2] ?? m[3];
}

/**
 * Las colecciones por empresa de los archivos: `nombres` ordenados y sin repetir; `donde[nombre]` = `"<ruta>:<línea>"`
 * de cada apertura (la línea de `.collection`); `sinResolver` = `"<ruta>:<línea> · <argumento>"` de cada apertura cuyo
 * nombre no se pudo leer.
 */
export function coleccionesPorEmpresa(archivos: Fuente[]): { nombres: string[]; donde: Record<string, string[]>; sinResolver: string[] } {
  const limpios = archivos.map(({ ruta, texto }) => {
    const limpio = sinComentarios(texto);
    return { ruta, limpio, constantes: constantesDe(limpio) };
  });
  const donde: Record<string, string[]> = {};
  const sinResolver: string[] = [];

  const resolver = (ruta: string, argumento: string, propias: Map<string, Set<string>>): readonly string[] | undefined => {
    const lit = literal(argumento);
    if (lit !== undefined) return [lit];
    if (!/^[A-Za-z_$][\w$]*$/.test(argumento)) return undefined;
    const local = propias.get(argumento);
    if (local) return local.size === 1 ? [...local] : undefined;
    const fuera = limpios.filter((f) => f.ruta !== ruta && f.constantes.exportadas.has(argumento));
    if (fuera.length === 1) {
      const valores = fuera[0].constantes.exportadas.get(argumento)!;
      if (valores.size === 1) return [...valores];
    }
    if (fuera.length > 1) return undefined;
    return NOMBRES_POR_VARIABLE.find((f) => f.ruta === ruta && f.argumento === argumento)?.nombres;
  };

  for (const { ruta, limpio, constantes } of limpios) {
    for (const { argumento, indice } of aperturasPorEmpresa(limpio)) {
      const lugar = `${ruta}:${lineaDe(limpio, indice)}`;
      const nombres = resolver(ruta, argumento, constantes.todas);
      if (!nombres || nombres.length === 0) {
        sinResolver.push(`${lugar} · ${argumento}`);
        continue;
      }
      for (const nombre of nombres) {
        donde[nombre] ??= [];
        if (!donde[nombre].includes(lugar)) donde[nombre].push(lugar);
      }
    }
  }
  return { nombres: Object.keys(donde).sort(), donde, sinResolver };
}

/** El conjunto vigilado: los nombres sin las exclusiones con razón; `sinRazon` = las filas que no traen razón escrita */
export function vigiladas(
  nombres: readonly string[],
  excluidas: ReadonlyArray<{ nombre: string; razon: string }>,
): { vigiladas: string[]; sinRazon: string[] } {
  const conRazon = new Set(excluidas.filter((e) => e.razon.trim() !== "").map((e) => e.nombre));
  return {
    vigiladas: nombres.filter((n) => !conRazon.has(n)),
    sinRazon: excluidas.filter((e) => e.razon.trim() === "").map((e) => e.nombre),
  };
}

/** "<ruta>:<línea>" de cada `.collection(` fuera de `capabase_core/src/datos/` que rompe la lista blanca */
export function aperturasFueraDeDatos(archivos: Fuente[], porEmpresa: readonly string[]): string[] {
  const out: string[] = [];
  for (const { ruta, texto: original } of archivos) {
    if (ruta.startsWith("capabase_core/src/datos/")) continue;
    const texto = sinComentarios(original);
    const re = /\.collection\s*(?:<[^>]*>)?\s*\(\s*/g;
    for (let m = re.exec(texto); m; m = re.exec(texto)) {
      const resto = texto.slice(m.index + m[0].length);
      const lit = /^(["'`])([^"'`$\\\n]*)\1/.exec(resto);
      const ini = Math.max(texto.lastIndexOf(";", m.index), texto.lastIndexOf("{", m.index), texto.lastIndexOf("}", m.index));
      const enLaExpresion = texto.slice(ini + 1, m.index).includes("paraEmpresa(");
      const viola = lit ? porEmpresa.includes(lit[2]) : true;
      if (viola && !enLaExpresion) out.push(`${ruta}:${lineaDe(texto, m.index)}`);
    }
  }
  return out;
}

/** Los `.ts` de `capabase_core/src/`, con rutas `capabase_core/src/<...>.ts` */
export async function fuentesDelNucleo(): Promise<Fuente[]> {
  const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src");
  const archivos: Fuente[] = [];
  for (const rel of (await fs.readdir(src, { recursive: true })).sort()) {
    if (!rel.endsWith(".ts")) continue;
    archivos.push({ ruta: `capabase_core/src/${rel.split(path.sep).join("/")}`, texto: await fs.readFile(path.join(src, rel), "utf8") });
  }
  return archivos;
}
