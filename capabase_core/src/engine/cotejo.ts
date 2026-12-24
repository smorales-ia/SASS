/**
 * Cotejo de un documento externo contra los datos aprobados (#66 RF-68): qué datos se cotejan y cuándo un dato «calza».
 * Un dato calza solo si aparece completo en el documento; lo que no se puede comprobar queda `unreadable`, nunca como
 * coincidente. Funciones puras, sin imports de Node propios. `compareFieldList` y `compareFieldsFor` viven en `types.ts`
 * y se reexportan aquí: el SDK del navegador las toma de allá, porque el lector por rótulo (`ai/heuristic.ts`) arrastra
 * un módulo de Node que el build de la pantalla no admite.
 */
import type { CompareStatus, FieldDef } from "../types";
import { findField } from "../ai/heuristic";
import { cleanRut, equalDecimals, formatNumber, formatRut, parseNumber } from "../util/chile";
import { normalizeText } from "../util/text";
import { displayValue } from "./values";

export { compareFieldList, compareFieldsFor } from "../types";

/**
 * Resultado de un dato: `text` es el texto leído del documento, con sus saltos de línea; `ai` ausente o `null` = cotejo
 * sin IA. Con IA, lo que devuelve el modelo se comprueba en el texto: si no aparece completo, queda `unreadable`.
 */
export function compareItem(
  def: FieldDef,
  raw: string,
  text: string,
  ai?: { found: string | null; quote?: string | null } | null,
): { found: string | null; quote?: string; status: CompareStatus } {
  const doc = lineText(text);
  if (ai) {
    const found = ai.found ?? null;
    if (found === null) return { found: null, status: "unreadable" };
    const quote = ai.quote ?? undefined;
    if (!sameExpected(def, raw, found)) return { found, quote, status: "mismatch" };
    return completeHit(def, raw, doc) ? { found, quote, status: "match" } : { found: null, status: "unreadable" };
  }
  const hit = completeHit(def, raw, doc);
  if (hit) {
    const quote = text.replace(/\s+/g, " ").trim().slice(Math.max(0, hit.index - 60), hit.index + hit.found.length + 60);
    return { found: hit.found, quote, status: sameExpected(def, raw, hit.found) ? "match" : "mismatch" };
  }
  const f = findField(def, [{ fileId: "cotejo", name: "cotejo", text }]);
  if (!f) return { found: null, status: "unreadable" };
  const found = displayValue(def, f.value);
  if (!sameExpected(def, raw, found)) return { found, quote: f.quote, status: "mismatch" };
  // El lector por rótulo recorta un RUT dentro de otro y acepta una opción a medias: su igualdad no prueba que el dato
  // esté completo (la forma completa ya la vio `completeHit`), así que queda para revisar
  if (def.type === "rut" || def.type === "enum") return { found: null, status: "unreadable" };
  return { found, quote: f.quote, status: "match" };
}

/** Formas en que el valor guardado puede aparecer escrito en el documento */
function variantsOf(def: FieldDef, raw: string): string[] {
  switch (def.type) {
    case "money":
    case "number":
    case "percent": {
      const n = parseNumber(raw);
      if (!n) return [raw];
      const dec = (n.split(".")[1] ?? "").length;
      return [formatNumber(n, def.decimals), formatNumber(n), formatNumber(n, Math.max(2, dec)), n.replace(".", ","), n];
    }
    case "rut":
      return [formatRut(raw), cleanRut(raw).replace(/(.)$/, "-$1")];
    case "enum":
      // "Soltero(a)" aparece en prosa como "soltera" o "soltero": se busca la raíz
      return [displayValue(def, raw), raw, enumStem(raw)].filter((x) => x.length >= 4);
    default:
      return [displayValue(def, raw), raw];
  }
}

function enumStem(v: string): string {
  const n = normalizeText(v).replace(/\((a|o|as|os)\)/g, "").trim();
  return n.length > 5 ? n.slice(0, -1) : n;
}

/** Texto normalizado como `normalizeText`, pero con un `\n` donde el original tenía un salto de línea (mismas posiciones) */
interface LineText {
  /** Igual a `normalizeText(text)` */
  flat: string;
  /** El mismo texto, con `\n` en vez del espacio que reemplazó a un salto de línea */
  lines: string;
}

function lineText(text: string): LineText {
  const lines = text
    .trim()
    .split(/\s*\n\s*/)
    .map(normalizeText)
    .join("\n");
  return { flat: lines.replace(/\n/g, " "), lines };
}

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const NUMERIC_TYPES = new Set<FieldDef["type"]>(["rut", "money", "number", "percent", "date"]);
const isWordChar = (c: string | undefined) => !!c && LETTER_OR_DIGIT.test(c);
const isDigit = (c: string | undefined) => !!c && /\d/.test(c);

/** ¿La ocurrencia `[start, end)` del texto está completa según el tipo del dato? (R1, R2 y R3 de RF-68) */
function isComplete(def: FieldDef, expectedShown: string, doc: LineText, start: number, end: number): boolean {
  const { flat, lines } = doc;
  // R1: ni letra ni dígito pegados a la ocurrencia
  if (isWordChar(flat[start - 1]) || isWordChar(flat[end])) return false;
  // R2: un número, RUT o fecha no sigue ni continúa otro número («1.111.111-1» dentro de «11.111.111-1», «2.400» de «2.400,50»)
  if (NUMERIC_TYPES.has(def.type)) {
    if ((flat[start - 1] === "." || flat[start - 1] === ",") && isDigit(flat[start - 2])) return false;
    if ((flat[end] === "." || flat[end] === "," || flat[end] === "-") && isDigit(flat[end + 1])) return false;
  }
  // R3: un texto de más de una palabra no sigue con otra palabra en la misma línea («Juan Prueba» de «Juan Prueba Soto»)
  if ((def.type === "text" || def.type === "longtext") && normalizeText(expectedShown).split(" ").length > 1) {
    let k = end;
    while (lines[k] === " ") k++;
    if (k < lines.length && lines[k] !== "\n" && isWordChar(lines[k])) return false;
  }
  return true;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Una opción calza como palabra entera: el valor mostrado, el guardado o la raíz seguida de a, o, as u os */
function enumPattern(def: FieldDef, raw: string): string {
  const whole = [displayValue(def, raw), raw].map((v) => escapeRegex(normalizeText(v))).filter(Boolean);
  const stem = enumStem(raw);
  return [...whole, ...(stem ? [`${escapeRegex(stem)}(?:a|o|as|os)`] : [])].join("|");
}

/** La primera ocurrencia completa de alguna forma del valor guardado; `found` es lo que dice el documento */
function completeHit(def: FieldDef, raw: string, doc: LineText): { found: string; index: number } | null {
  const shown = displayValue(def, raw);
  if (def.type === "enum") {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${enumPattern(def, raw)})(?![\\p{L}\\p{N}])`, "gu");
    for (const m of doc.flat.matchAll(re)) {
      if (isComplete(def, shown, doc, m.index, m.index + m[0].length)) return { found: m[0], index: m.index };
    }
    return null;
  }
  for (const v of variantsOf(def, raw)) {
    const nv = normalizeText(v);
    if (!nv) continue;
    for (let i = doc.flat.indexOf(nv); i >= 0; i = doc.flat.indexOf(nv, i + 1)) {
      if (isComplete(def, shown, doc, i, i + nv.length)) return { found: v, index: i };
    }
  }
  return null;
}

/** Igualdad exacta entre el valor guardado y lo encontrado: sin inclusión de un texto en otro */
function sameExpected(def: FieldDef, expectedRaw: string, found: string): boolean {
  switch (def.type) {
    case "money":
    case "number":
    case "percent":
      return equalDecimals(expectedRaw, parseNumber(found));
    case "rut":
      return cleanRut(expectedRaw) === cleanRut(found);
    case "enum":
      return new RegExp(`^(?:${enumPattern(def, expectedRaw)})$`, "u").test(normalizeText(found));
    case "date": {
      const n = normalizeText(found);
      return n === normalizeText(displayValue(def, expectedRaw)) || n === normalizeText(expectedRaw);
    }
    default:
      return normalizeText(found) === normalizeText(displayValue(def, expectedRaw));
  }
}
