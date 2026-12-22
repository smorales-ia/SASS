import { PaginaPreciosConectada } from "../publico/precios-conectada";

export interface PreciosProps {
  /** Rutas de los términos y de la privacidad del nicho (RF-55); con las dos, el pie las enlaza */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

/** Punto de montaje de `/precios` (RF-35): la página pública de planes (RF-42). */
export default function Precios({ hrefTerminos, hrefPrivacidad }: PreciosProps = {}) {
  return <PaginaPreciosConectada hrefTerminos={hrefTerminos} hrefPrivacidad={hrefPrivacidad} />;
}
