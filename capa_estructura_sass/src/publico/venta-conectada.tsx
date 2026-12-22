"use client";

/**
 * Contenedor de la portada de venta (RF-53): lee los planes con el SDK y dibuja la página; «Reintentar» los vuelve a
 * pedir sin pasar por «cargando». Quien ya tiene sesión sigue yendo a `hrefConSesion`, como antes (Respuesta RF-53 · P1).
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { api, type PackVenta } from "@capabase/core/client";

import { useCarga } from "../comun/estados-lista";
import { PaginaVenta } from "./pagina-venta";

const leer = () => api.plans();

export interface PaginaVentaConectadaProps {
  productName: string;
  tagline?: string;
  venta?: PackVenta;
  /** Adónde va quien ya tiene sesión */
  hrefConSesion: string;
  /** La unidad del cupo en plural, la del pack (RF-56) */
  jobNounPlural?: string;
  /** Rutas de los términos y de la privacidad del nicho (RF-55) */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

export function PaginaVentaConectada({ hrefConSesion, ...props }: PaginaVentaConectadaProps) {
  const router = useRouter();
  const routerRef = React.useRef(router);
  routerRef.current = router;
  const { estado, recargar } = useCarga(leer);

  // con sesión, a `hrefConSesion`; sin ella (401) o sin red, la portada se queda. Al desmontar, la respuesta ya no navega
  React.useEffect(() => {
    let vigente = true;
    api
      .me()
      .then(() => {
        if (vigente) routerRef.current.replace(hrefConSesion);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [hrefConSesion]);

  return (
    <PaginaVenta
      {...props}
      planes={estado.tipo === "listo" ? estado.datos : []}
      cargando={estado.tipo === "cargando"}
      error={estado.tipo === "error" ? estado.mensaje : undefined}
      onReintentar={recargar}
    />
  );
}
