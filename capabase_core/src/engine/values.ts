import type { FieldDef, FieldValue } from "../types";
import { cleanRut, formatDateLong, formatNumber, formatRut, parseDate, parseNumber } from "../util/chile";
import { normalizeText } from "../util/text";

/** Lleva un valor crudo leído de un documento a su forma canónica según el tipo de campo. */
export function normalizeValue(field: FieldDef, raw: unknown): FieldValue {
  if (raw === null || raw === undefined) return null;
  const leido = String(raw).trim();
  if (!leido || /^(n\/?a|-+|—|null|undefined|sin dato)$/i.test(leido)) return null;
  const s = fixedEquivalent(field, leido);
  switch (field.type) {
    case "number":
    case "money":
      return parseNumber(s, { keepZeros: !!field.keepDecimals });
    case "percent": {
      const n = parseNumber(s);
      if (n === null) return null;
      // 0,063 en una planilla significa 6,3 %
      if (!s.includes("%") && Math.abs(Number(n)) < 1 && Number(n) !== 0) return shiftDecimal(n, 2);
      return n;
    }
    case "date":
      return parseDate(s) ?? (/(mes|dia|día|fecha)/i.test(s) ? s.slice(0, 120) : null);
    case "rut": {
      const m = s.match(/\d{1,2}\.?\d{3}\.?\d{3}\s*-\s*[\dkK]/);
      return m ? formatRut(cleanRut(m[0])) : null;
    }
    case "email": {
      const m = s.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
      return m ? m[0].toLowerCase() : null;
    }
    case "boolean": {
      const n = normalizeText(s);
      if (/^(si|sí|s|yes|true|x|1)\b/.test(n)) return "true";
      if (/^(no|n|false|0)\b/.test(n)) return "false";
      return null;
    }
    case "enum": {
      const n = normalizeText(s);
      const opts = field.options ?? [];
      const exact = opts.find((o) => normalizeText(o) === n);
      if (exact) return exact;
      const partial = opts.find((o) => n.includes(normalizeText(o)) || normalizeText(o).includes(n));
      return partial ?? s.slice(0, 80);
    }
    // #93: un texto nunca se corta en silencio; su máximo lo hace cumplir quien guarda (`overLength`)
    default:
      return s;
  }
}

/** Tarea #95: el valor de `valueMap` cuya clave es igual al texto (sin mayúsculas, tildes ni espacios de los bordes); si no hay, el texto */
function fixedEquivalent(field: FieldDef, s: string): string {
  if (!field.valueMap) return s;
  const n = normalizeText(s);
  const par = Object.entries(field.valueMap).find(([clave]) => normalizeText(clave) === n);
  return par ? par[1] : s;
}

/** Máximo de caracteres de un `longtext` (#93) */
export const MAX_LONGTEXT = 30_000;
/** Máximo de caracteres de un `text` (#93) */
export const MAX_TEXT = 300;

/** El máximo de caracteres del tipo (`longtext` y `text`); los demás tipos no tienen */
export function maxLength(field: Pick<FieldDef, "type">): number | undefined {
  return field.type === "longtext" ? MAX_LONGTEXT : field.type === "text" ? MAX_TEXT : undefined;
}

/** El largo de un texto que se pasa del máximo de su tipo, con ese máximo; `null` si cabe o el tipo no tiene máximo */
export function overLength(field: Pick<FieldDef, "type">, value: FieldValue | undefined): { length: number; max: number } | null {
  const max = maxLength(field);
  if (max === undefined || typeof value !== "string" || value.length <= max) return null;
  return { length: value.length, max };
}

/** El 400 de un texto escrito que se pasa (#93 · S1): rótulo, largo y máximo, sin repetir el texto */
export function tooLongMessage(label: string, o: { length: number; max: number }): string {
  return `${label}: el texto tiene ${formatNumber(o.length)} caracteres y el máximo es ${formatNumber(o.max)}. Acórtalo y vuelve a guardar.`;
}

/** El aviso de un texto leído que se pasa (#93 · S2): queda entero y por confirmar */
export function tooLongReadNote(o: { length: number; max: number }): string {
  return `El texto leído tiene ${formatNumber(o.length)} caracteres, más que el máximo de ${formatNumber(o.max)}. Revísalo completo antes de confirmar.`;
}

/** Una lista que llega como lista o como su texto JSON (campos `refs` y `rows` de un mantenedor, RF-61); otra cosa, vacía */
export function listFrom(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Ids de `refs` sin repetidos, en el orden recibido (solo textos no vacíos) */
export function refsFrom(raw: unknown): string[] {
  const ids = listFrom(raw)
    .filter((x): x is string => typeof x === "string")
    .map((x) => x.trim())
    .filter(Boolean);
  return [...new Set(ids)];
}

/**
 * Filas de un campo `rows` (RF-61): cada fila conserva solo las claves de `columns`, normalizadas por columna; una fila
 * con todas sus columnas vacías se descarta. Devuelve también la primera columna obligatoria vacía de una fila con datos
 * y la primera columna cuyo texto se pasa de su máximo (#93), con su largo.
 */
export function rowsFrom(
  columns: FieldDef[],
  raw: unknown,
): { rows: Array<Record<string, string>>; missing?: FieldDef; tooLong?: { column: FieldDef; length: number; max: number } } {
  const rows: Array<Record<string, string>> = [];
  let tooLong: { column: FieldDef; length: number; max: number } | undefined;
  for (const r of listFrom(raw)) {
    if (!r || typeof r !== "object" || Array.isArray(r)) continue;
    const row: Record<string, string> = {};
    for (const c of columns) {
      const v = (r as Record<string, unknown>)[c.key];
      if (v === undefined || v === null || v === "") continue;
      const n = normalizeValue(c, v);
      const largo = tooLong ? null : overLength(c, n);
      if (largo) tooLong = { column: c, ...largo };
      if (n) row[c.key] = n;
    }
    if (!Object.keys(row).length) continue;
    const missing = columns.find((c) => c.required && !row[c.key]);
    if (missing) return { rows, missing, ...(tooLong ? { tooLong } : {}) };
    rows.push(row);
  }
  return tooLong ? { rows, tooLong } : { rows };
}

/** Corre la coma decimal: shiftDecimal("0.063", 2) → "6.3" (sin errores de punto flotante) */
export function shiftDecimal(canonical: string, places: number): string {
  const neg = canonical.startsWith("-");
  let [i, d = ""] = (neg ? canonical.slice(1) : canonical).split(".");
  d = d.padEnd(places, "0");
  const ni = (i + d.slice(0, places)).replace(/^0+(?=\d)/, "");
  const nd = d.slice(places).replace(/0+$/, "");
  return `${neg ? "-" : ""}${ni}${nd ? "." + nd : ""}`;
}

/** Valor listo para mostrar o insertar en un documento (es-CL). */
export function displayValue(field: FieldDef | undefined, value: FieldValue): string {
  if (value === null || value === undefined || value === "") return "";
  if (!field) return value;
  switch (field.type) {
    case "number":
    case "money":
      return formatNumber(value, field.decimals, { keepZeros: !!field.keepDecimals });
    case "percent":
      return `${formatNumber(value, field.decimals)}%`;
    case "date":
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDateLong(value) : value;
    case "rut":
      return formatRut(value);
    case "boolean":
      return value === "true" ? "Sí" : value === "false" ? "No" : value;
    default:
      return value;
  }
}

/** ¿El campo está visible según su condición showIf? */
export function isFieldActive(field: FieldDef, values: Record<string, FieldValue>): boolean {
  if (!field.showIf) return true;
  const v = values[field.showIf.key] ?? "";
  const eq = Array.isArray(field.showIf.equals) ? field.showIf.equals : [field.showIf.equals];
  return eq.includes(v ?? "");
}

/**
 * Tramos de página del texto de un PDF según las marcas `[Página N]` que escribe el lector (`readers/index.ts`): cada
 * tramo va desde su marca hasta la siguiente (o el final). Sin marcas, lista vacía. Puro: sirve en el navegador (RF-65).
 */
export function pageSpans(text: string): Array<{ page: number; from: number; to: number }> {
  const marcas = [...text.matchAll(/\[P[áa]gina (\d+)\]/g)];
  return marcas.map((m, i) => ({ page: Number(m[1]), from: m.index!, to: i + 1 < marcas.length ? marcas[i + 1].index! : text.length }));
}

/** ¿El nombre es de una imagen? (los formatos de imagen que la app acepta: png, jpg, jpeg y webp) */
export function isImageName(name: string): boolean {
  return /\.(png|jpe?g|webp)$/i.test(name);
}
