import type { JobParams, JobStatus, Length, OutputFormat, ProcessingLevel, Role } from "@capabase/core/client";

/** Agrupación visible de estados: lo que la persona entiende */
export type StatusGroup = "listo" | "procesando" | "error" | "borrador";

export const STATUS_GROUPS: Record<StatusGroup, { label: string; statuses: JobStatus[] }> = {
  listo: { label: "Listo", statuses: ["generada"] },
  procesando: { label: "Procesando", statuses: ["extrayendo", "generando", "aprobada"] },
  error: { label: "Error", statuses: ["error_extraccion", "error_generacion"] },
  borrador: { label: "Borrador", statuses: ["borrador", "documentos_cargados", "cancelada", "pendiente_revision"] },
};

export function statusGroup(status: JobStatus): StatusGroup {
  for (const [group, def] of Object.entries(STATUS_GROUPS) as Array<[StatusGroup, { statuses: JobStatus[] }]>) {
    if (def.statuses.includes(status)) return group;
  }
  return "borrador";
}

/** Adónde lleva una tarjeta o fila según su estado */
export function jobHref(job: { id: string; status: JobStatus }): string {
  switch (statusGroup(job.status)) {
    case "borrador":
      return `/nuevo?id=${job.id}`;
    case "procesando":
      return `/trabajos/${job.id}/proceso`;
    default:
      return `/trabajos/${job.id}`;
  }
}

export function jobActionLabel(status: JobStatus): string {
  switch (statusGroup(status)) {
    case "borrador":
      return "Continuar";
    case "procesando":
      return "Ver progreso";
    default:
      return "Ver";
  }
}

export const LEVEL_OPTIONS: Array<{ value: ProcessingLevel; label: string; description: string }> = [
  { value: "rapido", label: "Rápido", description: "Resultado ágil para documentos simples." },
  { value: "equilibrado", label: "Equilibrado", description: "Buen balance entre velocidad y detalle." },
  { value: "maxima", label: "Máxima precisión", description: "Lectura más cuidadosa para documentos complejos." },
];

export const LEVEL_LABELS: Record<ProcessingLevel, string> = { rapido: "Rápido", equilibrado: "Equilibrado", maxima: "Máxima precisión" };

export const LENGTH_OPTIONS: Array<{ value: Length; label: string; description: string }> = [
  { value: "breve", label: "Breve", description: "Lo esencial" },
  { value: "estandar", label: "Estándar", description: "Equilibrado" },
  { value: "detallado", label: "Detallado", description: "Más contexto" },
];

/** Idiomas del resultado: código de ajustes → nombre que recibe el motor */
export const LANGUAGES: Array<{ code: string; name: string; label: string }> = [
  { code: "es", name: "español", label: "Español" },
  { code: "en", name: "inglés", label: "Inglés" },
  { code: "pt", name: "portugués", label: "Portugués" },
  { code: "fr", name: "francés", label: "Francés" },
];

export function languageName(code: string | undefined): string {
  return LANGUAGES.find((l) => l.code === code)?.name ?? "español";
}

export const FORMAT_OPTIONS: Array<{ value: Exclude<OutputFormat, "html">; label: string; short: string }> = [
  { value: "docx", label: "Word (.docx)", short: "Word" },
  { value: "pdf", label: "PDF (.pdf)", short: "PDF" },
  { value: "md", label: "Markdown (.md)", short: "Markdown" },
];

export function isDownloadFormat(v: string | null | undefined): v is "docx" | "pdf" | "md" {
  return v === "docx" || v === "pdf" || v === "md";
}

export const ROLE_LABELS: Record<Role, string> = { admin: "Admin", editor: "Editor", lector: "Lector" };

export const DEFAULT_PARAMS: Required<Pick<JobParams, "language" | "length" | "level">> & { instructions: string } = {
  language: "español",
  length: "estandar",
  level: "equilibrado",
  instructions: "",
};

export const DEFAULT_TEMPLATE_ID = "resumen-ejecutivo";
export const FROM_SCRATCH_TEMPLATE_ID = "desde-cero";

export const ACCEPTED_EXTENSIONS = ["pdf", "docx", "xlsx", "xls", "csv", "txt", "md", "json", "png", "jpg", "jpeg", "webp"];
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function extensionOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}
