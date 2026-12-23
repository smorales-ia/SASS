/**
 * Nivel, página y fragmento de cada dato en la revisión (RF-65). El nivel lo calcula el núcleo al leer; aquí solo se
 * muestra, se ordena y se ubica la cita en el texto. Funciones puras (sin DOM) para poder probarlas.
 */
import type { FieldState, Job, ReadingLevel } from "@capabase/core/client";
import type { StatusTone } from "./status";

/** Textos del nivel (aceptados por el responsable: issue #65, RF-65 · P1) */
export const TEXTOS_NIVEL: Record<ReadingLevel, string> = { alto: "Nivel alto", medio: "Nivel medio", bajo: "Nivel bajo" };

/** Tono de la insignia de cada nivel (colores del tema) */
export const TONO_NIVEL: Record<ReadingLevel, StatusTone> = { alto: "success", medio: "info", bajo: "warning" };

export const etiquetaPagina = (page: number) => `Página ${page}`;
export const textoImagen = (nombre: string) => `Imagen de ${nombre}`;

/** Nivel de un dato leído (origen IA o lector local, con valor); uno corregido, de mantenedor o sin dato no tiene */
export function nivelDe(state: FieldState | undefined): ReadingLevel | undefined {
  if (!state || (state.origin !== "ai" && state.origin !== "heuristic") || state.value === null || state.value === "") return undefined;
  return state.level;
}

const RANGO: Record<ReadingLevel, number> = { bajo: 0, medio: 1, alto: 2 };

/** Orden estable bajo → medio → alto → sin nivel, sin tocar el arreglo de entrada */
export function ordenarPorNivel<T extends { key: string }>(campos: T[], job: Job): T[] {
  const rango = (f: T) => {
    const n = nivelDe(job.fields[f.key]);
    return n ? RANGO[n] : 3;
  };
  return [...campos].sort((a, b) => rango(a) - rango(b));
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Busca la cita en el texto tolerando espacios, saltos de línea y mayúsculas */
function buscarCita(text: string, quote: string): [number, number] | null {
  const tries = [quote, quote.slice(0, 60), quote.split(/[:\n]/).pop() ?? ""].map((q) => q.trim()).filter((q) => q.length >= 3);
  for (const q of tries) {
    const pattern = q.split(/\s+/).map(escapeRegex).join("\\s+");
    try {
      const m = new RegExp(pattern, "i").exec(text);
      if (m) return [m.index, m.index + m[0].length];
    } catch {
      /* patrón inválido: se prueba el siguiente */
    }
  }
  return null;
}

/** Tramo `[desde, hasta)` de la página N según las marcas `[Página N]` del lector de PDF; sin esa marca, `null` */
function tramoDePagina(text: string, page: number): [number, number] | null {
  const marcas = [...text.matchAll(/\[P[áa]gina (\d+)\]/g)];
  const i = marcas.findIndex((m) => Number(m[1]) === page);
  if (i < 0) return null;
  return [marcas[i].index!, i + 1 < marcas.length ? marcas[i + 1].index! : text.length];
}

/** Rango de la cita en el texto: primero dentro de su página; si no está ahí (o no hay página), en todo el texto */
export function rangoDeCita(text: string, quote: string | undefined, page: number | undefined): [number, number] | null {
  if (!quote) return null;
  const tramo = page ? tramoDePagina(text, page) : null;
  if (tramo) {
    const r = buscarCita(text.slice(tramo[0], tramo[1]), quote);
    if (r) return [r[0] + tramo[0], r[1] + tramo[0]];
  }
  return buscarCita(text, quote);
}

/** Enlace al original: un PDF abre en la página de la cita (`#page=N`, visor del navegador) */
export function enlaceOriginal(url: string, nombre: string, page: number | undefined): string {
  return page && /\.pdf$/i.test(nombre) ? `${url}#page=${page}` : url;
}

/** ¿El archivo es una imagen? (los formatos de imagen que la app acepta) */
export function esImagen(nombre: string): boolean {
  return /\.(png|jpe?g|webp)$/i.test(nombre);
}
