/**
 * Cobro `manual` (Spec RF-18 · RF-20 · RN-09): el de omisión y el de todo plan sin precio. No llama a ninguna pasarela:
 * contratar responde las instrucciones de pago (`CAPABASE_COBRO_INSTRUCCIONES` o el texto por omisión), el pago lo
 * registra un operador desde la consola y se aplica como `pago_confirmado`; no hay notificaciones ni nada que sincronizar,
 * y cambiar, cancelar o reanudar no tienen a quién avisar.
 */
import type { ProveedorCobro } from "./proveedor";

type Env = Record<string, string | undefined>;

const INSTRUCCIONES = "Te contactaremos para coordinar el pago.";

/** `env` se lee al contratar (no al crear el adaptador): un cambio de la variable vale sin reiniciar el motor */
export function cobroManual(env: Env = process.env): ProveedorCobro {
  return {
    id: "manual",
    iniciar: async () => ({ tipo: "instrucciones", texto: (env.CAPABASE_COBRO_INSTRUCCIONES ?? "").trim() || INSTRUCCIONES }),
    cambiarPlan: async () => undefined,
    cancelar: async () => undefined,
    reanudar: async () => undefined,
    procesarNotificacion: async () => [],
    sincronizar: async () => [],
  };
}
