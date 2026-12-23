import Venta from "@capabase/estructura/rutas/venta";
import { pack } from "@/lib/pack";

/**
 * Portada pública `/` (RF-53): la página de venta común con los textos del pack. Quien ya tiene sesión sigue yendo a
 * `/inicio`; el pie enlaza los términos y la privacidad (RF-55).
 */
export default function PortadaPage() {
  const { productName, tagline, venta } = pack.branding;
  return (
    <Venta
      productName={productName}
      tagline={tagline}
      venta={venta}
      hrefConSesion="/inicio"
      jobNounPlural={pack.branding.jobNoun.plural}
      hrefTerminos="/terminos"
      hrefPrivacidad="/privacidad"
    />
  );
}
