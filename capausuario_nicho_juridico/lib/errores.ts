import * as Sentry from "@sentry/nextjs";
import { type ContextoError, opcionesSentry } from "@capabase/core";

/**
 * Aviso de errores del servidor (RF-48): el que el motor recibe en `defineCapabase` (500 de la API y tareas en
 * `error`) y el de `onRequestError`. Apagado sin `SENTRY_DSN` o fuera de producción; nunca lanza. El evento sale por el
 * filtro de lista blanca de `Sentry.init` (`instrumentation.ts`): solo el tipo del error, la pila y estas etiquetas.
 */
export function reportarError(error: unknown, contexto: ContextoError): void {
  try {
    if (!opcionesSentry({ dsn: process.env.SENTRY_DSN, nodeEnv: process.env.NODE_ENV, origen: contexto.origen })) return;
    Sentry.captureException(error, { tags: { ...contexto } });
  } catch {
    // un aviso que falla no cambia lo que recibe el usuario
  }
}
