import * as Sentry from "@sentry/nextjs";
import { opcionesSentry } from "@capabase/core";

/**
 * Registro de errores del navegador (RF-48): con `NEXT_PUBLIC_SENTRY_DSN` (copiada de `SENTRY_DSN` al construir, en
 * `next.config.ts`) y en producción. El ambiente y la versión también se fijan al construir. Cada evento sale por el
 * filtro de lista blanca con la ruta actual como patrón; sin DSN no se inicia nada.
 */
const opciones = opcionesSentry({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  nodeEnv: process.env.NODE_ENV,
  ambiente: process.env.NEXT_PUBLIC_SENTRY_AMBIENTE,
  version: process.env.NEXT_PUBLIC_SENTRY_VERSION,
  origen: "pantalla",
  rutaActual: () => globalThis.location?.pathname ?? "/",
});
if (opciones) Sentry.init(opciones);
