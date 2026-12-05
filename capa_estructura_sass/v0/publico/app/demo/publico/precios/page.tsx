import { PaginaPrecios } from "@/components/estructura/publico/pagina-precios";
import { diasPruebaDemo, hrefsPublicosDemo, planesConPrecio, productNameDemo } from "@/lib/mock";

export default function DemoPreciosTresPlanes() {
  return (
    <PaginaPrecios
      productName={productNameDemo}
      diasPrueba={diasPruebaDemo}
      planes={planesConPrecio}
      hrefInicio="/demo"
      hrefEntrar={hrefsPublicosDemo.entrar}
      hrefCrearCuenta={hrefsPublicosDemo.crearCuenta}
      hrefContacto={hrefsPublicosDemo.contacto}
      hrefTerminos={hrefsPublicosDemo.terminos}
      hrefPrivacidad={hrefsPublicosDemo.privacidad}
    />
  );
}
