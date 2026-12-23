/**
 * Origen y nivel de un dato leído (RF-65). Reglas fijas, sin IA (ADR-009): la página sale de la marca `[Página N]` que
 * escribe el lector de PDF, y el nivel cuenta tres reglas (cita literal, formato válido y acuerdo entre documentos).
 * Puro: sirve en el servidor y en el navegador.
 */
import type { FieldDef, FieldValue, ReadingLevel } from "../types";
import { cleanRut, isValidRut } from "../util/chile";
import { normalizeText } from "../util/text";
import { pageSpans } from "./values";

/** Igualdad por tipo de dos valores canónicos: la misma de las validaciones cruzadas (RF-64), no una copia */
export { sameValue } from "./cross-check";


/** ¿La cita aparece en el texto, sin contar mayúsculas, tildes ni espacios repetidos? Sin cita o sin texto, no */
export function quoteInText(text: string, quote: string | null | undefined): boolean {
  const q = quote ? normalizeText(quote) : "";
  return !!q && normalizeText(text).includes(q);
}

/** Página de la cita: la de la marca `[Página N]` previa a ella. Sin marcas, sin cita o si no está, `undefined` */
export function pageOf(text: string, quote: string | undefined): number | undefined {
  const q = quote ? normalizeText(quote) : "";
  if (!q) return undefined;
  return pageSpans(text).find((s) => normalizeText(text.slice(s.from, s.to)).includes(q))?.page;
}

const NUMERO = /^-?\d+(\.\d+)?$/;
const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** ¿El valor canónico tiene un formato válido para su tipo? (las comprobaciones de `validate`, más fecha, booleano y opción) */
export function validFormat(field: FieldDef, value: FieldValue): boolean {
  if (value === null || value === undefined || !value.trim()) return false;
  switch (field.type) {
    case "rut":
      return isValidRut(cleanRut(value));
    case "money":
    case "number":
    case "percent":
      return NUMERO.test(value);
    case "date": {
      const m = FECHA.exec(value);
      if (!m) return false;
      const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
      return d.toISOString().slice(0, 10) === value;
    }
    case "boolean":
      return value === "true" || value === "false";
    case "enum":
      return !field.options?.length || field.options.includes(value);
    default:
      return true;
  }
}

/** Nivel: las tres reglas → alto; dos → medio; una o ninguna → bajo */
export function readingLevel(r: { literal: boolean; validFormat: boolean; agreement: boolean }): ReadingLevel {
  const cumple = [r.literal, r.validFormat, r.agreement].filter(Boolean).length;
  return cumple === 3 ? "alto" : cumple === 2 ? "medio" : "bajo";
}
