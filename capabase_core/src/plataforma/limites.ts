/**
 * Límites del plan (Spec RF-12 · RN-07). Cada empresa puede crear hasta `trabajosMes` trabajos en el mes calendario de
 * America/Santiago y tener hasta `miembros` personas, contando las invitaciones pendientes. Los números salen del plan de
 * su suscripción (`plataforma/suscripciones.ts`), leído del catálogo `planes`: el código no fija ningún límite. Por sobre
 * el límite, crear o invitar responde 402 con su código y su mensaje, y no escribe nada.
 *
 * - Operaciones del mes (RF-56) = registros de `jobs` de la empresa con `createdAt` en el mes en curso de Santiago, más
 *   las marcas de `operaciones_borradas` de ese mes: borrar un trabajo ya procesado (con `startedAt`) deja una marca con
 *   solo su id, la empresa y su `createdAt`, así no devuelve el cupo; borrar uno nunca procesado no deja marca y lo
 *   libera. Los cotejos viven dentro del trabajo y no suman. La baja de la empresa borra sus marcas.
 * - Los textos nombran la unidad del pack (`pack.branding.jobNoun.plural`, «trabajos» si el pack no la trae).
 * - Miembros = personas de la empresa + invitaciones pendientes (no aceptadas, no anuladas, no vencidas; las de
 *   `auth/tokens.ts`). Lo de otra empresa no cuenta (RN-01).
 * - Sin candado entre contar y escribir: dos creaciones simultáneas con un cupo libre pueden pasar las dos (aceptado).
 */
import { listTokens } from "../auth/tokens";
import type { Store } from "../store/store";
import type { Job, Pack, Plan, User } from "../types";
import { santiagoMonth } from "../util/chile";
import { HttpError } from "../util/misc";
import { planPorId } from "./planes";
import type { Suscripciones } from "./suscripciones";

export interface DepsLimites {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa">;
  /** La unidad del cupo en plural (`unidadCupo(pack)`); sin ella, «trabajos» */
  unidad?: string;
}

/** La marca de una operación procesada que se borró (RF-56): sin nombre, archivos ni datos de personas */
export interface OperacionBorrada {
  id: string;
  orgId: string;
  createdAt: string;
}

/** La unidad del cupo en plural, la del pack («operaciones» en el jurídico); «trabajos» si el pack no la trae */
export function unidadCupo(pack: Pick<Pack, "branding"> | undefined): string {
  return pack?.branding?.jobNoun?.plural?.trim() || "trabajos";
}

const marcas = (store: Store, orgId: string) => store.paraEmpresa(orgId).collection<OperacionBorrada>("operaciones_borradas");

/**
 * Al borrar un trabajo (`DELETE jobs/:id`): si ya se procesó (`startedAt`), deja su marca para que siga contando en el
 * mes en que se creó; si no, nada (el cupo se libera)
 */
export async function marcarSiProcesada(store: Store, job: Pick<Job, "id" | "orgId" | "createdAt" | "startedAt">): Promise<void> {
  if (!job.startedAt) return;
  const col = marcas(store, job.orgId);
  if (await col.get(job.id)) return;
  await col.insert({ id: job.id, orgId: job.orgId, createdAt: job.createdAt });
}

/** La baja de la empresa (`DELETE org`) borra sus marcas */
export async function borrarMarcasDe(store: Store, orgId: string): Promise<void> {
  const col = marcas(store, orgId);
  for (const m of await col.find()) await col.remove(m.id);
}

/** Operaciones de la empresa en el mes calendario de Santiago en curso: trabajos vivos más marcas de procesados borrados */
export async function trabajosDelMes(store: Store, orgId: string, ahora: Date = new Date()): Promise<number> {
  const mes = santiagoMonth(ahora);
  const jobs = await store.paraEmpresa(orgId).collection<Job>("jobs").find();
  const borradas = await marcas(store, orgId).find();
  return jobs.filter((j) => santiagoMonth(j.createdAt) === mes).length + borradas.filter((m) => santiagoMonth(m.createdAt) === mes).length;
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

/** 402 `limite_trabajos` si la empresa ya llegó a `trabajosMes` operaciones este mes */
export async function exigirCupoTrabajos(deps: DepsLimites, orgId: string): Promise<void> {
  const limites = await limitesDe(deps, orgId);
  if (!limites) return;
  const n = limites.trabajosMes;
  if ((await trabajosDelMes(deps.store, orgId)) >= n) {
    const unidad = deps.unidad || "trabajos";
    throw new HttpError(402, `Llegaste al límite de ${n} ${unidad} de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.`, "limite_trabajos");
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
