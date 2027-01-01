import type { FieldDef, FieldValue, Issue, Job, OutputTemplate, Pack, RenderContext, TemplateData, ValidationRule } from "../types";
import { cleanRut, formatDateLong, formatDateWords, formatNumber, isValidRut, numberToWords, numberToWordsFixed, rutToWords } from "../util/chile";
import { nest } from "../util/misc";
import { displayValue, isFieldActive } from "./values";
import { crossCheckIssues } from "./cross-check";

export function templateFields(pack: Pack, template: OutputTemplate): FieldDef[] {
  if (!template.fields?.length) return [];
  const map = new Map(pack.fields.map((f) => [f.key, f]));
  return template.fields.map((k) => {
    const f = map.get(k);
    if (!f) throw new Error(`La plantilla ${template.id} usa el campo desconocido "${k}"`);
    return f;
  });
}

export function currentValues(job: Job): Record<string, FieldValue> {
  return Object.fromEntries(Object.entries(job.fields).map(([k, s]) => [k, s.value]));
}

/** "Unidades de Fomento" es femenino: los montos en UF se leen "doscientas" */
function isFeminineUnit(f: FieldDef) {
  return /^(uf|unidades)/i.test(f.unit ?? "");
}

/**
 * Datos para rellenar una plantilla: cada campo en tres variantes
 *   x          valor formateado es-CL ("1.650,00")  · booleanos como true/false reales
 *   x_raw      valor canónico ("1650")
 *   x_palabras monto en palabras ("mil seiscientas cincuenta")  (number/money/percent) · RUT en palabras (rut)
 *   x_larga    fecha larga ("23 de enero de 2026") · x_palabras fecha en palabras
 */
export function buildTemplateData(job: Job, fields: FieldDef[], ctx: RenderContext): TemplateData {
  const flat: Record<string, unknown> = {};
  const values = currentValues(job);
  for (const f of fields) {
    const v = values[f.key] ?? null;
    const active = isFieldActive(f, values);
    const val = active ? v : null;
    switch (f.type) {
      case "boolean":
        flat[f.key] = val === "true";
        break;
      case "number":
      case "money":
      case "percent": {
        const keepZeros = f.type !== "percent" && !!f.keepDecimals;
        flat[f.key] = val === null ? null : formatNumber(val, f.decimals, { keepZeros });
        flat[`${f.key}_raw`] = val;
        flat[`${f.key}_palabras`] = val === null ? null : amountWords(val, f);
        // tarea #95: la etiqueta corta de un monto, sin decimales si es entero («250»); si no, la misma que `<clave>`
        if (f.type === "money") flat[`${f.key}_corto`] = val === null ? null : isWhole(val) ? formatNumber(val.split(".")[0]) : flat[f.key];
        break;
      }
      case "date":
        flat[f.key] = val === null ? null : /^\d{4}-\d{2}-\d{2}$/.test(val) ? formatDateLong(val) : val;
        flat[`${f.key}_raw`] = val;
        flat[`${f.key}_palabras`] = val && /^\d{4}-\d{2}-\d{2}$/.test(val) ? formatDateWords(val) : val;
        break;
      case "rut":
        flat[f.key] = val === null ? null : displayValue(f, val);
        flat[`${f.key}_palabras`] = rutToWords(val);
        break;
      default:
        flat[f.key] = val === null ? null : displayValue(f, val);
        if (f.type === "enum" && val) flat[`${f.key}_es`] = { [slug(val)]: true };
    }
  }
  const data = nest(flat);
  data.catalogos = ctx.catalogs;
  data.hoy = formatDateLong(ctx.now.toISOString().slice(0, 10));
  data.hoy_palabras = formatDateWords(ctx.now.toISOString().slice(0, 10));
  data.trabajo = { nombre: job.name, id: job.id };
  return data;
}

/** ¿El canónico no tiene decimales distintos de cero? («250», «250.00»; no «250.5») */
function isWhole(val: string): boolean {
  const dec = val.split(".")[1];
  return !dec || /^0+$/.test(dec);
}

/** En palabras: sin decimales si son cero ("dos mil cuatrocientas"); si no, con los decimales del campo ("ciento trece coma treinta") */
function amountWords(val: string, f: FieldDef): string {
  const o = { feminine: isFeminineUnit(f) };
  const dec = val.split(".")[1];
  if (!dec || /^0+$/.test(dec)) return numberToWords(val.split(".")[0], o);
  return f.decimals && dec.length < f.decimals ? numberToWordsFixed(val, f.decimals, o) : numberToWords(val, o);
}

export function slug(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

/** ¿El campo es obligatorio para este trabajo? Un `required` que la matriz vigente no usa (`unused`, tarea #95) no lo es */
export function isRequiredFor(f: FieldDef, unused: readonly string[] = []): boolean {
  return !!f.required && !unused.includes(f.key);
}

/** El aviso «Falta …» de un obligatorio vacío */
export function requiredIssue(f: FieldDef): Issue {
  return { level: "error", field: f.key, code: "requerido", message: `Falta ${f.label.toLowerCase()}` };
}

/** Los avisos «Falta …» de los obligatorios activos y vacíos del trabajo, con los que la matriz no usa fuera (tarea #95) */
export function requiredIssues(job: Job, fields: FieldDef[], unused: readonly string[] = []): Issue[] {
  const values = currentValues(job);
  return fields.filter((f) => isFieldActive(f, values) && isRequiredFor(f, unused) && isEmpty(values[f.key])).map(requiredIssue);
}

function isEmpty(v: FieldValue | undefined): boolean {
  return v === null || v === undefined || v === "";
}

/**
 * Tarea #95: las claves de la plantilla que la matriz no usa (`missingTags` de la vigente que se usaría) y ninguna regla
 * de la plantilla necesita (`ValidationRule.fields`), en el orden de `fields` de la plantilla
 */
export function unusedFieldsOf(template: OutputTemplate, rules: ValidationRule[], missingTags: readonly string[]): string[] {
  const needed = new Set(rules.filter((r) => !r.templates || r.templates.includes(template.id)).flatMap((r) => r.fields ?? []));
  return (template.fields ?? []).filter((k) => missingTags.includes(k) && !needed.has(k));
}

/**
 * Validaciones básicas + reglas del pack + cruces entre documentos (RF-64, de `job.crossChecks` y `job.files`). `unused`:
 * las claves que la matriz vigente no usa (tarea #95), que no dan «Falta …»
 */
export function validate(job: Job, fields: FieldDef[], rules: ValidationRule[], ctx: RenderContext, unused: readonly string[] = []): Issue[] {
  const issues: Issue[] = [];
  const values = currentValues(job);
  for (const f of fields) {
    if (!isFieldActive(f, values)) continue;
    const v = values[f.key];
    if (isEmpty(v)) {
      if (isRequiredFor(f, unused)) issues.push(requiredIssue(f));
      continue;
    }
    if (!v) continue;
    if (f.type === "rut" && !isValidRut(cleanRut(v))) issues.push({ level: "error", field: f.key, code: "rut", message: `${f.label}: el RUT ${v} no es válido (dígito verificador)` });
    if (f.type === "enum" && f.options?.length && !f.options.includes(v)) issues.push({ level: "warning", field: f.key, code: "opcion", message: `${f.label}: "${v}" no es una opción conocida` });
    if ((f.type === "money" || f.type === "number") && !/^-?\d+(\.\d+)?$/.test(v)) issues.push({ level: "error", field: f.key, code: "numero", message: `${f.label}: "${v}" no es un número` });
  }
  for (const r of rules) {
    if (r.templates && !r.templates.includes(job.templateId)) continue;
    try {
      issues.push(...r.check(values, ctx));
    } catch (e) {
      issues.push({ level: "warning", code: r.id, message: `No se pudo verificar: ${r.description}` });
    }
  }
  // Diferencias entre documentos e insumos de otra persona (RF-64)
  issues.push(...crossCheckIssues(job, fields, values));
  return issues;
}
