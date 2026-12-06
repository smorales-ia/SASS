/**
 * Contratar un plan: `POST account/subscribe { planId }` (Spec RF-20 · RF-19 · RF-06 · RF-13 · respuestas RF-19 · P5,
 * RF-20 · P1–P3, RF-21 · P4). Las comprobaciones van en un orden fijo y ninguna deja efectos si falla: rol admin (el motor,
 * antes de llamar aquí) → correo confirmado → plan → datos de facturación → plan ya contratado → miembros → proveedor y
 * aviso. Con la cuenta en prueba o suspendida se contrata (sin la regla de solo lectura).
 *
 * El proveedor es el del plan (`app.cobro.proveedorPara`: sin precio, `manual`) y la respuesta es lo que da su `iniciar`.
 * Solo después de que `iniciar` responde, el plan pedido queda como `planProximo` (pasa a `planId` cuando se confirma el
 * pago, en `cobro/aplicar.ts`); con `manual`, además, se avisa a los operadores activos (`operador_pago_manual`): cada
 * pedido avisa, y un correo caído no cambia la respuesta.
 */
import type { Avisos } from "../avisos/avisos";
import { exigirCorreoVerificado } from "../cuentas/verificacion";
import { exigirPerfilCompleto } from "../cuentas/facturacion";
import { enlaceApp } from "../plataforma/acciones";
import { exigirMiembrosParaPlan } from "../plataforma/limites";
import { planPorId } from "../plataforma/planes";
import type { Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Org, Plan, Session } from "../types";
import { HttpError, newId } from "../util/misc";
import type { InicioCobro, ProveedorCobro } from "./proveedor";

export interface DepsContratar {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa" | "fijarPlanProximo">;
  avisos: Pick<Avisos, "emitir">;
  proveedorPara: (plan: Plan) => ProveedorCobro;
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
  await exigirPerfilCompleto(deps.store, orgId);
  if (sus.estado === "activa" || sus.estado === "pago_pendiente") throw new HttpError(409, "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.");
  await exigirMiembrosParaPlan(deps.store, orgId, plan);

  const org = await deps.store.collection<Org>("orgs").get(orgId);
  if (!org) throw new HttpError(404, "La organización no existe");
  const proveedor = deps.proveedorPara(plan);
  const inicio = await proveedor.iniciar(org, plan);
  await deps.suscripciones.fijarPlanProximo(orgId, plan.id);
  if (proveedor.id === "manual") {
    try {
      // período propio de cada pedido: dos pedidos avisan dos veces
      await deps.avisos.emitir("operador_pago_manual", { orgId, periodo: newId("ped_"), empresa: org.name, plan: plan.nombre, enlace: enlaceApp("/plataforma") });
    } catch (e) {
      console.error(`[capabase] no se pudo avisar a los operadores el pedido de plan de ${orgId}: ${(e as Error)?.message ?? e}`);
    }
  }
  return inicio;
}
