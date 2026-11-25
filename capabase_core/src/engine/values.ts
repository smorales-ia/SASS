import type { FieldDef, FieldValue } from "../types";
import { cleanRut, formatDateLong, formatNumber, formatRut, parseDate, parseNumber } from "../util/chile";
import { normalizeText } from "../util/text";

/** Lleva un valor crudo leído de un documento a su forma canónica según el tipo de campo. */
export function normalizeValue(field: FieldDef, raw: unknown): FieldValue {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s || /^(n\/?a|-+|—|null|undefined|sin dato)$/i.test(s)) return null;
  switch (field.type) {
    case "number":
    case "money":
      return parseNumber(s);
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
    case "longtext":
      return s.slice(0, 4000);
    default:
      return s.slice(0, 300);
  }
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
      return formatNumber(value, field.decimals);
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
