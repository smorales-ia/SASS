import type { JobSummary } from "@capabase/core/client";

const DESCRIPCION =
  "Se borran de la app sus insumos, datos revisados, versiones y cotejos. Esta acción no se puede deshacer. Los archivos que ya están en tu carpeta se mantienen.";

/**
 * Texto del diálogo de borrar una operación. Si ya se procesó (`startedAt`, el mismo dato con que el núcleo deja la marca
 * al borrarla), avisa que no devuelve el cupo del mes (RF-56 · respuesta P1); si no, queda como antes.
 */
export function descripcionBorrarOperacion(job: Pick<JobSummary, "startedAt">): string {
  return job.startedAt ? `${DESCRIPCION} Borrarla no devuelve el cupo del mes.` : DESCRIPCION;
}
