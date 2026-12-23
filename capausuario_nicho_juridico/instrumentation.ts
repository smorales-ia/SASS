import * as Sentry from "@sentry/nextjs";
import type { Instrumentation } from "next";
import { opcionesSentry } from "@capabase/core";
import { reportarError } from "./lib/errores";

/**
 * Registro de errores del servidor (RF-48). Solo en el runtime de Node y con `SENTRY_DSN` en producción: los dos
 * ambientes de Railway envían y se distinguen por `RAILWAY_ENVIRONMENT_NAME` (respuesta RF-48 · P1); la versión es
 * `RAILWAY_GIT_COMMIT_SHA`. Sin la variable no se inicia nada y queda solo el log.
 */
export function register(): void {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const opciones = opcionesSentry({
    dsn: process.env.SENTRY_DSN,
    nodeEnv: process.env.NODE_ENV,
    ambiente: process.env.RAILWAY_ENVIRONMENT_NAME,
    version: process.env.RAILWAY_GIT_COMMIT_SHA,
    origen: "api",
  });
  if (opciones) Sentry.init(opciones);
}

/** Errores de render de una página en el servidor: la ruta como patrón de Next, sin cabeceras ni cookies */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  reportarError(error, { origen: "pantalla", metodo: request.method, ruta: context.routePath });
};
