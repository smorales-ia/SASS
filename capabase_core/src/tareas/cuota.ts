/**
 * Tarea diaria `cuota` (Spec RF-28 · RF-12 · RF-30 · respuesta RF-28 · P5): avisa a los admins de cada empresa cuánto
 * del plan usó en el mes. `usados` = operaciones del mes de Santiago de `ahora` (RF-12 · RF-56), `unidad` = la del pack
 * y `limite` = `trabajosMes` del plan
 * de su suscripción; sale **solo el umbral más alto**: `cuota_100` si `usados ≥ limite`, si no `cuota_80` si
 * `usados × 100 ≥ 80 × limite`. El período del aviso es el mes de Santiago, así la clave de RF-25 no lo repite en el mes.
 * Una empresa cuyo plan ya no está en el catálogo no recibe nada; un error en una empresa no detiene a las demás.
 */
import type { Avisos } from "../avisos/avisos";
import { PANTALLA_PLAN, enlaceApp } from "../plataforma/acciones";
import { trabajosDelMes } from "../plataforma/limites";
import { planPorId } from "../plataforma/planes";
import type { Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Org } from "../types";
import { santiagoMonth } from "../util/chile";

export interface DepsCuota {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa">;
  avisos: Pick<Avisos, "emitir">;
  /** La unidad del cupo en plural (`unidadCupo(pack)`, RF-56); sin ella, «trabajos» */
  unidad?: string;
}

/** El umbral que corresponde a `usados` de `limite` (el más alto), o `null` si no llega al 80 % */
export function umbralCuota(usados: number, limite: number): 80 | 100 | null {
  if (!(limite > 0)) return null;
  if (usados >= limite) return 100;
  return usados * 100 >= 80 * limite ? 80 : null;
}

/**
 * Emite `cuota_80` o `cuota_100` a los admins de cada empresa que llegó a un umbral; devuelve cuántas están en un umbral
 * (el aviso de un umbral ya avisado en el mes no se repite: lo evita la clave de RF-25)
 */
export async function avisarCuota(deps: DepsCuota, ahora: Date): Promise<{ enUmbral: number }> {
  const periodo = santiagoMonth(ahora) ?? "";
  let enUmbral = 0;
  for (const org of await deps.store.collection<Org>("orgs").find()) {
    try {
      const sus = await deps.suscripciones.deEmpresa(org.id);
      const plan = await planPorId(deps.store, sus.planId);
      if (!plan) continue;
      const limite = plan.limites.trabajosMes;
      const usados = await trabajosDelMes(deps.store, org.id, ahora);
      const porcentaje = umbralCuota(usados, limite);
      if (porcentaje === null) continue;
      await deps.avisos.emitir(porcentaje === 100 ? "cuota_100" : "cuota_80", {
        orgId: org.id,
        periodo,
        porcentaje,
        empresa: org.name,
        usados,
        limite,
        unidad: deps.unidad || "trabajos",
        plan: plan.nombre,
        enlace: enlaceApp(PANTALLA_PLAN),
      });
      enUmbral += 1;
    } catch (e) {
      console.error(`[capabase] tarea cuota: la empresa ${org.id} falló: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { enUmbral };
}
