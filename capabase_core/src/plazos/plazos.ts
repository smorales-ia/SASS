/**
 * Plazos de un trabajo (#66 RF-72): reglas puras, sin almacén ni red. El núcleo solo conoce los tipos `{ id, nombre }`
 * que declara el pack (ADR-045) y las fechas que escribe una persona: ninguna fecha se propone ni se calcula desde los
 * documentos (una que no está queda vacía, ADR-010).
 *
 * - `vistaPlazos`: los tipos del pack en su orden (con la fecha guardada o `null`) y después las fechas agregadas.
 * - `aplicarPlazos`: valida el cuerpo de `PUT jobs/:id/plazos` y arma la lista nueva (reemplaza la anterior entera: un tipo
 *   omitido queda sin fecha y una agregada omitida se borra). Una agregada conserva su `id` si llega con él o, sin él, si
 *   ya había una con el mismo nombre. Topes de la respuesta RF-72 · P2: 20 agregadas y nombres de 1 a 80 caracteres.
 * - `cambiosPlazos`: el detalle de la historia («Nombre: antes → después», «—» sin fecha); vacío = sin cambios.
 * - `proximosPlazos` y `diaDeAviso`: lo que vence en los próximos 14 días y con qué día configurado se avisa.
 */
import type { PlazoOperacion, PlazoTipo } from "../types";

/** Agregadas por trabajo y largo del nombre (respuesta RF-72 · P2) */
export const MAX_PLAZOS_AGREGADOS = 20;
export const MAX_NOMBRE_PLAZO = 80;
/** Días hacia adelante que muestra Inicio (RF-72), hoy incluido */
export const DIAS_PROXIMOS = 14;
/** El 400 de un cuerpo de plazos no válido (respuesta RF-72 · P1) */
export const PLAZOS_NO_VALIDOS = "Revisa los plazos: hay una fecha no válida o una fecha agregada sin nombre.";

const SIN_FECHA = "—";
const DIA_MS = 86_400_000;

/** `true` si es una fecha real AAAA-MM-DD (no acepta «2027-02-30» ni «10-03-2027») */
export function esFechaValida(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [a, m, d] = v.split("-").map(Number);
  const t = new Date(Date.UTC(a, m - 1, d));
  return t.getUTCFullYear() === a && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** Días de `desde` a `hasta` (las dos AAAA-MM-DD); negativo si `hasta` es anterior */
export function diasEntre(desde: string, hasta: string): number {
  const ms = (f: string) => {
    const [a, m, d] = f.split("-").map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((ms(hasta) - ms(desde)) / DIA_MS);
}

/** Los tipos del pack con su fecha guardada (o `null`), en el orden del pack, y después las agregadas guardadas */
export function vistaPlazos(tipos: readonly PlazoTipo[], guardados: readonly PlazoOperacion[] | undefined): PlazoOperacion[] {
  const lista = guardados ?? [];
  const deTipo = tipos.map((t) => {
    const g = lista.find((p) => p.tipo === t.id);
    return { id: t.id, tipo: t.id, nombre: t.nombre, fecha: g?.fecha ?? null };
  });
  const agregadas = lista.filter((p) => p.tipo === undefined).map((p) => ({ id: p.id, nombre: p.nombre, fecha: p.fecha }));
  return [...deTipo, ...agregadas];
}

/**
 * La lista nueva desde el cuerpo de `PUT jobs/:id/plazos`, o `null` si algo no es válido (fecha que no existe u otro
 * formato, tipo que el pack no declara o repetido, agregada sin nombre, sin fecha o sobre los topes). `nuevoId` da el id
 * de una agregada nueva.
 */
export function aplicarPlazos(
  tipos: readonly PlazoTipo[],
  actuales: readonly PlazoOperacion[],
  entrada: unknown,
  nuevoId: () => string,
): PlazoOperacion[] | null {
  if (!Array.isArray(entrada)) return null;
  const fechas = new Map<string, string | null>();
  const agregadas: PlazoOperacion[] = [];
  const previas = actuales.filter((p) => p.tipo === undefined);
  const usados = new Set<string>();
  for (const item of entrada) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const { tipo, nombre, fecha, id } = item as Record<string, unknown>;
    if (tipo !== undefined) {
      if (typeof tipo !== "string" || !tipos.some((t) => t.id === tipo) || fechas.has(tipo)) return null;
      if (fecha !== null && fecha !== undefined && fecha !== "" && !esFechaValida(fecha)) return null;
      fechas.set(tipo, esFechaValida(fecha) ? fecha : null);
      continue;
    }
    const limpio = typeof nombre === "string" ? nombre.trim() : "";
    if (!limpio || limpio.length > MAX_NOMBRE_PLAZO || !esFechaValida(fecha)) return null;
    // la agregada conserva su id: el que trae, o el de una guardada con el mismo nombre que aún no se usó
    const previa =
      (typeof id === "string" ? previas.find((p) => p.id === id && !usados.has(p.id)) : undefined) ??
      (id === undefined ? previas.find((p) => p.nombre === limpio && !usados.has(p.id)) : undefined);
    const propio = previa?.id ?? nuevoId();
    if (usados.has(propio)) return null;
    usados.add(propio);
    agregadas.push({ id: propio, nombre: limpio, fecha });
  }
  if (agregadas.length > MAX_PLAZOS_AGREGADOS) return null;
  return [...tipos.map((t) => ({ id: t.id, tipo: t.id, nombre: t.nombre, fecha: fechas.get(t.id) ?? null })), ...agregadas];
}

/** Las líneas de la historia entre dos vistas («Nombre: antes → después»); vacía si no cambió ninguna fecha ni nombre */
export function cambiosPlazos(antes: readonly PlazoOperacion[], despues: readonly PlazoOperacion[]): string[] {
  const lineas: string[] = [];
  const f = (p: PlazoOperacion | undefined) => p?.fecha ?? SIN_FECHA;
  for (const d of despues) {
    const a = antes.find((p) => p.id === d.id);
    const nombre = a && a.nombre !== d.nombre ? `${a.nombre} → ${d.nombre}` : d.nombre;
    if (!a || a.fecha !== d.fecha || a.nombre !== d.nombre) {
      if (a || d.fecha !== null) lineas.push(`${nombre}: ${f(a)} → ${f(d)}`);
    }
  }
  for (const a of antes) if (!despues.some((d) => d.id === a.id)) lineas.push(`${a.nombre}: ${f(a)} → ${SIN_FECHA}`);
  return lineas;
}

/** Las fechas de una vista que vencen entre `hoy` y 14 días después, con los días que faltan */
export function proximosPlazos(vista: readonly PlazoOperacion[], hoy: string): Array<{ plazo: PlazoOperacion & { fecha: string }; dias: number }> {
  const out: Array<{ plazo: PlazoOperacion & { fecha: string }; dias: number }> = [];
  for (const p of vista) {
    if (!p.fecha) continue;
    const dias = diasEntre(hoy, p.fecha);
    if (dias >= 0 && dias <= DIAS_PROXIMOS) out.push({ plazo: { ...p, fecha: p.fecha }, dias });
  }
  return out;
}

/**
 * El día configurado con que se avisa una fecha a la que le faltan `faltan` días: el menor `d` con `faltan ≤ d`, solo si
 * falta al menos 1 (respuesta RF-72 · P3: nada el mismo día ni después). `null` = no se avisa hoy. Una corrida perdida
 * se recupera al día siguiente con el mismo `d`, y la clave del aviso (que lleva `d`) no lo repite.
 */
export function diaDeAviso(faltan: number, dias: readonly number[]): number | null {
  if (faltan < 1) return null;
  const candidatos = dias.filter((d) => faltan <= d);
  return candidatos.length ? Math.min(...candidatos) : null;
}
