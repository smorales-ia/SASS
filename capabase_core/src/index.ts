/**
 * @capabase/core — entrada universal (segura para navegador): tipos y utilidades puras.
 * El motor está en "@capabase/core/server"; el SDK de navegador en "@capabase/core/client".
 */
export type * from "./types";
export * from "./util/chile";
export { normalizeText } from "./util/text";
export { securityHeaders, type SecurityHeader } from "./util/security-headers";
export { displayValue, isFieldActive, normalizeValue, shiftDecimal } from "./engine/values";
/**
 * Nombre de la cookie de sesión de un SaaS. Es distinto por pack para que dos SaaS en el mismo dominio
 * (localhost en desarrollo no distingue puertos) no se cierren la sesión entre sí.
 */
export const sessionCookieName = (packId: string) => `cb_session_${packId.replace(/[^a-z0-9_]/gi, "_")}`;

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
