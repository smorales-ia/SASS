/**
 * Enlaces de seguimiento de un trabajo (#66 RF-73): un enlace público de solo lectura con la etapa, sus fechas y el
 * próximo paso, para quien no tiene cuenta. La app no lo envía a nadie: la persona lo copia (ADR-010).
 *
 * - Un token son 32 bytes aleatorios en base64url (43 caracteres), como los de `auth/tokens.ts`. Solo se guarda su
 *   SHA-256 en hexadecimal: el token en claro sale únicamente en la respuesta de crear, y no se vuelve a mostrar.
 * - Vence a los 90 días de creado; se puede anular. Vencido, anulado, inexistente o de un trabajo que ya no existe:
 *   410 con un solo mensaje (no se revela si un token existió).
 * - La vista pública lleva solo lo de `TrackingView`: empresa, código del trabajo, etapa, próximo paso, inicio, la
 *   fecha en que entró a cada etapa y el vencimiento del enlace.
 *
 * Es el único módulo que escribe `enlaces_seguimiento` (por empresa, solo por `paraEmpresa`); la búsqueda por hash sin
 * empresa, para la vista pública, vive en `datos/enlaces-seguimiento.ts`.
 */
import { randomBytes } from "node:crypto";
import type { Collection, Store } from "../store/store";
import type { Job, StageDef, TrackingLink, TrackingView } from "../types";
import { enlacePorHash } from "../datos/enlaces-seguimiento";
import { currentStage } from "../engine/stages";
import { HttpError, jobCode, newId, sha256 } from "../util/misc";

/** Un registro de `enlaces_seguimiento`. Fechas ISO 8601 en UTC */
export interface RegistroEnlace {
  id: string;
  orgId: string;
  jobId: string;
  /** SHA-256 hexadecimal del token; el token en claro no se guarda */
  hash: string;
  creado: string;
  vence: string;
  /** Id de la persona que lo creó */
  creadoPor: string;
  anulado?: boolean;
  anuladoEn?: string;
  /** Id de la persona que lo anuló */
  anuladoPor?: string;
}

const COLECCION = "enlaces_seguimiento";
/** Vigencia de un enlace desde que se crea */
export const DIAS_ENLACE = 90;
const VIGENCIA_MS = DIAS_ENLACE * 86_400_000;

/** El 410 de la vista pública (Respuesta RF-73 · P1) */
export const ENLACE_SEGUIMIENTO_VENCIDO = "Este enlace de seguimiento venció o fue anulado. Pide uno nuevo a quien te lo envió.";
/** El 404 de anular un enlace que no está vigente en ese trabajo */
export const ENLACE_NO_EXISTE = "El enlace no existe";

/** Las acciones que deja en la historia del trabajo */
export const ACCION_ENLACE_CREADO = "enlace de seguimiento creado";
export const ACCION_ENLACE_ANULADO = "enlace de seguimiento anulado";

const vigente = (r: RegistroEnlace, ahora: number) => !r.anulado && Date.parse(r.vence) > ahora;

const publico = (r: RegistroEnlace): TrackingLink => ({ id: r.id, creado: r.creado, vence: r.vence });

export class EnlacesSeguimiento {
  constructor(private readonly store: Store) {}

  private col(orgId: string): Collection<RegistroEnlace> {
    return this.store.paraEmpresa(orgId).collection<RegistroEnlace>(COLECCION);
  }

  /** Crea un enlace del trabajo; devuelve lo público y el token en claro, que no queda guardado */
  async crear(orgId: string, jobId: string, creadoPor: string): Promise<{ enlace: TrackingLink; token: string }> {
    const ahora = Date.now();
    const token = randomBytes(32).toString("base64url");
    const registro: RegistroEnlace = {
      id: newId("enl_"),
      orgId,
      jobId,
      hash: sha256(token),
      creado: new Date(ahora).toISOString(),
      vence: new Date(ahora + VIGENCIA_MS).toISOString(),
      creadoPor,
    };
    await this.col(orgId).insert(registro);
    return { enlace: publico(registro), token };
  }

  /** Los enlaces vigentes del trabajo, del más nuevo al más antiguo, sin token ni hash */
  async vigentes(orgId: string, jobId: string): Promise<TrackingLink[]> {
    const ahora = Date.now();
    const lista = await this.col(orgId).find({ jobId }, (r) => vigente(r, ahora));
    return lista.sort((a, b) => b.creado.localeCompare(a.creado) || b.id.localeCompare(a.id)).map(publico);
  }

  /**
   * Anula un enlace vigente del trabajo. Uno de otro trabajo, de otra empresa, ya anulado, vencido o inexistente: 404
   * sin escribir. La comprobación y la marca van dentro del mismo `update`
   */
  async anular(orgId: string, jobId: string, enlaceId: string, anuladoPor: string): Promise<void> {
    const c = this.col(orgId);
    const ahora = Date.now();
    const r = await c.get(enlaceId);
    if (!r || r.jobId !== jobId || !vigente(r, ahora)) throw new HttpError(404, ENLACE_NO_EXISTE);
    await c.update(enlaceId, (x) => {
      if (x.jobId !== jobId || !vigente(x, ahora)) throw new HttpError(404, ENLACE_NO_EXISTE);
      x.anulado = true;
      x.anuladoEn = new Date(ahora).toISOString();
      x.anuladoPor = anuladoPor;
    });
  }

  /** Borra los enlaces de un trabajo (al borrar el trabajo) */
  async borrarDeTrabajo(orgId: string, jobId: string): Promise<void> {
    const c = this.col(orgId);
    for (const r of await c.find({ jobId })) await c.remove(r.id);
  }

  /** Borra los enlaces de la empresa (baja de la empresa) */
  async borrarDeEmpresa(orgId: string): Promise<void> {
    const c = this.col(orgId);
    for (const r of await c.find()) await c.remove(r.id);
  }

  /** El enlace vigente de un token; si no lo hay, el 410. Solo lee */
  async buscarVigente(token: unknown): Promise<RegistroEnlace> {
    const r = typeof token === "string" && token ? await enlacePorHash(this.store, sha256(token)) : undefined;
    if (!r || !vigente(r, Date.now())) throw enlaceSeguimientoVencido();
    return r;
  }
}

/** El 410 de un enlace que ya no sirve */
export function enlaceSeguimientoVencido(): HttpError {
  return new HttpError(410, ENLACE_SEGUIMIENTO_VENCIDO);
}

/**
 * La vista pública de un enlace: solo la empresa, el código del trabajo, la etapa (la guardada o la calculada), el
 * próximo paso, la creación del trabajo, la historia de etapas y el vencimiento. Sin etapas en el pack, `etapa` y
 * `proximoPaso` son `null` y `etapas` vacía
 */
export function vistaSeguimiento(enlace: Pick<RegistroEnlace, "vence">, job: Job, empresa: string, stages: StageDef[]): TrackingView {
  const etiqueta = (id: string) => stages.find((st) => st.id === id)?.label ?? id;
  const actual = currentStage(job, stages);
  const def = actual ? stages.find((st) => st.id === actual) : undefined;
  const siguiente = def?.next ? stages.find((st) => st.id === def.next) : undefined;
  return {
    empresa,
    operacion: jobCode(job.id),
    etapa: actual ? etiqueta(actual) : null,
    proximoPaso: siguiente ? siguiente.label : null,
    inicio: job.createdAt,
    etapas: stages.length ? (job.stageHistory ?? []).map((h) => ({ etapa: etiqueta(h.stage), desde: h.at })) : [],
    vence: enlace.vence,
  };
}
