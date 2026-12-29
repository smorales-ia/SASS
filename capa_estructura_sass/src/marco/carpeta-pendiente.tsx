"use client";

/**
 * Aviso «No se pudo guardar en la carpeta» de una operación (#67 RF-76), que cada nicho monta en su resultado. Lista
 * cada salida que no llegó a la carpeta con su motivo (el que guardó el núcleo, nunca un error crudo) y, para un editor
 * o admin, el botón «Volver a guardar» de cada una con su progreso (Regla D). Una salida reemplazada por el cierre no
 * se muestra; sin pendientes no pinta nada. El texto del aviso y del botón vienen del SDK.
 */
import { type GeneratedOutput, type Job, NO_SE_PUDO_GUARDAR_EN_CARPETA, VOLVER_A_GUARDAR, api } from "@capabase/core/client";

import { Alerta } from "../comun/alerta";
import { BotonAccion, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";

export interface CarpetaPendienteProps {
  job: Pick<Job, "id" | "outputs">;
  /** Editor o admin: el botón «Volver a guardar». La pantalla no decide permisos: el servidor responde 403 igual. */
  puedeEditar: boolean;
  /** El trabajo que devolvió el núcleo tras volver a guardar */
  onJob: (job: Job) => void;
}

export function CarpetaPendiente({ job, puedeEditar, onJob }: CarpetaPendienteProps) {
  const pendientes = (job.outputs ?? []).filter((o) => o.folderError && !o.replacedBy);
  if (!pendientes.length) return null;
  return (
    <Alerta tono="warning" titulo={NO_SE_PUDO_GUARDAR_EN_CARPETA}>
      <ul className="flex flex-col gap-3">
        {pendientes.map((o) => (
          <SalidaPendiente key={o.id} jobId={job.id} salida={o} puedeEditar={puedeEditar} onJob={onJob} />
        ))}
      </ul>
    </Alerta>
  );
}

function SalidaPendiente({ jobId, salida, puedeEditar, onJob }: { jobId: string; salida: GeneratedOutput; puedeEditar: boolean; onJob: (job: Job) => void }) {
  const guardar = useAccion<void>(async () => {
    const job = await api.saveOutputToFolder(jobId, salida.id);
    onJob(job);
    // RF-76 C7: con la carpeta aún caída el núcleo responde 200 con el motivo; va junto al botón y lo rehabilita
    const sigue = job.outputs?.find((o) => o.id === salida.id)?.folderError;
    if (sigue) throw new Error(`${NO_SE_PUDO_GUARDAR_EN_CARPETA}. ${sigue.reason}`);
  });
  return (
    <li className="flex flex-col gap-2">
      <p className="break-words">
        {salida.name}: {salida.folderError?.reason}
      </p>
      {puedeEditar ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <BotonAccion variant="outline" size="sm" className="h-11 sm:h-9 sm:w-auto" pendiente={guardar.pendiente} textoPendiente="Guardando…" onClick={() => void guardar.ejecutar()}>
            {VOLVER_A_GUARDAR}
          </BotonAccion>
          <MensajeError mensaje={guardar.error} />
        </div>
      ) : null}
    </li>
  );
}
