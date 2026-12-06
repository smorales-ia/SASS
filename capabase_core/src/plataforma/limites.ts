/**
 * Límites del plan (Spec RF-12 · RN-07). Cada empresa puede crear hasta `trabajosMes` trabajos en el mes calendario de
 * America/Santiago y tener hasta `miembros` personas, contando las invitaciones pendientes. Los números salen del plan de
 * su suscripción (`plataforma/suscripciones.ts`), leído del catálogo `planes`: el código no fija ningún límite. Por sobre
 * el límite, crear o invitar responde 402 con su código y su mensaje, y no escribe nada.
 *
 * - Trabajos del mes = registros de `jobs` de la empresa con `createdAt` en el mes en curso de Santiago: un trabajo
 *   borrado deja de contar.
 * - Miembros = personas de la empresa + invitaciones pendientes (no aceptadas, no anuladas, no vencidas; las de
 *   `auth/tokens.ts`). Lo de otra empresa no cuenta (RN-01).
 * - Sin candado entre contar y escribir: dos creaciones simultáneas con un cupo libre pueden pasar las dos (aceptado).
 */
import { listTokens } from "../auth/tokens";
import type { Store } from "../store/store";
import type { Job, Plan, User } from "../types";
import { santiagoMonth } from "../util/chile";
import { HttpError } from "../util/misc";
import { planPorId } from "./planes";
import type { Suscripciones } from "./suscripciones";

export interface DepsLimites {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa">;
}

/** Trabajos creados por la empresa en el mes calendario de Santiago en curso */
export async function trabajosDelMes(store: Store, orgId: string, ahora: Date = new Date()): Promise<number> {
  const mes = santiagoMonth(ahora);
  const jobs = await store.paraEmpresa(orgId).collection<Job>("jobs").find();
  return jobs.filter((j) => santiagoMonth(j.createdAt) === mes).length;
}

/** Personas de la empresa más sus invitaciones pendientes */
export async function miembrosDe(store: Store, orgId: string): Promise<number> {
  const personas = await store.collection<User>("users").find({ orgId });
  const pendientes = await listTokens(store, { tipo: "invitacion", oid: orgId });
  return personas.length + pendientes.length;
}

/** Los límites del plan de la empresa; `null` si su plan ya no está en el catálogo */
export async function limitesDe(deps: DepsLimites, orgId: string): Promise<Plan["limites"] | null> {
  const sus = await deps.suscripciones.deEmpresa(orgId);
  return (await planPorId(deps.store, sus.planId))?.limites ?? null;
}

/** 402 `limite_trabajos` si la empresa ya creó `trabajosMes` trabajos este mes */
export async function exigirCupoTrabajos(deps: DepsLimites, orgId: string): Promise<void> {
  const limites = await limitesDe(deps, orgId);
  if (!limites) return;
  const n = limites.trabajosMes;
  if ((await trabajosDelMes(deps.store, orgId)) >= n) {
    throw new HttpError(402, `Llegaste al límite de ${n} trabajos de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.`, "limite_trabajos");
  }
}

/**
 * Regla de miembros para pasar a un plan (contratar, RF-20; cambiar de plan, RF-24): 409 si el plan admite menos
 * personas que las que la empresa tiene hoy, contando las invitaciones pendientes (respuesta RF-20 · P1)
 */
export async function exigirMiembrosParaPlan(store: Store, orgId: string, plan: Pick<Plan, "limites">): Promise<void> {
  if (plan.limites.miembros < (await miembrosDe(store, orgId))) throw new HttpError(409, "Quita personas antes de cambiar a este plan");
}

/** 402 `limite_miembros` si personas + invitaciones pendientes ya suman `miembros` */
export async function exigirCupoMiembros(deps: DepsLimites, orgId: string): Promise<void> {
  const limites = await limitesDe(deps, orgId);
  if (!limites) return;
  const n = limites.miembros;
  if ((await miembrosDe(deps.store, orgId)) >= n) {
    throw new HttpError(402, `Tu plan permite ${n} personas. Cambia de plan o quita a alguien para invitar.`, "limite_miembros");
  }
}
