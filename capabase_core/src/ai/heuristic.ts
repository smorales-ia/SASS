/**
 * Lector local (sin IA): busca cada dato por sus rótulos en el texto y en las
 * planillas. Es conservador: si no encuentra el rótulo, deja el dato vacío.
 * También redacta borradores extractivos (solo con frases de los documentos).
 */
import type { DocBlock, FieldDef, FieldValue, OutputTemplate, JobParams } from "../types";
import { normalizeText } from "../util/misc";
import { normalizeValue } from "../engine/values";

export interface SourceDoc {
  fileId: string;
  name: string;
  documentType?: string;
  text: string;
  tables?: string[][][];
}

export interface Found {
  value: FieldValue;
  confidence: number;
  quote: string;
  fileId: string;
  fileName: string;
}

const SEP = /^[\s:;|.\-–—=>]+/;

/** El rótulo como palabras completas, sin distinguir mayúsculas, tildes ni espacios repetidos (sobre texto normalizado) */
export function aliasRegex(alias: string): RegExp {
  const esc = normalizeText(alias).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(^|[^a-z0-9])${esc}(?![a-z0-9])`, "i");
}

/** Tramos de una línea de texto: separados por tabulación, « | » o 3 o más espacios */
const SEGMENT = /\s\|\s|\t| {3,}/;

/** Confianza de una lectura cuyo rótulo se extendió hasta «:» (R4): menor que 0,7, pide confirmación */
const EXTENDED_LABEL_CONFIDENCE = 0.6;

/** R1 · un valor sin ninguna letra ni dígito (blanco, «:», «·», «-», «*»…) nunca es dato */
function signsOnly(s: string | undefined): boolean {
  return !/[\p{L}\p{N}]/u.test(s ?? "");
}

/** Posiciones [inicio, fin) de cada calce del rótulo en un texto normalizado, como palabras completas */
function aliasSpans(ntext: string, re: RegExp): Array<[number, number]> {
  const g = new RegExp(re.source, "gi");
  const out: Array<[number, number]> = [];
  for (let m = g.exec(ntext); m; m = g.exec(ntext)) {
    out.push([m.index + m[1].length, m.index + m[0].length]);
    if (!m[0].length) g.lastIndex++;
  }
  return out;
}

/** R2 · ¿un rótulo más largo de otro campo contiene ese calce en la misma posición? */
function coveredByOther(ntext: string, [s, e]: [number, number], others: RegExp[]): boolean {
  return others.some((re) => aliasSpans(ntext, re).some(([s2, e2]) => s2 <= s && e2 >= e && e2 - s2 > e - s));
}

/** R3 · ¿el valor es, o empieza con, el rótulo de otro campo? */
function startsWithOtherLabel(raw: string, others: RegExp[]): boolean {
  const n = normalizeText(raw);
  return others.some((re) => {
    const m = re.exec(n);
    return !!m && m.index === 0 && m[1] === "";
  });
}

/** R4 · una o dos palabras sin dígitos seguidas de «:» y luego texto: las palabras son parte del rótulo */
const EXTENDED_LABEL = /^[^\s\d:]+(?:\s+[^\s\d:]+)?\s*:(?!\/\/)\s*(.*[\p{L}\p{N}].*)$/u;

/**
 * Busca el valor de un campo en los documentos, en orden de preferencia. `fields` son los campos de la plantilla:
 * sus rótulos (`aliases`) de otros campos sirven para no tomar como dato lo que es de otro campo (R2 y R3). Sobre
 * cada calce rigen, en orden: R2 (un rótulo más largo de otro campo lo cubre), R1 (signos), R3 (el valor es un rótulo
 * de otro campo) y R4 (rótulo extendido hasta «:»). Ante la duda, el campo queda vacío.
 */
export function findField(field: FieldDef, docs: SourceDoc[], fields?: FieldDef[]): Found | null {
  // el rótulo más largo primero: "Monto Subsidio Base" gana a "Monto Subsidio"
  const aliases = [...(field.aliases ?? [])].sort((a, b) => b.length - a.length);
  if (!aliases.length) return null;
  const others = (fields ?? [])
    .filter((f) => f.key !== field.key)
    .flatMap((f) => f.aliases ?? [])
    .filter((a) => normalizeText(a))
    .map(aliasRegex);
  const candidates: Found[] = [];

  for (const doc of docs) {
    // 1) Planillas: rótulo en una celda, valor en la siguiente que no sea solo signos (R1)
    for (const sheet of doc.tables ?? []) {
      for (const row of sheet) {
        cells: for (let c = 0; c < row.length - 1; c++) {
          const cell = normalizeText(row[c]);
          for (const a of aliases) {
            const na = normalizeText(a);
            if (cell === na || (cell.startsWith(na) && cell.length <= na.length + 4) || (aliasRegex(a).test(cell) && cell.length <= na.length + 4)) {
              const spans = aliasSpans(cell, aliasRegex(a));
              if ((spans.length ? spans : [[0, na.length] as [number, number]]).every((sp) => coveredByOther(cell, sp, others))) continue;
              let k = c + 1;
              while (k < row.length && signsOnly(row[k])) k++;
              if (k >= row.length) break;
              if (startsWithOtherLabel(row[k], others)) break cells;
              const ext = EXTENDED_LABEL.exec(row[k].trim());
              const v = normalizeValue(field, ext ? ext[1].trim() : row[k]);
              const conf = ext ? EXTENDED_LABEL_CONFIDENCE : 0.75;
              if (v !== null) candidates.push({ value: v, confidence: conf, quote: row.slice(c, k + 1).join(" | "), fileId: doc.fileId, fileName: doc.name });
              break;
            }
          }
        }
      }
    }
    // 2) Texto: "Rótulo: valor" en la misma línea o en la siguiente
    // (las planillas ya se leyeron por celdas)
    const lines = doc.tables?.length ? [] : doc.text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const nline = normalizeText(line);
      for (const a of aliases) {
        const span = aliasSpans(nline, aliasRegex(a)).find((sp) => !coveredByOther(nline, sp, others));
        if (!span) continue;
        // posición aproximada en la línea original (normalizeText conserva longitudes salvo espacios)
        const after = sliceAfterNormalized(line, nline, span[1]);
        let raw = after.replace(SEP, "").split(SEGMENT).map((s) => s.trim()).find((s) => !signsOnly(s)) ?? "";
        let conf = /[:|]/.test(after.slice(0, 3)) ? 0.7 : 0.6;
        let quote = line.trim();
        if (!raw) {
          const next = lines.slice(i + 1).find((l) => l.trim());
          if (next) {
            raw = next.split(SEGMENT).map((s) => s.trim()).find((s) => !signsOnly(s)) ?? "";
            conf = 0.5;
            quote = `${line.trim()} ${next.trim()}`;
          }
        }
        if (!raw) break;
        if (startsWithOtherLabel(raw, others)) break;
        // En datos numéricos, si entre el rótulo y el número hay más palabras, probablemente
        // es otro rótulo más largo ("Monto Subsidio Base" al buscar "Monto Subsidio")
        if (["money", "number", "percent"].includes(field.type)) {
          const beforeNum = raw.split(/\d/)[0].replace(/\(?\s*(UF|U\.F\.|\$|CLP|%|USD|N°|Nº|No\.?)\s*\)?/gi, "");
          if (/[a-záéíóúñ]{2,}/i.test(beforeNum)) conf -= 0.25;
        }
        const ext = EXTENDED_LABEL.exec(raw);
        if (ext) {
          raw = ext[1].trim();
          conf = Math.min(conf, EXTENDED_LABEL_CONFIDENCE);
        }
        const v = normalizeValue(field, raw);
        if (v !== null) candidates.push({ value: v, confidence: conf, quote: quote.slice(0, 240), fileId: doc.fileId, fileName: doc.name });
        break;
      }
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.confidence - a.confidence);
  const best = { ...candidates[0] };
  // Dos lecturas fuertes y distintas del mismo dato: se marca como dudoso
  const strong = new Set(candidates.filter((c) => c.confidence >= 0.5).map((c) => c.value));
  if (strong.size > 1) best.confidence = Math.min(best.confidence, 0.55);
  return best;
}

/** Lo que sigue, en la línea original, a la posición `end` de su versión normalizada `nl` */
function sliceAfterNormalized(line: string, nl: string, end: number): string {
  // mapear el índice normalizado al original contando caracteres no-espacio
  let count = 0;
  const target = nl.slice(0, end).replace(/\s/g, "").length;
  if (!target) return line;
  for (let k = 0; k < line.length; k++) {
    if (!/\s/.test(line[k])) count++;
    if (count >= target) return line.slice(k + 1);
  }
  return "";
}

/** Pares "Rótulo: valor" que aparecen en un texto (para resúmenes y comparativos locales) */
export function discoverPairs(text: string, max = 40): Array<{ label: string; value: string }> {
  const out: Array<{ label: string; value: string }> = [];
  const seen = new Set<string>();
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const m = line.match(/^([A-Za-zÁÉÍÓÚÑáéíóúñ][\wÁÉÍÓÚÑáéíóúñ .()/°º%-]{2,48}?)\s*(?::|\|)\s*(.{1,120})$/);
    if (!m) continue;
    const label = m[1].trim();
    const value = m[2].split(" | ")[0].trim();
    const key = normalizeText(label);
    if (!value || seen.has(key) || /^https?:/i.test(value)) continue;
    seen.add(key);
    out.push({ label, value });
    if (out.length >= max) break;
  }
  return out;
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\[(Página|Hoja)[^\]]*\]/g, " ")
    .replace(/\s*\n\s*/g, " ")
    .split(/(?<=[.!?;])\s+(?=[A-ZÁÉÍÓÚÑ0-9"(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 400 && /[a-záéíóúñ]{3}/i.test(s));
}

const LENGTH_SENTENCES = { breve: 3, estandar: 6, detallado: 12 } as const;

/**
 * Borrador extractivo local: arma el documento solo con frases y datos
 * presentes en las fuentes. Nunca agrega información.
 */
export function localDraft(template: OutputTemplate, docs: SourceDoc[], params: JobParams, extracted: Record<string, string>): DocBlock[] {
  const n = LENGTH_SENTENCES[params.length ?? "estandar"];
  const blocks: DocBlock[] = [{ type: "heading", level: 1, text: template.name }];
  blocks.push({
    type: "paragraph",
    runs: [{ text: `Documento elaborado a partir de ${docs.length} ${docs.length === 1 ? "archivo fuente" : "archivos fuente"}: ${docs.map((d) => d.name).join(", ")}`, italic: true }],
  });

  const extractedEntries = Object.entries(extracted).filter(([, v]) => v);
  if (extractedEntries.length) {
    blocks.push({ type: "heading", level: 2, text: "Datos principales" });
    blocks.push({ type: "table", header: ["Dato", "Valor"], rows: extractedEntries.map(([k, v]) => [k, v]) });
  }

  const cat = normalizeText(template.category + " " + template.id);
  if (cat.includes("compar")) {
    const perDoc = docs.map((d) => new Map(discoverPairs(d.text, 80).map((p) => [normalizeText(p.label), p])));
    const freq = new Map<string, { label: string; count: number }>();
    perDoc.forEach((m) => m.forEach((p, k) => freq.set(k, { label: freq.get(k)?.label ?? p.label, count: (freq.get(k)?.count ?? 0) + 1 })));
    const keys = [...freq.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, n * 3).map(([k]) => k);
    blocks.push({ type: "heading", level: 2, text: "Cuadro comparativo" });
    if (keys.length) {
      blocks.push({ type: "table", header: ["Aspecto", ...docs.map((d) => d.name)], rows: keys.map((k) => [freq.get(k)!.label, ...perDoc.map((m) => m.get(k)?.value ?? "—")]) });
    } else {
      blocks.push({ type: "paragraph", runs: [{ text: "Los documentos no traen datos en formato rótulo y valor que se puedan alinear automáticamente." }] });
    }
    for (const d of docs) {
      blocks.push({ type: "heading", level: 3, text: d.name });
      blocks.push({ type: "list", items: splitSentences(d.text).slice(0, Math.max(2, Math.floor(n / 2))) });
    }
  } else if (template.sections?.length) {
    const all = docs.flatMap((d) => splitSentences(d.text));
    const used = new Set<number>();
    for (const section of template.sections) {
      blocks.push({ type: "heading", level: 2, text: section });
      const words = normalizeText(section).split(/\W+/).filter((w) => w.length > 3).map((w) => w.slice(0, 6));
      const picks = all
        .map((s, i) => ({ s, i, score: words.reduce((acc, w) => acc + (normalizeText(s).includes(w) ? 1 : 0), 0) }))
        .filter((x) => x.score > 0 && !used.has(x.i))
        .sort((a, b) => b.score - a.score || a.i - b.i)
        .slice(0, n)
        .sort((a, b) => a.i - b.i);
      picks.forEach((p) => used.add(p.i));
      if (cat.includes("verific") || cat.includes("checklist")) {
        blocks.push({ type: "list", items: picks.length ? picks.map((p) => `☐ ${p.s}`) : ["☐ [Completar: los documentos no traen información para esta sección]"] });
      } else if (picks.length) {
        picks.forEach((p) => blocks.push({ type: "paragraph", runs: [{ text: p.s }] }));
      } else {
        blocks.push({ type: "paragraph", runs: [{ text: "[Completar: los documentos fuente no traen información para esta sección]", italic: true }] });
      }
    }
  } else {
    for (const d of docs) {
      blocks.push({ type: "heading", level: 2, text: d.name });
      const sentences = splitSentences(d.text).slice(0, n);
      if (sentences.length) sentences.forEach((s) => blocks.push({ type: "paragraph", runs: [{ text: s }] }));
      const pairs = discoverPairs(d.text, n * 2);
      if (pairs.length) blocks.push({ type: "table", header: ["Dato", "Valor"], rows: pairs.map((p) => [p.label, p.value]) });
      if (!sentences.length && !pairs.length) blocks.push({ type: "paragraph", runs: [{ text: "[No se encontró texto legible en este archivo]", italic: true }] });
    }
  }
  if (params.instructions?.trim()) {
    blocks.push({ type: "notice", text: `Instrucciones adicionales recibidas (aplícalas al revisar): ${params.instructions.trim()}` });
  }
  return blocks;
}
