import { PaginaPrecios } from "@/components/estructura/publico/pagina-precios";
import { diasPruebaDemo, hrefsPublicosDemo, planesConConvenir, productNameDemo } from "@/lib/mock";

export default function DemoPreciosAConvenir() {
  return (
    <PaginaPrecios
      productName={productNameDemo}
      diasPrueba={diasPruebaDemo}
      planes={planesConConvenir}
      hrefInicio="/demo"
      hrefEntrar={hrefsPublicosDemo.entrar}
      hrefCrearCuenta={hrefsPublicosDemo.crearCuenta}
      hrefContacto={hrefsPublicosDemo.contacto}
      hrefTerminos={hrefsPublicosDemo.terminos}
      hrefPrivacidad={hrefsPublicosDemo.privacidad}
    />
  );
}
