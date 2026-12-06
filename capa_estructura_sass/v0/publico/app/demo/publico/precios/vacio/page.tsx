import { PaginaPrecios } from "@/components/estructura/publico/pagina-precios";
import { diasPruebaDemo, hrefsPublicosDemo, planInterno, productNameDemo } from "@/lib/mock";

export default function DemoPreciosVacio() {
  return (
    <PaginaPrecios
      productName={productNameDemo}
      diasPrueba={diasPruebaDemo}
      planes={[planInterno]}
      hrefInicio="/demo"
      hrefEntrar={hrefsPublicosDemo.entrar}
      hrefCrearCuenta={hrefsPublicosDemo.crearCuenta}
      hrefContacto={hrefsPublicosDemo.contacto}
      hrefTerminos={hrefsPublicosDemo.terminos}
      hrefPrivacidad={hrefsPublicosDemo.privacidad}
    />
  );
}
