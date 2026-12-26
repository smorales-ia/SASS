/**
 * Proveedor de cobro (Spec RF-18 · RN-07 · RN-09). La interfaz que cumple todo adaptador de pasarela (`manual`, `mercadopago`
 * y `flow` hoy; Lemon Squeezy se enchufa después pasando la batería de contrato, sin tocar el núcleo), los eventos de pago
 * que devuelven y la elección del proveedor por `CAPABASE_COBRO`: sin valor o con `manual`, el cobro es manual; con un
 * proveedor que no existe o no tiene sus variables, también, y el log lo avisa una sola vez nombrando la variable, nunca
 * un valor. Un plan sin precio se cobra siempre a mano. Los eventos los aplica un solo lugar: `cobro/aplicar.ts`.
 */
import type { Org, Plan, Suscripcion } from "../types";
import { faltantesFlow, flowFromEnv } from "./flow";
import { cobroManual } from "./manual";
import { faltantesMercadoPago, mercadoPagoFromEnv } from "./mercadopago";

type Env = Record<string, string | undefined>;

/**
 * Lo que da `iniciar`: ir a pagar a la pasarela o las instrucciones del pago manual. `idExterno` es el id de la
 * suscripción creada en la pasarela (RF-21): `contratar` lo anota como intento y no lo pone en la respuesta HTTP.
 */
export type InicioCobro = { tipo: "redirigir"; url: string; idExterno?: string } | { tipo: "instrucciones"; texto: string };

/** Una notificación del proveedor tal como llega: cabeceras (claves en minúsculas), query y el cuerpo crudo */
export interface NotificacionCobro {
  cabeceras: Record<string, string>;
  query: Record<string, string>;
  cuerpo: string;
}

/**
 * Un evento de pago. `monto`: CLP en texto canónico (RN-05); `fecha` `AAAA-MM-DD`; `periodo` `AAAA-MM`. En
 * `suscripcion_cancelada`, `idExterno` es la clave que le pone el adaptador (si no trae, el evento no se deduplica).
 * En `pago_confirmado`, `suscripcionExterna` es la suscripción de la pasarela que se pagó (todo adaptador de pasarela la
 * informa; el pago manual no la trae).
 *
 * En `pago_rechazado` (RF-23, #63): `fecha` es el día del cobro en America/Santiago (sin ella, el rechazo se aplica sin
 * mirar los pagos); `devuelto` marca la devolución o el contracargo de un pago ya cobrado, con su `monto` si se pudo leer.
 * En `suscripcion_cancelada`, `suscripcionExterna` es la suscripción de la pasarela que se canceló.
 */
export type EventoCobro =
  | { tipo: "pago_confirmado"; orgId: string; idExterno: string; monto: string; moneda: "CLP"; fecha: string; periodo: string; suscripcionExterna?: string }
  | { tipo: "pago_rechazado"; orgId: string; idExterno: string; motivo: string; fecha?: string; devuelto?: true; monto?: string }
  | { tipo: "suscripcion_cancelada"; orgId: string; idExterno?: string; suscripcionExterna?: string };

export interface ProveedorCobro {
  /** `manual`, `mercadopago`, …: el `:proveedor` de las rutas `cobro/:proveedor/*` y el prefijo de `eventos_cobro` */
  readonly id: string;
  /**
   * Declara que la pasarela no puede deshacer una cancelación (Flow, respuesta RF-43 · P0): `POST account/resume` responde
   * 409 sin llamarla, `GET account` lo informa y su `reanudar` rechaza con 409 sin peticiones (lo exige la batería)
   */
  readonly sinReanudar?: true;
  iniciar(org: Org, plan: Plan): Promise<InicioCobro>;
  cambiarPlan(sus: Suscripcion, plan: Plan): Promise<void>;
  cancelar(sus: Suscripcion): Promise<void>;
  reanudar(sus: Suscripcion): Promise<void>;
  /** Valida la notificación (una firma inválida lanza `HttpError(401)`) y devuelve lo que confirma la consulta al proveedor */
  procesarNotificacion(n: NotificacionCobro): Promise<EventoCobro[]>;
  /** Los eventos de la suscripción que el proveedor informa, notificados o no */
  sincronizar(sus: Suscripcion): Promise<EventoCobro[]>;
  /**
   * Vuelta del navegador desde la pasarela (opcional): consulta al proveedor con lo que trae la query y devuelve solo lo
   * que sale de esa consulta; nunca confirma un pago por sí sola (lo confirma la notificación)
   */
  procesarVuelta?(query: Record<string, string>): Promise<EventoCobro[]>;
  /**
   * Cierre de una cancelación al fin del período (opcional, RF-24): lo llama la tarea `cobros` antes de suspender la
   * cuenta. Solo lo trae la pasarela que debe dejar de cobrar en ese momento (Mercado Pago); `manual` no lo necesita
   */
  cerrarCancelacion?(sus: Suscripcion): Promise<void>;
  /**
   * Anula en la pasarela una suscripción que ya no sirve (opcional, RF-21): la usa `contratar` antes de crear otra. Si ya
   * estaba anulada, termina sin cambios; si no puede, rechaza. `manual` no la tiene
   */
  anular?(suscripcionExterna: string): Promise<void>;
}

/**
 * El proveedor de `CAPABASE_COBRO`. Sin valor o `manual` → manual, sin log. `mercadopago` o `flow` con sus variables → su
 * adaptador (`producto` va en el concepto de la suscripción o en el nombre del plan). Otro valor, o `mercadopago` o `flow`
 * sin sus variables: manual con una línea de aviso que nombra solo variables.
 */
export function cobroFromEnv(env: Env = process.env, o: { producto?: string } = {}): ProveedorCobro {
  const pedido = (env.CAPABASE_COBRO ?? "").trim().toLowerCase();
  if (pedido === "mercadopago") {
    const mp = mercadoPagoFromEnv(env, o);
    if (mp) return mp;
    console.warn(`[capabase] CAPABASE_COBRO pide mercadopago pero faltan ${faltantesMercadoPago(env).join(", ")}: se usa el cobro manual`);
  } else if (pedido === "flow") {
    const flow = flowFromEnv(env, o);
    if (flow) return flow;
    console.warn(`[capabase] CAPABASE_COBRO pide flow pero faltan ${faltantesFlow(env).join(", ")}: se usa el cobro manual`);
  } else if (pedido && pedido !== "manual") {
    console.warn("[capabase] CAPABASE_COBRO pide un proveedor de cobro que no existe o no tiene sus variables: se usa el cobro manual");
  }
  return cobroManual(env);
}

/** El proveedor con que se cobra un plan: el elegido, salvo un plan sin precio, que siempre va a mano (RN-07) */
export function proveedorPara(elegido: ProveedorCobro, manual: ProveedorCobro, plan: Pick<Plan, "precioMensual">): ProveedorCobro {
  return plan.precioMensual ? elegido : manual;
}
