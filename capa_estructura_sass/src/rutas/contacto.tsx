import { PaginaContactoConectada } from "../publico/contacto-conectada";

export interface ContactoProps {
  /** Rutas de los términos y de la privacidad del nicho (RF-55); con las dos, el pie las enlaza */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

/** Punto de montaje de `/contacto` (RF-35, RF-54): la página pública de contacto. */
export default function Contacto({ hrefTerminos, hrefPrivacidad }: ContactoProps = {}) {
  return <PaginaContactoConectada hrefTerminos={hrefTerminos} hrefPrivacidad={hrefPrivacidad} />;
}
