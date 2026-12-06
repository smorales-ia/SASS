/**
 * Tarea diaria `prueba` (Spec RF-28 · RF-11 · RF-13 · respuestas RF-33 · P1 y P2): el único cierre de prueba del núcleo.
 * Cada empresa en `prueba` con `pruebaHasta` ≤ `ahora` pasa a `suspendida` con `suspendidaPor: "fin_prueba"`, con la
 * regla dentro del `update` de `Suscripciones.cerrarPrueba` (un pago que llega entre medio gana). Sin avisos aquí: el
 * de fin de prueba (`prueba_terminada`) es de RF-33, que reutiliza esta función; nunca `cuenta_suspendida`.
 * Un error en una empresa no detiene a las demás y queda en `console.error`.
 */
import type { Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Org } from "../types";

export interface DepsPrueba {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa" | "cerrarPrueba">;
}

const vencida = (estado: string, pruebaHasta: string, ahora: Date) => estado === "prueba" && Date.parse(pruebaHasta) <= ahora.getTime();

/** Suspende las pruebas vencidas a `ahora`; devuelve cuántas cerró */
export async function cerrarPruebas(deps: DepsPrueba, ahora: Date): Promise<{ suspendidas: number }> {
  let suspendidas = 0;
  for (const org of await deps.store.collection<Org>("orgs").find()) {
    try {
      const sus = await deps.suscripciones.deEmpresa(org.id);
      if (!vencida(sus.estado, sus.pruebaHasta, ahora)) continue;
      if (await deps.suscripciones.cerrarPrueba(org.id, ahora)) suspendidas += 1;
    } catch (e) {
      console.error(`[capabase] tarea prueba: la empresa ${org.id} falló: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { suspendidas };
}
