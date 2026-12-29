import type * as React from "react";
import { ingresoGoogleActivo } from "@capabase/core";

import { Button } from "../ui/button";

/** Ruta del núcleo que inicia el ingreso con Google */
const RUTA_INICIO_GOOGLE = "/api/auth/google";

/**
 * El enlace del botón (lo arma la ruta en el servidor, con sus variables): `undefined` con el ingreso con Google apagado
 * (`ingresoGoogleActivo`). `consulta` lleva `volver` y, en una invitación, `invitacion`.
 */
export function hrefInicioGoogle(env: Record<string, string | undefined>, consulta: Record<string, string>): string | undefined {
  return ingresoGoogleActivo(env) ? `${RUTA_INICIO_GOOGLE}?${new URLSearchParams(consulta)}` : undefined;
}

/**
 * «Continuar con Google» (RF-50): un enlace a la ruta de inicio del núcleo, que lleva a Google. Solo se dibuja si la
 * pantalla recibe `href`, y la recibe solo con el ingreso con Google activo. Usa las primitivas y el tema: sin logo ni
 * colores de Google. `onClick` deja a la pantalla frenar el enlace (p. ej. sin la casilla de los términos, RF-55).
 */
export function BotonGoogle({ href, onClick }: { href: string; onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <div className="mb-6 flex flex-col gap-6">
      <Button asChild variant="outline" className="h-10 w-full">
        <a href={href} onClick={onClick}>
          Continuar con Google
        </a>
      </Button>
      <div className="h-px w-full bg-border" aria-hidden="true" />
    </div>
  );
}
