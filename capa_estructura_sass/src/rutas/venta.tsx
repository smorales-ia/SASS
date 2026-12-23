import type { PackVenta } from "@capabase/core/client";

import { PaginaVentaConectada } from "../publico/venta-conectada";

export interface VentaProps {
  productName: string;
  tagline?: string;
  /** Textos de venta del pack (`pack.branding.venta`, RF-53) */
  venta?: PackVenta;
  /** Adónde va quien ya tiene sesión (p. ej. `/inicio`) */
  hrefConSesion: string;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`, RF-56) */
  jobNounPlural?: string;
  /** Rutas de los términos y de la privacidad del nicho (RF-55); con las dos, el pie las enlaza */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

/** Punto de montaje de la portada pública de venta `/` (RF-35, RF-53): el nicho pasa los textos de su pack. */
export default function Venta(props: VentaProps) {
  return <PaginaVentaConectada {...props} />;
}
