/**
 * Cambiar, cancelar y reanudar el plan de la empresa (Spec RF-24 · RF-11 · RF-12 · RF-13 · RN-02 · RN-07 · respuestas
 * RF-24 · P1–P6, RF-20 · P1 y P3, RF-21 · P2, INT-1 · P2) y el cierre de una cancelación vencida, que corre en la tarea
 * diaria `cobros` (`cobro/morosidad.ts`).
 *
 * Solo un admin (el motor mira el rol antes de llamar aquí), sin exigir el correo confirmado ni la cuenta activa: con la
 * cuenta suspendida responde la regla del estado (409), nunca 402. Ninguna comprobación deja efectos si falla, y el orden es
 * fijo:
 * - `change-plan { planId }`: plan (400) → estado → cancelación pendiente (con un proveedor que declara `sinReanudar`, el
 *   409 dice desde qué día se puede contratar, porque no hay reanudación que pedir) → miembros (el texto vive en
 *   `plataforma/limites.ts`) → plan a convenir con una pasarela → proveedor → `planProximo` (rige desde el próximo período:
 *   pasa a `planId` cuando se confirma el pago, en `cobro/aplicar.ts`; sin prorrateo).
 * - `cancel`: estado → ya cancelado → proveedor → `cancelarAlFinal`; el acceso sigue hasta `periodoFin`.
 * - `resume`: suscripción pagada que la pasarela ya canceló (409 sin llamar al proveedor; en `activa` antes de `periodoFin`
 *   dice desde qué día se puede contratar, si no, que vuelvas a contratar; #65 RF-23) → cancelación pendiente que aún no
 *   vence → un proveedor que declara `sinReanudar` (Flow, respuesta RF-43 · P0) responde 409 con desde qué día se puede
 *   contratar, sin llamarlo ni cambiar nada → proveedor → sin `cancelarAlFinal`.
 *
 * Primero el proveedor y después el cambio local: si el proveedor falla, el error sale como 500 genérico del handler y la
 * suscripción queda igual. El proveedor es la pasarela de la suscripción viva, aunque el último pago haya sido manual
 * (#92 · S1–S2); sin ella, el de la suscripción (`manual` si falta, sin llamadas externas); si su pasarela no se sabe o ya
 * no es la elegida (se quitaron sus variables), tampoco hay a quién llamar. La regla del estado se mira otra vez dentro
 * del `update` (`plataforma/suscripciones.ts`).
 */
import type { Avisos } from "../avisos/avisos";
import { avisarConversion } from "../embudo/conversion";
import { PANTALLA_PLAN, enlaceApp } from "../plataforma/acciones";
import { exigirMiembrosParaPlan } from "../plataforma/limites";
import { planPorId } from "../plataforma/planes";
import { canceladaEnPasarela, pasarelaDeSuscripcion, suscripcionViva, type Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Org, Session, Suscripcion } from "../types";
import { formatDateLong, santiagoDay } from "../util/chile";
import { HttpError } from "../util/misc";
import type { ProveedorCobro } from "./proveedor";

const PLAN_NO_EXISTE = "El plan no existe";
const SIN_PLAN_EN_CURSO = "Tu cuenta no tiene un plan en curso";
const CANCELACION_PENDIENTE = "Tu plan tiene una cancelación pendiente. Reanúdalo para cambiar de plan.";
const YA_CANCELADO = "Tu plan ya tiene una cancelación pendiente";
const SIN_CANCELACION = "Tu plan no tiene una cancelación pendiente";
/** 409 de cambiar a un plan que la pasarela no cobra (RN-07); Lemon Squeezy usa el mismo para un plan sin variante (RF-44) */
export const PLAN_A_CONVENIR = "Este plan es a convenir. Escríbenos para coordinar el cambio.";
/** Los dos 409 de una suscripción que la pasarela ya canceló (#65 RF-23 · S1): viven solo aquí */
const CANCELADA_EN_PASARELA = "Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar.";
const VOLVER_A_CONTRATAR = `${CANCELADA_EN_PASARELA} Vuelve a contratar un plan.`;
/** 409 de `activa` antes de `periodoFin`: desde qué día (Santiago, «10 de enero de 2027») se puede contratar (S4) */
export function canceladaHasta(periodoFin: string): string {
  return `${CANCELADA_EN_PASARELA} Podrás contratar un plan desde el ${formatDateLong(santiagoDay(periodoFin))}.`;
}
/** `{motivo}` del `cuenta_suspendida` al cerrar una cancelación (respuesta RF-24 · P4) */
const MOTIVO_CANCELACION = "plan cancelado";

export interface DepsCambios {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa" | "fijarPlanProximo" | "marcarCancelacion" | "deshacerCancelacion">;
  cobro: { readonly proveedor: ProveedorCobro };
}

export interface DepsCierre {
  /** Para el aviso `cuenta_cancelada` al embudo de venta (issue #82) */
  store: Store;
  suscripciones: Pick<Suscripciones, "cerrarCancelacion">;
  avisos: Pick<Avisos, "emitir">;
  cobro: { readonly proveedor: ProveedorCobro };
}

/**
 * El adaptador al que se avisa un cambio de la suscripción; `null` = cobro manual, sin llamada externa. `GET account` lo
 * usa para decir si el plan se puede reanudar (`plataforma/cuenta.ts`). Con una suscripción viva (#92 · S1) es su
 * pasarela (S2), aunque el último pago haya sido manual; desconocida, nadie. Sin suscripción viva, el `proveedor` del
 * último pago, como antes
 */
export function proveedorDe(cobro: { readonly proveedor: ProveedorCobro }, sus: Suscripcion): ProveedorCobro | null {
  const id = suscripcionViva(sus) ? pasarelaDeSuscripcion(sus) : (sus.proveedor ?? "manual");
  return !!id && id !== "manual" && cobro.proveedor.id === id ? cobro.proveedor : null;
}

/** Una pasarela cobra la cuenta (RN-07 · #92 · S9): tiene una suscripción viva o el último pago fue de una pasarela */
const cobraPorPasarela = (sus: Suscripcion) => suscripcionViva(sus) || (sus.proveedor ?? "manual") !== "manual";

// ───────────── reglas del estado: se miran antes del proveedor y otra vez dentro del `update` ─────────────
function exigirEnCurso(x: Suscripcion): void {
  if (x.estado !== "activa" && x.estado !== "pago_pendiente") throw new HttpError(409, SIN_PLAN_EN_CURSO);
}
function reglaCambio(x: Suscripcion): void {
  exigirEnCurso(x);
  if (x.cancelarAlFinal) throw new HttpError(409, CANCELACION_PENDIENTE);
}
function reglaCancelar(x: Suscripcion): void {
  exigirEnCurso(x);
  if (x.cancelarAlFinal) throw new HttpError(409, YA_CANCELADO);
}
const reglaReanudar = (ahora: Date) => (x: Suscripcion) => {
  // la pasarela ya canceló la pagada: no se reanuda; en `activa` antes del fin del período dice desde cuándo contratar (#65 RF-23)
  if (canceladaEnPasarela(x)) {
    const espera = x.estado === "activa" && ahora.getTime() < Date.parse(x.periodoFin);
    throw new HttpError(409, espera ? canceladaHasta(x.periodoFin) : VOLVER_A_CONTRATAR);
  }
  if (!x.cancelarAlFinal || ahora.getTime() >= Date.parse(x.periodoFin)) throw new HttpError(409, SIN_CANCELACION);
};

/** `POST account/change-plan { planId }` */
export async function cambiarPlan(deps: DepsCambios, s: Session, input: { planId?: unknown }): Promise<void> {
  const orgId = s.org.id;
  const sus = await deps.suscripciones.deEmpresa(orgId);
  const planId = typeof input?.planId === "string" ? input.planId : "";
  const plan = planId ? await planPorId(deps.store, planId) : undefined;
  // un plan oculto solo vale si ya es el de la cuenta (respuesta RF-20 · P3)
  if (!plan || (!plan.visible && plan.id !== sus.planId)) throw new HttpError(400, PLAN_NO_EXISTE);
  exigirEnCurso(sus);
  // con una pasarela que no reanuda (Flow, respuesta RF-43 · P0) no se pide reanudar: se dice desde cuándo contratar
  if (sus.cancelarAlFinal && proveedorDe(deps.cobro, sus)?.sinReanudar) throw new HttpError(409, canceladaHasta(sus.periodoFin));
  reglaCambio(sus);
  await exigirMiembrosParaPlan(deps.store, orgId, plan);
  // una pasarela no cobra un plan sin precio: ese plan se coordina a mano (RN-07); con cobro manual se permite
  if (cobraPorPasarela(sus) && !plan.precioMensual) throw new HttpError(409, PLAN_A_CONVENIR);
  await proveedorDe(deps.cobro, sus)?.cambiarPlan(sus, plan);
  await deps.suscripciones.fijarPlanProximo(orgId, plan.id, reglaCambio);
}

/** `POST account/cancel` */
export async function cancelarPlan(deps: DepsCambios, s: Session): Promise<void> {
  const sus = await deps.suscripciones.deEmpresa(s.org.id);
  reglaCancelar(sus);
  await proveedorDe(deps.cobro, sus)?.cancelar(sus);
  await deps.suscripciones.marcarCancelacion(s.org.id, reglaCancelar);
}

/** `POST account/resume`: solo antes de que venza el período */
export async function reanudarPlan(deps: DepsCambios, s: Session, ahora: Date = new Date()): Promise<void> {
  const sus = await deps.suscripciones.deEmpresa(s.org.id);
  const regla = reglaReanudar(ahora);
  regla(sus);
  const proveedor = proveedorDe(deps.cobro, sus);
  // la pasarela no deshace una cancelación (Flow, respuesta RF-43 · P0): 409 sin llamarla y sin cambiar la suscripción
  if (proveedor?.sinReanudar) throw new HttpError(409, canceladaHasta(sus.periodoFin));
  await proveedor?.reanudar(sus);
  await deps.suscripciones.deshacerCancelacion(s.org.id, regla);
}

/**
 * Cierra la cancelación vencida de una empresa (tarea `cobros`): primero el proveedor (con Mercado Pago, la suscripción
 * queda cancelada; su error sube y la cuenta queda igual, sin aviso), después `suspendida (cancelacion)` y el
 * `cuenta_suspendida` a los admins con período = el `periodoFin` cerrado. Si la pasarela ya informó cancelada la
 * suscripción pagada (`suscripcionExternaCancelada` igual a `suscripcionExterna`, #63 RF-23), no se le pide de nuevo.
 * Una empresa que llegó desde el embudo de venta le avisa `cuenta_cancelada` (issue #82 · P2), sin esperarlo.
 * `false` si la cuenta ya no estaba para cerrar.
 */
export async function cerrarCancelacionVencida(deps: DepsCierre, org: Org, sus: Suscripcion, ahora: Date): Promise<boolean> {
  const proveedor = canceladaEnPasarela(sus) ? null : proveedorDe(deps.cobro, sus);
  if (proveedor?.cerrarCancelacion) await proveedor.cerrarCancelacion(sus);
  const cerrada = await deps.suscripciones.cerrarCancelacion(org.id, ahora);
  if (!cerrada) return false;
  void avisarConversion(deps.store, org.id, "cuenta_cancelada");
  await deps.avisos.emitir("cuenta_suspendida", { orgId: org.id, periodo: cerrada.periodoFin, empresa: org.name, motivo: MOTIVO_CANCELACION, enlace: enlaceApp(PANTALLA_PLAN) });
  return true;
}
