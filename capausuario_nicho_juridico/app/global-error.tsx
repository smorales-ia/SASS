"use client";

import "./globals.css";
import ErrorGlobal from "@capabase/estructura/rutas/error-global";
import { reportarErrorPantalla } from "@/lib/errores-cliente";

/**
 * Límite de error de toda la app (RF-48): reemplaza el layout raíz, por eso trae `<html>`, `<body>` y los estilos del
 * tema. Muestra la pantalla común con el mensaje canónico y avisa el error con la ruta como patrón.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Algo no salió bien</title>
      </head>
      <body className="min-h-svh antialiased">
        <ErrorGlobal error={error} reset={reset} avisar={(e) => reportarErrorPantalla(e, window.location.pathname)} />
      </body>
    </html>
  );
}
