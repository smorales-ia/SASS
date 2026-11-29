import { STATUS_LABELS } from "@capabase/core";
import type { JobStatus } from "@capabase/core/client";

/** Rótulos del estado de una operación, en el lenguaje del estudio */
export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  ...STATUS_LABELS,
  borrador: "Sin insumos",
  documentos_cargados: "Insumos cargados",
  extrayendo: "Leyendo datos",
  pendiente_revision: "Por revisar",
  aprobada: "Aprobada",
  generando: "Generando",
  generada: "Lista",
  cancelada: "Cancelada",
  error_extraccion: "Error al leer",
  error_generacion: "Error al generar",
};

export type StatusTone = "neutral" | "info" | "warning" | "success" | "danger" | "progress";

export const JOB_STATUS_TONE: Record<JobStatus, StatusTone> = {
  borrador: "neutral",
  documentos_cargados: "neutral",
  extrayendo: "progress",
  pendiente_revision: "warning",
  aprobada: "info",
  generando: "progress",
  generada: "success",
  cancelada: "neutral",
  error_extraccion: "danger",
  error_generacion: "danger",
};

/** Filtros de estado del historial (valores que acepta la API, separados por coma) */
export const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: "todos", label: "Todos los estados" },
  { value: "borrador,documentos_cargados", label: "Esperando insumos" },
  { value: "extrayendo,generando", label: "En proceso" },
  { value: "pendiente_revision,aprobada", label: "Por revisar" },
  { value: "generada", label: "Listas" },
  { value: "error_extraccion,error_generacion", label: "Con error" },
  { value: "cancelada", label: "Canceladas" },
];

/** Documento que produce cada plantilla, para los rótulos ("Ver escritura", "Ver informe") */
export function outputLabel(templateId: string | undefined): string {
  return templateId === "informe-final-cierre" ? "informe" : "escritura";
}

/** Acción principal que corresponde al estado de la operación */
export function primaryAction(id: string, status: JobStatus, templateId?: string): { label: string; href: string } {
  const doc = outputLabel(templateId);
  switch (status) {
    case "borrador":
    case "documentos_cargados":
    case "cancelada":
      return { label: "Continuar con insumos", href: `/operaciones/${id}/insumos` };
    case "extrayendo":
      return { label: "Ver avance", href: `/operaciones/${id}/insumos` };
    case "error_extraccion":
      return { label: "Revisar y reintentar", href: `/operaciones/${id}/insumos` };
    case "pendiente_revision":
    case "aprobada":
      return { label: "Revisar datos", href: `/operaciones/${id}/revision` };
    case "error_generacion":
      return { label: "Revisar y reintentar", href: `/operaciones/${id}/revision` };
    case "generando":
      return { label: "Ver avance", href: `/operaciones/${id}` };
    case "generada":
      return { label: `Ver ${doc}`, href: `/operaciones/${id}` };
    default:
      return { label: "Abrir", href: `/operaciones/${id}` };
  }
}
