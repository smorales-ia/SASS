"use client";

import { useRef } from "react";
import { useParams } from "next/navigation";
import { api, type Job } from "@capabase/core/client";
import { useInterval, useResource } from "@/lib/use-resource";

export const BUSY_STATUSES: Job["status"][] = ["extrayendo", "generando"];

/** Operación de la ruta actual; se consulta cada 1,5 s mientras el motor está trabajando. */
export function useJob() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const res = useResource(() => api.getJob(id), [id]);
  const busy = !!res.data && BUSY_STATUSES.includes(res.data.status);
  const inFlight = useRef(false);
  const { setData } = res;
  useInterval(
    () => {
      // nunca se encolan consultas: si la anterior no ha vuelto, se espera al siguiente turno
      if (inFlight.current) return;
      inFlight.current = true;
      api
        .getJob(id)
        .then((j) => setData(j))
        .catch(() => undefined)
        .finally(() => {
          inFlight.current = false;
        });
    },
    1500,
    busy,
  );
  return { id, ...res, job: res.data, busy };
}
