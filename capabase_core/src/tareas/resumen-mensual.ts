/**
 * Tarea diaria `resumen_mensual` (#66 RF-74): solo el día 1 de America/Santiago, a cada empresa que creó al menos un
 * trabajo el mes anterior (archivados incluidos), le emite el aviso `resumen_mensual` (a sus admins, solo correo, activo
 * por omisión y apagable por cada admin) con el total del mes y el enlace a la vista mensual (`reports.path?mes=AAAA-MM`).
 * El período de la clave de RF-25 es el mes, así correrla otra vez ese día no repite el aviso; un día 1 perdido no se
 * recupera. Sin `reports` en el pack no avisa. Un error en una empresa no detiene a las otras.
 */
import type { Avisos } from "../avisos/avisos";
import { enlaceApp } from "../plataforma/acciones";
import { mesAnterior, trabajosDelMes } from "../reportes/mensual";
import type { Store } from "../store/store";
import type { Job, Org, Pack } from "../types";
import { formatMonthLong, santiagoDay, santiagoMonth } from "../util/chile";

export interface DepsResumenMensual {
  store: Store;
  avisos: Pick<Avisos, "emitir">;
  /** Los reportes del pack; sin ellos la tarea no hace nada */
  reports?: Pack["reports"];
  /** La unidad en plural del pack (`branding.jobNoun.plural`) */
  unidad: string;
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Emite los resúmenes del mes anterior el día 1 y devuelve a cuántas empresas avisó */
export async function tareaResumenMensual(deps: DepsResumenMensual, ahora: Date): Promise<{ empresas: number }> {
  const hoy = santiagoDay(ahora);
  const mesActual = santiagoMonth(ahora);
  if (!deps.reports || !hoy || !mesActual || !hoy.endsWith("-01")) return { empresas: 0 };
  const mes = mesAnterior(mesActual);
  const enlace = enlaceApp(`${deps.reports.path}?mes=${mes}`);
  let empresas = 0;
  for (const org of await deps.store.collection<Org>("orgs").find()) {
    try {
      const total = trabajosDelMes(await deps.store.paraEmpresa(org.id).collection<Job>("jobs").find(), mes).length;
      if (!total) continue;
      await deps.avisos.emitir("resumen_mensual", {
        orgId: org.id,
        periodo: mes,
        periodoTexto: formatMonthLong(mes),
        empresa: org.name,
        unidad: deps.unidad,
        total,
        enlace,
      });
      empresas += 1;
    } catch (e) {
      console.error(`[capabase] tarea resumen_mensual: la empresa ${org.id} falló: ${mensaje(e)}`);
    }
  }
  return { empresas };
}
