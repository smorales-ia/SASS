/**
 * Correcciones que se repiten (#67 RF-82): funciones puras, sin términos de ningún rubro. Cuándo un campo admite una
 * equivalencia, cuándo una corrección cuenta, la clave del registro, cómo se aplica una equivalencia aceptada a un dato
 * leído y qué registros vencen con la retención de la empresa. Dónde se guarda y quién decide lo hace el motor
 * (`capabase.ts`); aceptar no confirma ni aprueba ningún dato (ADR-010).
 */
import type { EquivalenceProposal, FieldDef, FieldEquivalence, FieldState, FieldType, FieldValue, Pack } from "../types";
import { sha256 } from "../util/misc";

/** Correcciones iguales de la misma persona, en trabajos distintos, que proponen la equivalencia */
export const UMBRAL_EQUIVALENCIA = 3;

/** Tipos que nunca admiten una equivalencia: RUT, montos, fechas, números y porcentajes */
export const TIPOS_SIN_EQUIVALENCIA: readonly FieldType[] = ["rut", "money", "date", "number", "percent"];

/** La colección de empresa de los registros */
export const COLECCION_EQUIVALENCIAS = "equivalencias";

/** Acciones de la bitácora de la empresa (su detalle es el rótulo del campo, nunca los valores) */
export const ACCION_EQUIVALENCIA_GUARDADA = "equivalencia guardada";
export const ACCION_EQUIVALENCIA_DESCARTADA = "equivalencia descartada";
export const ACCION_EQUIVALENCIA_QUITADA = "equivalencia quitada";

/** El 404 de un registro que no existe, es de otra empresa o (en las propuestas) de otra persona: el de `paraEmpresa` */
export const NO_ENCONTRADO = "No encontramos lo que buscas";

/** El 409 de una propuesta que ya se aceptó o descartó */
export const PROPUESTA_YA_RESPONDIDA = "Esta propuesta ya se respondió.";

/** `true` si el campo admite equivalencias en este pack: el pack las declara, el tipo no se excluye y la clave tampoco */
export function eligibleField(pack: Pick<Pack, "equivalences">, f: Pick<FieldDef, "key" | "type"> | undefined): boolean {
  if (!pack.equivalences || !f) return false;
  return !TIPOS_SIN_EQUIVALENCIA.includes(f.type) && !pack.equivalences.exclude.includes(f.key);
}

/** `true` si el estado es un valor leído de los documentos y no vacío */
export function isReadValue(st: Pick<FieldState, "origin" | "value"> | undefined): st is Pick<FieldState, "origin" | "value"> & { value: string } {
  return !!st && (st.origin === "ai" || st.origin === "heuristic") && st.value !== null && st.value !== "";
}

/**
 * El cambio que cuenta para una equivalencia, o `null`: campo elegible, valor anterior leído y no vacío, y valor nuevo no
 * vacío y distinto (los dos ya en su forma canónica)
 */
export function countedChange(pack: Pick<Pack, "equivalences">, f: Pick<FieldDef, "key" | "type"> | undefined, before: Pick<FieldState, "origin" | "value"> | undefined, next: FieldValue): { from: string; to: string } | null {
  if (!eligibleField(pack, f) || !isReadValue(before)) return null;
  if (next === null || next === "" || next === before.value) return null;
  return { from: before.value, to: next };
}

/** El id del registro: sale de la empresa, la persona, el campo, el valor leído y el valor nuevo (dos correcciones iguales dan el mismo) */
export function equivalenceId(o: { orgId: string; userId: string; field: string; from: string; to: string }): string {
  return `eqv_${sha256(JSON.stringify([o.orgId, o.userId, o.field, o.from, o.to])).slice(0, 32)}`;
}

/** El registro tras sumar el trabajo `jobId` (sin repetir): con el umbral pasa de `contando` a `propuesta`. Uno decidido no cambia */
export function addJob(r: FieldEquivalence, jobId: string, at: string): FieldEquivalence {
  if (r.status !== "contando" && r.status !== "propuesta") return r;
  if (r.jobIds.includes(jobId)) return r;
  const jobIds = [...r.jobIds, jobId];
  return { ...r, jobIds, status: jobIds.length >= UMBRAL_EQUIVALENCIA ? "propuesta" : r.status, updatedAt: at };
}

/** El registro nuevo de la primera corrección que cuenta */
export function newRecord(o: { orgId: string; userId: string; field: string; from: string; to: string; jobId: string; at: string }): FieldEquivalence {
  const base: FieldEquivalence = { id: equivalenceId(o), orgId: o.orgId, userId: o.userId, field: o.field, from: o.from, to: o.to, jobIds: [], status: "contando", createdAt: o.at, updatedAt: o.at };
  return addJob(base, o.jobId, o.at);
}

/** `true` si dos registros son la misma equivalencia (campo, valor leído y valor nuevo) */
export function sameEquivalence(a: Pick<FieldEquivalence, "field" | "from" | "to">, b: Pick<FieldEquivalence, "field" | "from" | "to">): boolean {
  return a.field === b.field && a.from === b.from && a.to === b.to;
}

/** La vista pública de un registro: su id, el campo con su rótulo y los dos valores */
export function publicEquivalence(r: Pick<FieldEquivalence, "id" | "field" | "from" | "to">, label: string): EquivalenceProposal {
  return { id: r.id, field: r.field, label, from: r.from, to: r.to };
}

/**
 * Aplica a un dato leído la equivalencia aceptada de su campo y valor leído: toma el valor nuevo con origen
 * `equivalence` y conserva la cita, el archivo, la página, el nivel y la confianza de la lectura. Sin una que calce,
 * devuelve el mismo estado
 */
export function applyEquivalence(st: FieldState, field: string, aceptadas: Array<Pick<FieldEquivalence, "id" | "field" | "from" | "to">>): FieldState {
  if (!isReadValue(st)) return st;
  const eq = aceptadas.find((e) => e.field === field && e.from === st.value);
  if (!eq) return st;
  return { ...st, value: eq.to, origin: "equivalence", equivalence: { id: eq.id, from: st.value } };
}

/** `true` si el registro vence con la retención: no aceptado y sin cambios desde antes de `limite` (instante ISO) */
export function expiredRecord(r: Pick<FieldEquivalence, "status" | "updatedAt">, limite: string): boolean {
  return r.status !== "aceptada" && r.updatedAt < limite;
}
