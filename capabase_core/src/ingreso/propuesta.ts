/**
 * Propuesta para crear un trabajo desde un documento (RF-66). Función pura: recibe lo que el lector local sacó del
 * archivo (`readDocument`), los campos `titleField` y `groupField` de la plantilla y los ítems de la empresa de cada
 * mantenedor que la plantilla pide elegir; nunca lee ni escribe nada ni llama a la IA. Sin certeza, no propone:
 * - `group`: el RUT del campo `groupField`, leído por sus rótulos con `findField`, válido y escrito con `formatRut`. Si
 *   el documento trae dos RUT distintos con la lectura más segura, queda `null` con `unmatched: "ambiguous"`; sin un RUT
 *   válido, `"missing"`; si el lector local no sacó texto (archivo dañado, imagen, escaneado), `"unreadable"`. Un rótulo
 *   que es el de otro campo RUT de la plantilla, por sus rótulos o su etiqueta (más largo y que contiene el de
 *   `groupField`), no cuenta: ese RUT es de otro rol.
 * - `title`: el valor del campo `titleField`, o `null`.
 * - `selections`: por cada mantenedor, el id del único ítem cuyo título o alguno de sus campos de tipo `rut` aparece en
 *   el texto (sin distinguir mayúsculas, tildes ni espacios repetidos; un RUT por su forma limpia). Con ninguno o con
 *   varios, el mantenedor no va.
 */
import type { CatalogDef, CatalogItem, FieldDef, IntakeProposal } from "../types";
import { type SourceDoc, aliasRegex, findField } from "../ai/heuristic";
import { cleanRut, formatRut, isValidRut } from "../util/chile";
import { normalizeText } from "../util/text";

/** Lo que el lector local sacó del archivo */
export interface IntakeRead {
  text: string;
  tables?: string[][][];
  error?: string;
}

export interface IntakeInput {
  fileName: string;
  read: IntakeRead;
  titleField?: FieldDef;
  groupField?: FieldDef;
  /** Los demás campos de tipo `rut` de la plantilla: sus rótulos marcan el RUT de otro rol */
  otherRutFields?: FieldDef[];
  /** Cada mantenedor que la plantilla pide elegir, con los ítems de la empresa de la sesión */
  catalogs: Array<{ def: CatalogDef; items: CatalogItem[] }>;
}

/** Arma la propuesta (ver la cabecera del módulo) */
export function buildIntakeProposal(input: IntakeInput): IntakeProposal {
  const { fileName, read } = input;
  if (read.error || !read.text.trim()) return { fileName, group: null, title: null, selections: {}, unmatched: "unreadable" };
  const doc: SourceDoc = { fileId: "propuesta", name: fileName, text: read.text, tables: read.tables };
  const title = input.titleField ? (findField(input.titleField, [doc])?.value ?? null) : null;
  const selections = matchItems(read.text, input.catalogs);
  const ruts = input.groupField ? groupValues(input.groupField, input.otherRutFields ?? [], doc) : [];
  if (ruts.length === 1) return { fileName, group: ruts[0], title, selections };
  return { fileName, group: null, title, selections, unmatched: ruts.length > 1 ? "ambiguous" : "missing" };
}

/**
 * Los RUT válidos y distintos del campo, con la lectura más segura: cada par de celdas de una planilla y cada línea del
 * texto (con la siguiente si el valor va abajo del rótulo) se leen por separado, así dos rótulos iguales con valores
 * distintos no se esconden detrás del mejor. Se salta el rótulo que es el de otro campo RUT (`labelOfOther`).
 */
function groupValues(field: FieldDef, others: FieldDef[], doc: SourceDoc): string[] {
  const labelOfOther = otherLabel(field, others);
  const found: Array<{ value: string; confidence: number }> = [];
  const push = (r: ReturnType<typeof findField>) => {
    if (r?.value && isValidRut(r.value)) found.push({ value: formatRut(r.value), confidence: r.confidence });
  };
  const segment = (extra: Partial<SourceDoc>): SourceDoc => ({ fileId: doc.fileId, name: doc.name, text: "", ...extra });
  if (doc.tables?.length) {
    for (const sheet of doc.tables) {
      for (const row of sheet) {
        for (let c = 0; c < row.length - 1; c++) if (!labelOfOther(row[c])) push(findField(field, [segment({ tables: [[row.slice(c, c + 2)]] })]));
      }
    }
  } else {
    const lines = doc.text.split("\n").filter((l) => l.trim());
    lines.forEach((line, i) => {
      if (labelOfOther(line)) return;
      const alone = findField(field, [segment({ text: line })]);
      if (alone) return push(alone);
      const next = lines[i + 1];
      if (!next) return;
      const below = findField(field, [segment({ text: `${line}\n${next}` })]);
      // solo el valor que va abajo de este rótulo; el de la línea siguiente se lee en su turno
      if (below && below.quote === `${line.trim()} ${next.trim()}`.slice(0, 240)) push(below);
    });
  }
  if (!found.length) return [];
  const best = Math.max(...found.map((f) => f.confidence));
  return [...new Set(found.filter((f) => f.confidence >= best - 1e-9).map((f) => f.value))];
}

/**
 * ¿El rótulo que `findField` leería para `field` en este texto (el alias más largo que aparece, en su primera
 * aparición) es, en ese mismo lugar, parte de un rótulo más largo de otro campo RUT (uno de sus rótulos o su etiqueta)?
 * Así, si otro campo se rotula «RUT Otro» o se llama «RUT del otro», «RUT Otro: …» y «RUT del otro: …» no se leen como
 * el «RUT» del grupo, y «RUT Propio: …» o «…, RUT x, …» sí. Sin confianza: solo el rótulo decide.
 */
function otherLabel(field: FieldDef, others: FieldDef[]): (text: string) => boolean {
  const own = [...(field.aliases ?? [])].map(normalizeText).filter(Boolean).sort((a, b) => b.length - a.length);
  const longer = others.flatMap((o) => [o.label, ...(o.aliases ?? [])]).map(normalizeText).filter((oa) => own.some((a) => oa.length > a.length && aliasRegex(a).test(oa)));
  if (!longer.length) return () => false;
  return (text) => {
    const nt = normalizeText(text);
    const a = own.find((x) => aliasRegex(x).test(nt));
    if (!a) return false;
    const at = nt.indexOf(a);
    return longer.some((oa) => {
      if (!aliasRegex(a).test(oa)) return false;
      for (let p = nt.indexOf(oa); p >= 0; p = nt.indexOf(oa, p + 1)) if (p <= at && p + oa.length >= at + a.length) return true;
      return false;
    });
  };
}

/** RUT escritos en el texto, en su forma limpia («12.345.678-5» y «12345678-5» → «123456785»); también lo usa el correo de entrada */
export function rutsInText(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/(?<![\dA-Za-z.])(\d{1,2}(?:\.\d{3}){2}|\d{7,8})\s*-\s*([\dkK])(?![\dA-Za-z])/g)) out.add(cleanRut(`${m[1]}${m[2]}`));
  return out;
}

/** El texto nombra el título: como palabras completas, sin distinguir mayúsculas, tildes ni espacios repetidos */
function namesTitle(normalized: string, title: string): boolean {
  if (!normalizeText(title)) return false;
  return aliasRegex(title).test(normalized);
}

function matchItems(text: string, catalogs: IntakeInput["catalogs"]): Record<string, string> {
  const normalized = normalizeText(text);
  const ruts = rutsInText(text);
  const out: Record<string, string> = {};
  for (const { def, items } of catalogs) {
    const rutKeys = def.fields.filter((f) => f.type === "rut").map((f) => f.key);
    const hits = items.filter((item) => {
      if (item.catalogId !== def.id) return false;
      const title = item.data[def.titleField];
      if (title && namesTitle(normalized, title)) return true;
      return rutKeys.some((k) => {
        const v = item.data[k];
        return !!v && cleanRut(v).length >= 2 && ruts.has(cleanRut(v));
      });
    });
    if (hits.length === 1) out[def.id] = hits[0].id;
  }
  return out;
}
