/**
 * Tarea diaria `vencimientos` (#66 RF-72): por cada fecha con vencimiento de cada trabajo no archivado, avisa al
 * responsable (`responsibleUserId` de RF-67: el asignado o, si no hay, quien creó el trabajo) en la app y por correo
 * (`vencimiento_proximo`, apagable por correo). Se avisa con el menor día configurado de la empresa al que ya se llegó
 * (`diaDeAviso`), solo antes del día del vencimiento (respuesta RF-72 · P3); el período de la clave de RF-25 es
 * `<jobId>:<plazoId>:<fecha>:<d>`, así cada día de aviso sale una sola vez aunque la tarea corra todos los días, y uno
 * perdido sale al día siguiente.
 *
 * Una persona responsable que ya no está en la empresa no recibe nada: queda una línea en `console.error` sin su correo
 * ni su nombre y las demás fechas se avisan igual. Un error en una empresa no detiene a las otras.
 */
import type { Avisos } from "../avisos/avisos";
import { responsibleUserId } from "../engine/stages";
import { enlaceApp } from "../plataforma/acciones";
import { diaDeAviso, diasEntre, vistaPlazos } from "../plazos/plazos";
import type { Store } from "../store/store";
import type { Job, Org, PackPlazos, User } from "../types";
import { diasAvisoVencimiento } from "../types";
import { formatDateLong, santiagoDay } from "../util/chile";

export interface DepsVencimientos {
  store: Store;
  avisos: Pick<Avisos, "emitir">;
  /** Los plazos del pack; sin ellos la tarea no hace nada */
  plazos?: PackPlazos;
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Emite los avisos del día y devuelve cuántas fechas avisó (una fecha ya avisada con ese día no se repite: la clave de RF-25) */
export async function tareaVencimientos(deps: DepsVencimientos, ahora: Date): Promise<{ avisados: number }> {
  const plazos = deps.plazos;
  const hoy = santiagoDay(ahora);
  if (!plazos || !hoy) return { avisados: 0 };
  const users = deps.store.collection<User>("users");
  const enlace = enlaceApp(plazos.enlace);
  let avisados = 0;
  for (const org of await deps.store.collection<Org>("orgs").find()) {
    try {
      const dias = diasAvisoVencimiento(org.settings);
      const jobs = await deps.store.paraEmpresa(org.id).collection<Job>("jobs").find();
      for (const job of jobs) {
        if (job.archivedAt) continue;
        for (const p of vistaPlazos(plazos.tipos, job.plazos)) {
          if (!p.fecha) continue;
          const faltan = diasEntre(hoy, p.fecha);
          const d = diaDeAviso(faltan, dias);
          if (d === null) continue;
          const uid = responsibleUserId(job);
          const persona = uid ? await users.get(uid) : undefined;
          if (!persona || persona.orgId !== org.id) {
            console.error(`[capabase] tarea vencimientos: el trabajo ${job.id} no tiene responsable en su empresa; no se avisa`);
            continue;
          }
          try {
            await deps.avisos.emitir("vencimiento_proximo", {
              orgId: org.id,
              uid: persona.id,
              periodo: `${job.id}:${p.id}:${p.fecha}:${d}`,
              plazo: p.nombre,
              trabajo: job.name,
              fecha: formatDateLong(p.fecha),
              dias: faltan,
              enlace,
            });
            avisados += 1;
          } catch (e) {
            console.error(`[capabase] tarea vencimientos: el aviso del trabajo ${job.id} falló: ${mensaje(e)}`);
          }
        }
      }
    } catch (e) {
      console.error(`[capabase] tarea vencimientos: la empresa ${org.id} falló: ${mensaje(e)}`);
    }
  }
  return { avisados };
}
