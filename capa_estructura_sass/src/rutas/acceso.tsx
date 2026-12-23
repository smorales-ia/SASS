import { notFound } from "next/navigation";

import { hrefInicioGoogle } from "../acceso/boton-google";
import { PaginaGoogle, PaginaInvitacion, PaginaOlvide, PaginaRestablecer, PaginaVerificar, type ValoresAcceso } from "../acceso/paginas";

/** Valores que el nicho pasa a las pantallas de `/acceso/*` (verificar, olvide, restablecer, invitacion, google). */
export interface AccesoProps extends ValoresAcceso {
  /** Segmentos de la ruta bajo `/acceso`. */
  params?: Promise<{ ruta?: string[] }>;
  /**
   * Consulta de la página; trae `t`, el token del enlace del correo, y, desde la vuelta de Google (RF-50), `volver` y
   * `error`.
   */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Punto de montaje de `/acceso/*` (RF-36): elige la pantalla por el tramo; uno desconocido responde 404. */
export default async function Acceso({ params, searchParams, ...valores }: AccesoProps) {
  const ruta = (await params)?.ruta ?? [];
  const { t, volver, error } = (await searchParams) ?? {};
  const token = typeof t === "string" ? t : "";
  const texto = (v: unknown) => (typeof v === "string" ? v : undefined);
  if (ruta.length === 1) {
    switch (ruta[0]) {
      case "verificar":
        return <PaginaVerificar {...valores} token={token} />;
      case "olvide":
        return <PaginaOlvide {...valores} />;
      case "restablecer":
        return <PaginaRestablecer {...valores} token={token} />;
      case "invitacion":
        return (
          <PaginaInvitacion
            {...valores}
            token={token}
            error={texto(error)}
            hrefGoogle={token ? hrefInicioGoogle(process.env, { invitacion: token, volver: valores.hrefInicio }) : undefined}
          />
        );
      // alta con Google (RF-50): el nombre de la empresa tras la vuelta de un correo sin cuenta
      case "google":
        return <PaginaGoogle {...valores} volver={texto(volver)} />;
    }
  }
  notFound();
}
