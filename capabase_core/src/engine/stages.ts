/**
 * Etapas de un trabajo (#66 RF-67): funciones puras, sin términos de ningún rubro. Las etapas, sus nombres y sus
 * disparadores los declara el pack (`Pack.stages`); aquí vive solo la regla.
 *
 * Un hecho es un nombre «<clase>:<argumento>». Los detectados al escribir un trabajo son `status:<estado>`,
 * `field:<clave>` (el valor cambió a uno no vacío) y `closing:<estado>`; el resto los pasa explícitos quien los registra.
 */
import type { Job, StageDef } from "../types";

/** Etiqueta de quien firma un cambio de etapa por un hecho */
export const STAGE_BY_SYSTEM = "sistema";

const filled = (v: unknown) => v !== null && v !== undefined && v !== "";

/**
 * Hechos que deja un cambio guardado del trabajo, comparando antes y después: primero `status`, luego los campos (en el orden
 * de las claves de `after.fields`) y al final `closing`
 */
export function jobStageFacts(before: Job, after: Job): string[] {
  const facts: string[] = [];
  if (after.status !== before.status) facts.push(`status:${after.status}`);
  const prev = before.fields ?? {};
  for (const [key, st] of Object.entries(after.fields ?? {})) {
    if (filled(st?.value) && st.value !== prev[key]?.value) facts.push(`field:${key}`);
  }
  const closing = after.closing?.status;
  if (closing && closing !== before.closing?.status) facts.push(`closing:${closing}`);
  return facts;
}

/**
 * La etapa del trabajo: la guardada o, si no hay (trabajos creados antes de las etapas), la calculada al leer: la última
 * cuyo disparador `status:` calza con su estado y su plantilla, o la primera. `undefined` sin etapas. No escribe nada
 */
export function currentStage(job: Job, stages: StageDef[]): string | undefined {
  if (!stages.length) return undefined;
  if (job.stage) return job.stage;
  let found = stages[0].id;
  for (const st of stages) {
    if ((st.enters ?? []).some((t) => t.on === `status:${job.status}` && (!t.templates || t.templates.includes(job.templateId)))) found = st.id;
  }
  return found;
}

/**
 * Aplica los hechos en orden: la etapa pasa a la que declara el hecho si está más adelante que la actual o si la actual
 * está en el `from` del disparador (lo único que permite volver atrás por un hecho). Cada cambio queda en la historia de
 * etapas y en la del trabajo. Muta `job`; devuelve `true` si la etapa cambió
 */
export function applyStageFacts(job: Job, stages: StageDef[], facts: string[], by: string, at: string): boolean {
  if (!stages.length || !facts.length) return false;
  const index = (id: string | undefined) => stages.findIndex((s) => s.id === id);
  const label = (id: string | undefined) => stages.find((s) => s.id === id)?.label ?? id ?? "";
  let current = currentStage(job, stages);
  let changed = false;
  for (const fact of facts) {
    const target = stages.find(
      (st) =>
        st.id !== current &&
        (st.enters ?? []).some(
          (t) => t.on === fact && (!t.templates || t.templates.includes(job.templateId)) && (index(st.id) > index(current) || (!!current && !!t.from?.includes(current))),
        ),
    );
    if (!target) continue;
    job.stageHistory = [...(job.stageHistory ?? []), { stage: target.id, at, by }];
    job.audit.push({ at, by, action: "etapa", detail: `${label(current)} → ${target.label}` });
    job.stage = target.id;
    current = target.id;
    changed = true;
  }
  return changed;
}

/** Responsable de un trabajo para avisarle: el asignado o, si no hay, quien lo creó */
export function responsibleUserId(job: Job): string {
  return job.assignee ?? job.createdBy;
}
