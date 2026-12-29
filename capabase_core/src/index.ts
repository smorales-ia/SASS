/**
 * @capabase/core — entrada universal (segura para navegador): tipos y utilidades puras.
 * El motor está en "@capabase/core/server"; el SDK de navegador en "@capabase/core/client".
 */
export type * from "./types";
export * from "./util/chile";
export { normalizeText } from "./util/text";
export { securityHeaders, type SecurityHeader } from "./util/security-headers";
export {
  POR_CONFIRMAR_SENTRY,
  avisarError,
  filtrarEvento,
  opcionesSentry,
  origenSentry,
  rutaComoPatron,
  type ContextoError,
  type EntradaOpcionesSentry,
  type OpcionesSentry,
  type ReportarError,
} from "./util/errores";
export { displayValue, isFieldActive, normalizeValue, shiftDecimal } from "./engine/values";
export { STAGE_BY_SYSTEM, applyStageFacts, currentStage, jobStageFacts, responsibleUserId } from "./engine/stages";
/** Días de aviso de vencimientos de una empresa (#66 RF-72), la misma fuente que usa el servidor */
export { DIAS_AVISO_VENCIMIENTO_OMISION, diasAvisoVencimiento, normalizarDiasAviso } from "./types";
/**
 * Nombre de la cookie de sesión de un SaaS. Es distinto por pack para que dos SaaS en el mismo dominio
 * (localhost en desarrollo no distingue puertos) no se cierren la sesión entre sí.
 */
export const sessionCookieName = (packId: string) => `cb_session_${packId.replace(/[^a-z0-9_]/gi, "_")}`;

/**
 * Interruptor único del ingreso con Google (RF-50): activo solo si `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` tienen
 * texto. Lo usan las rutas del núcleo (apagado, responden 404) y las pantallas (apagado, no hay botón). Lee solo si las
 * variables tienen texto; nunca devuelve su valor.
 */
export const ingresoGoogleActivo = (env: Record<string, string | undefined>): boolean =>
  Boolean(env.GOOGLE_CLIENT_ID?.trim()) && Boolean(env.GOOGLE_CLIENT_SECRET?.trim());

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
