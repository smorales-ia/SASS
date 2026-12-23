import * as Sentry from "@sentry/nextjs";
import { origenSentry, rutaComoPatron } from "@capabase/core";

/**
 * Aviso de un error de pantalla desde el navegador (RF-48): lo usa `app/global-error.tsx`. Apagado sin DSN público o
 * fuera de producción; nunca lanza. Solo la etiqueta fija y la ruta como patrón: el filtro de `Sentry.init`
 * (`instrumentation-client.ts`) quita el mensaje del error antes de salir.
 */
export function reportarErrorPantalla(error: unknown, pathname: string): void {
  try {
    if (!origenSentry(process.env.NEXT_PUBLIC_SENTRY_DSN) || process.env.NODE_ENV !== "production") return;
    Sentry.captureException(error, { tags: { origen: "pantalla", ruta: rutaComoPatron(pathname) } });
  } catch {
    // un aviso que falla no cambia lo que ve la persona
  }
}
