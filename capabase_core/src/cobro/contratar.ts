/**
 * Contratar un plan: `POST account/subscribe { planId }` (Spec RF-20 · RF-19 · RF-06 · RF-13 · respuestas RF-19 · P5,
 * RF-20 · P1–P3, RF-21 · P4). Las comprobaciones van en un orden fijo y ninguna deja efectos si falla: rol admin (el motor,
 * antes de llamar aquí) → correo confirmado → plan → datos de facturación → plan ya contratado → miembros → proveedor y
 * aviso. Con la cuenta en prueba o suspendida se contrata (sin la regla de solo lectura), salvo la `suspendida (operador)`:
 * 409 tras los datos de facturación, sin efectos (#92 · S3). Con la cuenta `activa` o
 * `pago_pendiente` no se contrata (409), salvo que la pasarela ya haya cancelado la suscripción pagada: en `pago_pendiente`
 * se contrata de inmediato y en `activa` desde `periodoFin`, con un 409 antes que dice desde qué día (#65 RF-23).
 *
 * Con una pasarela en dólares elegida (Lemon Squeezy, RF-44 · respuesta P2) los datos de facturación exigidos son los
 * internacionales: país, nombre legal, dirección y correo.
 *
 * El proveedor es el del plan (`app.cobro.proveedorPara`: sin precio, `manual`; con Lemon Squeezy, también sin variante)
 * y la respuesta es lo que da su `iniciar`,
 * sin el id de la suscripción de la pasarela. Si el proveedor elegido (`app.cobro.proveedor`) sabe anular, antes de
 * `iniciar` se anulan con él las suscripciones anteriores que quedarían vivas (#63 RF-21), también cuando el plan va por
 * `manual` (#65 RF-21). Con la cuenta `suspendida (impago)`, la suscripción viva aún no anulada se elige por
 * `suscripcionViva` y `pasarelaDeSuscripcion` (#92 · S1–S2), no por el proveedor del último pago: un pago manual posterior
 * no la suelta; si su pasarela no se conoce o no es la elegida (también con el elegido `manual`), 409 antes de toda
 * llamada y sin efectos (#123). Solo después de que `iniciar` responde se anota el intento
 * (si la pasarela dio su id) y el plan pedido queda como `planProximo` (pasa a `planId` cuando se confirma el pago, en
 * `cobro/aplicar.ts`); con `manual`, además, se avisa a los operadores activos (`operador_pago_manual`): cada pedido
 * avisa, y un correo caído no cambia la respuesta.
 */
import type { Avisos } from "../avisos/avisos";
import { exigirCorreoVerificado } from "../cuentas/verificacion";
import { exigirPerfilCompleto } from "../cuentas/facturacion";
import { enlaceApp } from "../plataforma/acciones";
import { exigirMiembrosParaPlan } from "../plataforma/limites";
import { planPorId } from "../plataforma/planes";
import { canceladaEnPasarela, pasarelaDeSuscripcion, puedeVolverAContratar, suscripcionViva, type Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Org, Plan, Session, Suscripcion } from "../types";
import { HttpError, newId } from "../util/misc";
import { canceladaHasta } from "./cambios";
import { precioConIva } from "./iva";
import { PROVEEDOR_CAIDO } from "./morosidad";
import type { InicioCobro, ProveedorCobro } from "./proveedor";

/** 409 de contratar con la cuenta `suspendida (operador)` (issue #92, literal) */
export const SUSPENDIDA_POR_OPERADOR = "Tu cuenta está suspendida. Escríbenos para reactivarla.";

/** 409 de contratar desde `suspendida (impago)` con una suscripción viva de pasarela desconocida o no elegida (issue #123, literal) */
export const ANTERIOR_EN_REVISION = "Tu suscripción anterior necesita una revisión antes de contratar. Escríbenos para completarla.";

export interface DepsContratar {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa" | "fijarPlanProximo" | "anotarIntento" | "marcarAnulado">;
  avisos: Pick<Avisos, "emitir">;
  proveedorPara: (plan: Plan) => ProveedorCobro;
  /** El proveedor de cobro elegido (`app.cobro.proveedor`): con él se anulan las suscripciones anteriores (#65 RF-21) */
  proveedorElegido: ProveedorCobro;
}

/** El rol de quien llama ya lo comprobó el motor (`requireRole(s, "admin")`) */
export async function contratar(deps: DepsContratar, s: Session, input: { planId?: unknown }): Promise<InicioCobro> {
  exigirCorreoVerificado(s);
  const orgId = s.org.id;
  const sus = await deps.suscripciones.deEmpresa(orgId);
  const planId = typeof input?.planId === "string" ? input.planId : "";
  const plan = planId ? await planPorId(deps.store, planId) : undefined;
  // un plan oculto solo se puede pedir si ya es el de la cuenta (respuesta RF-20 · P3)
  if (!plan || (!plan.visible && plan.id !== sus.planId)) throw new HttpError(400, "El plan no existe");
  // con una pasarela en dólares elegida (Lemon Squeezy), el perfil internacional (RF-44 · respuesta P2)
  await exigirPerfilCompleto(deps.store, orgId, { internacional: deps.proveedorElegido.moneda === "USD" });
  // la suspensión del operador manda: sin anular, sin `iniciar`, sin intento, sin plan próximo y sin aviso (#92 · S3)
  if (sus.estado === "suspendida" && sus.suspendidaPor === "operador") throw new HttpError(409, SUSPENDIDA_POR_OPERADOR);
  if ((sus.estado === "activa" || sus.estado === "pago_pendiente") && !puedeVolverAContratar(sus, new Date())) {
    // la pasarela canceló la pagada de una cuenta `activa`: se espera hasta `periodoFin` para no cobrar dos veces (#65 RF-23)
    if (sus.estado === "activa" && canceladaEnPasarela(sus)) throw new HttpError(409, canceladaHasta(sus.periodoFin));
    throw new HttpError(409, "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.");
  }
  await exigirMiembrosParaPlan(deps.store, orgId, plan);

  const org = await deps.store.collection<Org>("orgs").get(orgId);
  if (!org) throw new HttpError(404, "La organización no existe");
  const proveedor = deps.proveedorPara(plan);
  // se anula con la pasarela elegida, aunque el plan vaya por `manual`: su enlace sin pagar no queda vivo (#65 RF-21)
  const elegido = deps.proveedorElegido;
  // desde impago, la viva se anula solo con su pasarela: si no se sabe cuál es o no es la elegida, nada se toca (#123)
  const viva = vivaPorAnular(sus);
  if (viva && viva.pasarela !== elegido.id) throw new HttpError(409, ANTERIOR_EN_REVISION);
  const anular = elegido.anular?.bind(elegido);
  if (anular) await anularAnteriores(deps, sus, elegido.id, anular, viva?.id);
  const inicio = await proveedor.iniciar(org, plan);
  if (inicio.tipo === "redirigir" && inicio.idExterno) {
    // el monto del intento es el total con IVA, el mismo que el adaptador pidió a la pasarela (RF-57); una pasarela en
    // dólares no recibe monto (cobra su variante) y el intento anota el precio en dólares del plan (RF-44)
    const monto = proveedor.moneda === "USD" ? (plan.precioUsd ?? "") : precioConIva(plan.precioMensual).precioTotal;
    await deps.suscripciones.anotarIntento(orgId, { suscripcionExterna: inicio.idExterno, planId: plan.id, monto, proveedor: proveedor.id, creado: new Date().toISOString() });
  }
  await deps.suscripciones.fijarPlanProximo(orgId, plan.id);
  if (proveedor.id === "manual") {
    try {
      // período propio de cada pedido: dos pedidos avisan dos veces
      await deps.avisos.emitir("operador_pago_manual", { orgId, periodo: newId("ped_"), empresa: org.name, plan: plan.nombre, enlace: enlaceApp("/plataforma") });
    } catch (e) {
      console.error(`[capabase] no se pudo avisar a los operadores el pedido de plan de ${orgId}: ${(e as Error)?.message ?? e}`);
    }
  }
  // el id de la suscripción de la pasarela no sale en la respuesta
  return inicio.tipo === "redirigir" ? { tipo: "redirigir", url: inicio.url } : inicio;
}

/**
 * Con la cuenta `suspendida (impago)` (respuesta RF-21 · P1 de #63), la suscripción que quedaría cobrando: viva (#92 · S1,
 * no informada cancelada por la pasarela) y sin un intento de su pasarela que ya la anuló (#123 · S3); con su pasarela
 * (#92 · S2, `undefined` si no se conoce). Fuera de ese estado, o sin ella, `undefined`.
 */
function vivaPorAnular(sus: Suscripcion): { id: string; pasarela: string | undefined } | undefined {
  const id = sus.suscripcionExterna;
  if (sus.estado !== "suspendida" || sus.suspendidaPor !== "impago" || !id || !suscripcionViva(sus)) return undefined;
  const pasarela = pasarelaDeSuscripcion(sus);
  const yaAnulada = (sus.intentos ?? []).some((i) => i.proveedor === pasarela && i.suscripcionExterna === id && i.anulado);
  return yaAnulada ? undefined : { id, pasarela };
}

/**
 * Anula en la pasarela elegida, antes de crear otra suscripción con cualquier plan (#63 RF-21 · respuesta RF-21 · P1 ·
 * #65 RF-21): la suscripción viva de `vivaPorAnular` (su pasarela ya es esta: `contratar` lo comprobó) y cada intento sin
 * pagar de este proveedor (sin `anulado` ni `pagado`, y que no es la suscripción guardada). Cada anulación queda marcada
 * al cumplirse; si una falla, 502 de proveedor caído y no se crea la nueva.
 */
async function anularAnteriores(deps: DepsContratar, sus: Suscripcion, proveedorId: string, anular: (suscripcionExterna: string) => Promise<void>, viva: string | undefined): Promise<void> {
  const intentos = sus.intentos ?? [];
  const pendientes: string[] = viva ? [viva] : [];
  const pagada = sus.suscripcionExterna;
  for (const i of intentos) {
    if (i.proveedor === proveedorId && !i.anulado && !i.pagado && i.suscripcionExterna !== pagada) pendientes.push(i.suscripcionExterna);
  }
  for (const id of pendientes) {
    try {
      await anular(id);
    } catch (e) {
      console.error(`[capabase] ${proveedorId} no pudo anular una suscripción anterior de ${sus.orgId}: ${(e as Error)?.message ?? e}`);
      throw new HttpError(502, PROVEEDOR_CAIDO);
    }
    await deps.suscripciones.marcarAnulado(sus.orgId, proveedorId, id);
  }
}
