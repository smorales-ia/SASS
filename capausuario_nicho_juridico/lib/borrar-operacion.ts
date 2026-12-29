import type { JobSummary } from "@capabase/core/client";

// #66 RF-75: la baja borra también sus correos, sus enlaces y los archivos que la app dejó en su carpeta
const DESCRIPCION =
  "Se borran de la app sus insumos, datos revisados, versiones, cotejos, correos asociados y enlaces de seguimiento, y los archivos que la app guardó en su carpeta. Esta acción no se puede deshacer.";

/**
 * Texto del diálogo de borrar una operación. Si ya se procesó (`startedAt`, el mismo dato con que el núcleo deja la marca
 * al borrarla), avisa que no devuelve el cupo del mes (RF-56 · respuesta P1); si no, queda como antes.
 */
export function descripcionBorrarOperacion(job: Pick<JobSummary, "startedAt">): string {
  return job.startedAt ? `${DESCRIPCION} Borrarla no devuelve el cupo del mes.` : DESCRIPCION;
}
