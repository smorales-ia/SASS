/**
 * Apoyo de la lectura con IA (tarea #108): partir un documento largo sin perder texto, rescatar los datos completos de
 * una respuesta cortada y pedir por grupos solo los que faltan. Sin estado ni escrituras: el motor decide qué guarda.
 */
import { parseJsonLoose, parsePositiveInt, TruncatedResponseError } from "./gateway";

/** Caracteres de un documento por mensaje: uno más largo va entero, en partes de este tamaño como máximo */
export const MAX_CHARS_PER_PART = 60_000;
/** Partes de un documento que coteja la IA como máximo cuando `LLM_COTEJO_MAX_PARTES` falta o es inválida (#152 · S1) */
export const DEFAULT_COMPARE_MAX_PARTS = 10;

/**
 * Tope de partes del cotejo con IA (#152): `LLM_COTEJO_MAX_PARTES`, validada como `LLM_MAX_TOKENS`. Se lee en cada
 * cotejo, no al cargar el módulo
 */
export function compareMaxPartsFromEnv(env: Record<string, string | undefined> = process.env): number {
  return parsePositiveInt(env.LLM_COTEJO_MAX_PARTES, DEFAULT_COMPARE_MAX_PARTS);
}
/** Datos por grupo cuando la primera respuesta llega cortada (spec #108 · S2) */
export const GROUP_SIZE = 20;
/** Intentos por grupo antes de pasar sus datos pendientes al lector local (spec #108 · S2) */
export const GROUP_ATTEMPTS = 2;

/**
 * Parte un texto en trozos consecutivos de `max` caracteres como máximo; cada corte cae tras un salto de línea cuando
 * lo hay dentro del trozo (S5). La concatenación de las partes es siempre el texto completo.
 */
export function splitText(text: string, max = MAX_CHARS_PER_PART): string[] {
  if (text.length <= max) return [text];
  const parts: string[] = [];
  let pos = 0;
  while (text.length - pos > max) {
    const nl = text.lastIndexOf("\n", pos + max - 1);
    const end = nl >= pos ? nl + 1 : pos + max;
    parts.push(text.slice(pos, end));
    pos = end;
  }
  parts.push(text.slice(pos));
  return parts;
}

export interface AiValue {
  value: string | null;
  source?: string | null;
  quote?: string | null;
  confidence?: number;
  note?: string | null;
}

const skipWs = (s: string, i: number) => {
  while (i < s.length && /\s/.test(s[i])) i++;
  return i;
};

/** Índice de la comilla que cierra la cadena que abre en `i`, o -1 si la cadena quedó cortada */
function endOfString(s: string, i: number): number {
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === "\\") j++;
    else if (s[j] === '"') return j;
  }
  return -1;
}

/** Índice del último carácter del objeto que abre en `i`, o -1 si quedó cortado */
function endOfObject(s: string, i: number): number {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '"') {
      j = endOfString(s, j);
      if (j < 0) return -1;
    } else if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (depth === 0) return j;
    }
  }
  return -1;
}

/**
 * Los datos que una respuesta cortada alcanzó a traer completos dentro de `"fields"`: se lee en orden y se para en el
 * primero que quedó a la mitad. Nunca lanza.
 */
export function rescueComplete(partial: string): Record<string, AiValue> {
  const out: Record<string, AiValue> = {};
  const m = /"fields"\s*:\s*\{/.exec(partial);
  if (!m) return out;
  let i = m.index + m[0].length;
  for (;;) {
    i = skipWs(partial, i);
    if (partial[i] === ",") i = skipWs(partial, i + 1);
    if (partial[i] !== '"') break;
    const keyEnd = endOfString(partial, i);
    if (keyEnd < 0) break;
    let key: string;
    try {
      key = JSON.parse(partial.slice(i, keyEnd + 1)) as string;
    } catch {
      break;
    }
    i = skipWs(partial, keyEnd + 1);
    if (partial[i] !== ":") break;
    i = skipWs(partial, i + 1);
    if (partial[i] !== "{") break;
    const end = endOfObject(partial, i);
    if (end < 0) break;
    try {
      const value = JSON.parse(partial.slice(i, end + 1)) as unknown;
      if (value && typeof value === "object" && !Array.isArray(value)) out[key] = value as AiValue;
    } catch {
      break;
    }
    i = end + 1;
  }
  return out;
}

/** Divide las claves en grupos consecutivos de `size` como máximo, en su orden */
export function groupKeys(keys: string[], size = GROUP_SIZE): string[][] {
  const groups: string[][] = [];
  for (let i = 0; i < keys.length; i += size) groups.push(keys.slice(i, i + size));
  return groups;
}

type Parsed = { fields?: Record<string, AiValue>; classification?: Record<string, string> };

/**
 * Tras una primera respuesta cortada: conserva lo completo de `partial` y pide lo que falta en grupos, uno tras otro,
 * con `GROUP_ATTEMPTS` intentos por grupo. Cada intento pide solo lo pendiente del grupo; uno cortado conserva lo
 * completo que trae; uno completo resuelve todo lo que pidió (lo que no trae queda ausente = valor nulo leído con IA).
 * Devuelve los valores leídos, las claves que agotaron sus intentos (van al lector local) y la clasificación de la
 * primera respuesta completa que la traiga. `beforeAsk` corre antes de cada intento y lo que lance corta la lectura
 * (el motor lo usa para detener un documento cancelado y renovar la toma de la cola).
 */
export async function readInGroups(opts: {
  keys: string[];
  partial: string;
  ask: (keys: string[]) => Promise<string>;
  beforeAsk?: () => Promise<void>;
}): Promise<{ values: Record<string, AiValue>; local: string[]; classification?: Record<string, string> }> {
  const values: Record<string, AiValue> = {};
  const rescued = rescueComplete(opts.partial);
  for (const k of opts.keys) if (rescued[k]) values[k] = rescued[k];
  const local: string[] = [];
  let classification: Record<string, string> | undefined;
  for (const group of groupKeys(opts.keys.filter((k) => !values[k]))) {
    let pending = group;
    for (let attempt = 0; attempt < GROUP_ATTEMPTS && pending.length; attempt++) {
      // fuera del try: el catch de abajo se traga los errores de la llamada, no los de esta comprobación
      await opts.beforeAsk?.();
      try {
        const parsed = parseJsonLoose<Parsed>(await opts.ask(pending));
        const got = parsed.fields ?? {};
        for (const k of pending) if (got[k] && typeof got[k] === "object") values[k] = got[k];
        if (!classification && parsed.classification) classification = parsed.classification;
        pending = [];
      } catch (e) {
        if (!(e instanceof TruncatedResponseError)) continue;
        const more = rescueComplete(e.partial);
        for (const k of pending) if (more[k]) values[k] = more[k];
        pending = pending.filter((k) => !values[k]);
      }
    }
    local.push(...pending);
  }
  return { values, local, classification };
}
