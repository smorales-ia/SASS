import { displayValue, formatDateShort, formatNumber, formatRut, isValidRut } from "@capabase/core";
import type { FieldDef, FieldState, Job } from "@capabase/core/client";

export type PackField = Omit<FieldDef, "aliases" | "hint">;

/** Valor canónico → texto editable en el formulario (es-CL) */
export function toEditable(field: PackField, value: string | null | undefined): string {
  if (value === null || value === undefined) return "";
  switch (field.type) {
    case "money":
    case "number":
      // tarea #95: con keepDecimals se ven (y se vuelven a guardar) los ceros a la derecha del valor guardado
      return formatNumber(value, field.decimals, { keepZeros: !!field.keepDecimals });
    case "percent":
      return formatNumber(value, field.decimals);
    case "rut":
      return formatRut(value);
    case "date":
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDateShort(value) : value;
    default:
      return value;
  }
}

/** Texto del formulario → lo que se envía al servidor (el servidor normaliza) */
export function toSubmit(field: PackField, draft: string): string | null {
  const s = draft.trim();
  if (!s) return null;
  switch (field.type) {
    case "percent":
      // con "%" explícito el servidor no interpreta 0,5 como 50 %
      return s.includes("%") ? s : `${s}%`;
    case "rut":
      return formatRut(s);
    default:
      return s;
  }
}

export function rutProblem(field: PackField, draft: string): string | null {
  if (field.type !== "rut" || !draft.trim()) return null;
  return isValidRut(draft) ? null : "El dígito verificador no calza: revisa el RUT";
}

export function shownValue(field: PackField | undefined, value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "vacío";
  const v = displayValue(field as FieldDef | undefined, value);
  return field?.unit && field.type !== "percent" ? `${v} ${field.unit}` : v;
}

export function currentValues(job: Job): Record<string, string | null> {
  return Object.fromEntries(Object.entries(job.fields).map(([k, f]) => [k, f.value]));
}

export function isDoubtful(state: FieldState | undefined): boolean {
  if (!state) return false;
  return (state.origin === "ai" || state.origin === "heuristic") && !!state.value && state.confidence < 0.7;
}
