import { notFound } from "next/navigation";

import { PaginaInvitacion, PaginaOlvide, PaginaRestablecer, PaginaVerificar, type ValoresAcceso } from "../acceso/paginas";

/** Valores que el nicho pasa a las pantallas de `/acceso/*` (verificar, olvide, restablecer, invitacion). */
export interface AccesoProps extends ValoresAcceso {
  /** Segmentos de la ruta bajo `/acceso`. */
  params?: Promise<{ ruta?: string[] }>;
  /** Consulta de la página; trae `t`, el token del enlace del correo. */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Punto de montaje de `/acceso/*` (RF-36): elige la pantalla por el tramo; uno desconocido responde 404. */
export default async function Acceso({ params, searchParams, ...valores }: AccesoProps) {
  const ruta = (await params)?.ruta ?? [];
  const { t } = (await searchParams) ?? {};
  const token = typeof t === "string" ? t : "";
  if (ruta.length === 1) {
    switch (ruta[0]) {
      case "verificar":
        return <PaginaVerificar {...valores} token={token} />;
      case "olvide":
        return <PaginaOlvide {...valores} />;
      case "restablecer":
        return <PaginaRestablecer {...valores} token={token} />;
      case "invitacion":
        return <PaginaInvitacion {...valores} token={token} />;
    }
  }
  notFound();
}
