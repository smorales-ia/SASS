/**
 * Validaciones cruzadas entre documentos (RF-64). Reglas fijas, sin IA: cada dato declarado se lee en cada documento
 * por separado con el lector local (`findField`), y se compara con igualdad tolerante a la forma (montos con
 * `equalDecimals`, RUT limpio, textos sin mayúsculas, tildes ni espacios repetidos). Cuando no se puede saber de quién
 * es un dato, no se compara ni se avisa: nunca se adivina.
 */
import type { CrossCheck, CrossCheckConfig, FieldDef, FieldValue, Issue, Job } from "../types";
import { type Found, type SourceDoc, findField } from "../ai/heuristic";
import { cleanRut, equalDecimals, formatRut } from "../util/chile";
import { normalizeText } from "../util/text";
import { displayValue, isFieldActive } from "./values";

/** ¿Dos valores canónicos del mismo dato dicen lo mismo? */
export function sameValue(field: FieldDef | undefined, a: string, b: string): boolean {
  if (a === b) return true;
  switch (field?.type) {
    case "money":
    case "number":
    case "percent":
      return equalDecimals(a, b);
    case "rut":
      return cleanRut(a) === cleanRut(b);
    case "text":
    case "longtext":
      return normalizeText(a) === normalizeText(b);
    default:
      return false;
  }
}

/** Valor como se muestra en un aviso: el formato es-CL del dato y su unidad (salvo en un porcentaje) */
export function shownCrossValue(field: FieldDef | undefined, value: string): string {
  const v = displayValue(field, value);
  return field?.unit && field.type !== "percent" ? `${v} ${field.unit}` : v;
}

/**
 * Lecturas del lector local de un dato en un documento: una por línea (o por fila de planilla). `fields` son los
 * campos de la plantilla: el rótulo de otro campo no da lectura a este (tarea #94).
 */
function readings(field: FieldDef, doc: SourceDoc, fields: FieldDef[]): Found[] {
  const aliases = (field.aliases ?? []).map(normalizeText).filter(Boolean);
  if (!aliases.length) return [];
  const out: Found[] = [];
  const one = (d: SourceDoc) => findField(field, [d], fields);
  if (doc.tables?.length) {
    for (const sheet of doc.tables) for (const row of sheet) {
      if (!aliases.some((a) => row.some((c) => normalizeText(c).includes(a)))) continue;
      const f = one({ ...doc, text: "", tables: [[row]] });
      if (f) out.push(f);
    }
    return out;
  }
  const lines = doc.text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nline = normalizeText(line);
    if (!nline || !aliases.some((a) => nline.includes(a))) continue;
    let f = one({ ...doc, tables: undefined, text: line });
    if (!f) {
      // «Rótulo» en una línea y el valor en la siguiente: vale solo la lectura que parte en esta línea
      const next = lines.slice(i + 1).find((l) => l.trim());
      const g = next ? one({ ...doc, tables: undefined, text: `${line}\n${next}` }) : null;
      if (g && g.quote.startsWith(`${line.trim()} `)) f = g;
    }
    if (f) out.push(f);
  }
  return out;
}

/** Confianza mínima de una lectura del lector local para contar en los cruces (RF-64) y en el acuerdo del nivel (RF-65) */
export const CONFIANZA_MINIMA_DE_LECTURA = 0.5;

const AMBIGUA = Symbol("ambigua");
type Lectura = { value: string; quote: string } | null | typeof AMBIGUA;

/**
 * El valor de un dato en un documento: el de mayor confianza; si las de mayor confianza difieren, ambigua. Las lecturas
 * débiles (confianza < 0,5, p. ej. «Monto Subsidio Base: 500» al buscar «Monto Subsidio») no cuentan: no se adivina.
 */
function readOne(field: FieldDef, doc: SourceDoc, fields: FieldDef[]): Lectura {
  const rs = readings(field, doc, fields).filter((r): r is Found & { value: string } => !!r.value && r.confidence >= CONFIANZA_MINIMA_DE_LECTURA);
  if (!rs.length) return null;
  const top = Math.max(...rs.map((r) => r.confidence));
  const best = rs.filter((r) => r.confidence === top);
  if (best.some((r) => !sameValue(field, r.value, best[0].value))) return AMBIGUA;
  return { value: best[0].value, quote: best[0].quote };
}

type Dueno = { kind: "principal" } | { kind: "persona"; fields: Record<string, string> } | { kind: "otra" } | { kind: "sin" };

/**
 * Cruza los datos declarados entre documentos. `fields` son los campos de la plantilla de la operación y `values` sus
 * valores actuales. Devuelve las diferencias (un valor por documento, en el orden de `docs`) y el RUT de identidad
 * leído en cada documento de un tipo declarado (solo si la lectura no es ambigua).
 */
export function crossCheck(
  config: CrossCheckConfig,
  fields: FieldDef[],
  docs: SourceDoc[],
  values: Record<string, FieldValue>,
): { checks: CrossCheck[]; identities: Record<string, string> } {
  const defs = new Map(fields.map((f) => [f.key, f]));
  const active = (key: string) => {
    const f = defs.get(key);
    return !!f && isFieldActive(f, values);
  };
  const conValor = (key: string) => active(key) && !!values[key];
  const cache = new Map<string, Lectura>();
  const leer = (field: FieldDef, doc: SourceDoc) => {
    const k = `${field.key}\u0000${doc.fileId}`;
    if (!cache.has(k)) cache.set(k, readOne(field, doc, fields));
    return cache.get(k)!;
  };

  // Identidad de cada documento de un tipo declarado
  const declarados = new Set(config.fields.flatMap((f) => f.documentTypes));
  const idDef = config.identityField ? defs.get(config.identityField) : undefined;
  const identities: Record<string, string> = {};
  if (idDef) {
    for (const d of docs) {
      if (!d.documentType || !declarados.has(d.documentType)) continue;
      const r = leer(idDef, d);
      if (r && r !== AMBIGUA) identities[d.fileId] = r.value;
    }
  }

  // Dueño de cada documento frente a los RUT de la operación
  const principal = config.identityField && conValor(config.identityField) ? cleanRut(values[config.identityField]!) : null;
  const personas = (config.people ?? []).filter((p) => conValor(p.identityField)).map((p) => ({ ...p, rut: cleanRut(values[p.identityField]!) }));
  const ruts = new Set(fields.filter((f) => f.type === "rut" && conValor(f.key)).map((f) => cleanRut(values[f.key]!)));
  if (principal) ruts.add(principal);
  for (const p of personas) ruts.add(p.rut);
  const dueno = (d: SourceDoc): Dueno => {
    const id = identities[d.fileId];
    if (!id || !ruts.size) return { kind: "sin" };
    const c = cleanRut(id);
    if (principal && c === principal) return { kind: "principal" };
    const p = personas.find((x) => x.rut === c);
    if (p) return { kind: "persona", fields: p.fields };
    return { kind: "otra" };
  };
  const duenos = docs.map(dueno);
  // Con una persona adicional, un documento sin dueño no aporta los datos de persona: no se sabe de quién son
  const dePersona = new Set(personas.flatMap((p) => Object.keys(p.fields)));

  const aportes = new Map<string, Array<{ i: number; value: string; fileId: string; fileName: string; quote: string }>>();
  for (const cf of config.fields) {
    const def = defs.get(cf.key);
    if (!def) continue;
    docs.forEach((d, i) => {
      if (!d.documentType || !cf.documentTypes.includes(d.documentType)) return;
      const o = duenos[i];
      let destino: string | undefined;
      if (o.kind === "principal") destino = cf.key;
      else if (o.kind === "persona") destino = o.fields[cf.key] ?? cf.key;
      else if (o.kind === "sin") destino = dePersona.has(cf.key) ? undefined : cf.key;
      if (!destino || !active(destino)) return;
      const r = leer(def, d);
      if (!r || r === AMBIGUA) return;
      const lista = aportes.get(destino) ?? [];
      lista.push({ i, value: r.value, fileId: d.fileId, fileName: d.name, quote: r.quote });
      aportes.set(destino, lista);
    });
  }

  const checks: CrossCheck[] = [];
  for (const [field, lista] of aportes) {
    const def = defs.get(field);
    lista.sort((a, b) => a.i - b.i);
    if (!lista.some((v) => !sameValue(def, v.value, lista[0].value))) continue;
    checks.push({ field, values: lista.map(({ value, fileId, fileName, quote }) => ({ value, fileId, fileName, quote })) });
  }
  return { checks, identities };
}

/** ¿La diferencia guardada se leyó igual (mismos archivos y valores)? Así una elección se conserva al recalcular */
export function sameReadings(a: CrossCheck, b: CrossCheck): boolean {
  return a.values.length === b.values.length && a.values.every((v, i) => v.fileId === b.values[i].fileId && v.value === b.values[i].value);
}

/**
 * Avisos de RF-64: `cruce` por cada diferencia sin elegir y `otra-persona` por cada archivo cuyo RUT de identidad no es
 * ninguno de la operación y nadie confirmó. Los dos son `error`: bloquean aprobar.
 */
export function crossCheckIssues(job: Job, fields: FieldDef[], values: Record<string, FieldValue>): Issue[] {
  const defs = new Map(fields.map((f) => [f.key, f]));
  const issues: Issue[] = [];
  for (const c of job.crossChecks ?? []) {
    if (c.chosen) continue;
    const def = defs.get(c.field);
    if (def && !isFieldActive(def, values)) continue;
    const grupos: Array<{ value: string; names: string[] }> = [];
    for (const v of c.values) {
      const g = grupos.find((x) => sameValue(def, x.value, v.value));
      if (g) {
        if (!g.names.includes(v.fileName)) g.names.push(v.fileName);
      } else grupos.push({ value: v.value, names: [v.fileName] });
    }
    const detalle = grupos.map((g) => `${shownCrossValue(def, g.value)} en ${g.names.join(", ")}`).join("; ");
    issues.push({ level: "error", field: c.field, code: "cruce", message: `${def?.label ?? c.field}: los documentos no coinciden (${detalle}). Elige el valor que corresponde.` });
  }
  const ruts = new Set(fields.filter((f) => f.type === "rut" && isFieldActive(f, values) && values[f.key]).map((f) => cleanRut(values[f.key]!)));
  if (ruts.size) {
    for (const f of job.files) {
      if (!f.identityValue || f.identityConfirmed || ruts.has(cleanRut(f.identityValue))) continue;
      issues.push({
        level: "error",
        code: "otra-persona",
        fileId: f.id,
        message: `${f.name} parece ser de otra persona (RUT ${formatRut(f.identityValue)}). Quítalo de los insumos o confirma que corresponde y escribe el motivo.`,
      });
    }
  }
  return issues;
}
