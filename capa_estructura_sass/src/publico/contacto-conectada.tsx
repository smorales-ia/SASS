"use client";

/**
 * Contenedor de `/contacto` (RF-54): lee el nombre del producto del pack y envía el mensaje con el SDK. El formulario
 * se ve desde el inicio; si el pack no se puede leer, la cabecera queda sin nombre y el formulario sigue disponible.
 */
import { api, type EntradaContacto } from "@capabase/core/client";

import { useCarga } from "../comun/estados-lista";
import { PaginaContacto } from "./pagina-contacto";

const leerPack = () => api.pack();
const enviar = async (datos: EntradaContacto) => (await api.contact(datos)).mensaje;

export interface PaginaContactoConectadaProps {
  /** Rutas de los términos y de la privacidad del nicho (RF-55) */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

export function PaginaContactoConectada({ hrefTerminos, hrefPrivacidad }: PaginaContactoConectadaProps = {}) {
  const { estado } = useCarga(leerPack);
  const productName = estado.tipo === "listo" ? estado.datos.branding.productName : "";

  return <PaginaContacto productName={productName} onEnviar={enviar} hrefTerminos={hrefTerminos} hrefPrivacidad={hrefPrivacidad} />;
}
