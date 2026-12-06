/**
 * Proveedor de cobro (Spec RF-18 · RN-07 · RN-09). La interfaz que cumple todo adaptador de pasarela (`manual` hoy; Mercado
 * Pago, Flow y Lemon Squeezy se enchufan después pasando la batería de contrato, sin tocar el núcleo), los eventos de pago
 * que devuelven y la elección del proveedor por `CAPABASE_COBRO`: sin valor o con `manual`, el cobro es manual; con un
 * proveedor que no existe o no tiene sus variables, también, y el log lo avisa una sola vez nombrando la variable, nunca
 * un valor. Un plan sin precio se cobra siempre a mano. Los eventos los aplica un solo lugar: `cobro/aplicar.ts`.
 */
import type { Org, Plan, Suscripcion } from "../types";
import { cobroManual } from "./manual";

type Env = Record<string, string | undefined>;

/** Lo que responde `POST account/subscribe`: ir a pagar a la pasarela o las instrucciones del pago manual */
export type InicioCobro = { tipo: "redirigir"; url: string } | { tipo: "instrucciones"; texto: string };

/** Una notificación del proveedor tal como llega: cabeceras (claves en minúsculas), query y el cuerpo crudo */
export interface NotificacionCobro {
  cabeceras: Record<string, string>;
  query: Record<string, string>;
  cuerpo: string;
}

/**
 * Un evento de pago. `monto`: CLP en texto canónico (RN-05); `fecha` `AAAA-MM-DD`; `periodo` `AAAA-MM`. En
 * `suscripcion_cancelada`, `idExterno` es la clave que le pone el adaptador (si no trae, el evento no se deduplica).
 */
export type EventoCobro =
  | { tipo: "pago_confirmado"; orgId: string; idExterno: string; monto: string; moneda: "CLP"; fecha: string; periodo: string }
  | { tipo: "pago_rechazado"; orgId: string; idExterno: string; motivo: string }
  | { tipo: "suscripcion_cancelada"; orgId: string; idExterno?: string };

export interface ProveedorCobro {
  /** `manual`, `mercadopago`, …: el `:proveedor` de las rutas `cobro/:proveedor/*` y el prefijo de `eventos_cobro` */
  readonly id: string;
  iniciar(org: Org, plan: Plan): Promise<InicioCobro>;
  cambiarPlan(sus: Suscripcion, plan: Plan): Promise<void>;
  cancelar(sus: Suscripcion): Promise<void>;
  reanudar(sus: Suscripcion): Promise<void>;
  /** Valida la notificación (una firma inválida lanza `HttpError(401)`) y devuelve lo que confirma la consulta al proveedor */
  procesarNotificacion(n: NotificacionCobro): Promise<EventoCobro[]>;
  /** Los eventos de la suscripción que el proveedor informa, notificados o no */
  sincronizar(sus: Suscripcion): Promise<EventoCobro[]>;
}

/**
 * El proveedor de `CAPABASE_COBRO`. Sin valor o `manual` → manual, sin log. Otro valor: ningún adaptador existe aún en el
 * núcleo (RF-21 suma `mercadopago` con sus variables), así que es manual con una línea de aviso.
 */
export function cobroFromEnv(env: Env = process.env): ProveedorCobro {
  const pedido = (env.CAPABASE_COBRO ?? "").trim().toLowerCase();
  if (pedido && pedido !== "manual") {
    console.warn("[capabase] CAPABASE_COBRO pide un proveedor de cobro que no existe o no tiene sus variables: se usa el cobro manual");
  }
  return cobroManual(env);
}

/** El proveedor con que se cobra un plan: el elegido, salvo un plan sin precio, que siempre va a mano (RN-07) */
export function proveedorPara(elegido: ProveedorCobro, manual: ProveedorCobro, plan: Pick<Plan, "precioMensual">): ProveedorCobro {
  return plan.precioMensual ? elegido : manual;
}
