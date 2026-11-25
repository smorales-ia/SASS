/**
 * @capabase/core — entrada universal (segura para navegador): tipos y utilidades puras.
 * El motor está en "@capabase/core/server"; el SDK de navegador en "@capabase/core/client".
 */
export type * from "./types";
export * from "./util/chile";
export { normalizeText } from "./util/text";
export { displayValue, isFieldActive, normalizeValue, shiftDecimal } from "./engine/values";
export const STATUS_LABELS: Record<import("./types").JobStatus, string> = {
  borrador: "Borrador",
  documentos_cargados: "Archivos cargados",
  extrayendo: "Procesando",
  pendiente_revision: "Por revisar",
  aprobada: "Aprobada",
  generando: "Procesando",
  generada: "Listo",
  cancelada: "Cancelado",
  error_extraccion: "Error",
  error_generacion: "Error",
};
