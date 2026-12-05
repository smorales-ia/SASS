"use client";

import * as React from "react";
import { toast } from "sonner";

import { PaginaPrecios } from "@/components/estructura/publico/pagina-precios";
import type { Plan } from "@/lib/tipos-estructura";
import { diasPruebaDemo, esperar, hrefsPublicosDemo, planesConPrecio, productNameDemo } from "@/lib/mock";

export default function DemoPreciosError() {
  const [intentos, setIntentos] = React.useState(0);
  const [planes, setPlanes] = React.useState<Plan[]>([]);
  const [error, setError] = React.useState<string | undefined>(
    "No pudimos conectarnos con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.",
  );

  async function reintentar() {
    await esperar();
    const intento = intentos + 1;
    setIntentos(intento);
    if (intento === 1) {
      throw new Error("El servidor tardó demasiado en responder. Espera unos segundos y vuelve a intentarlo.");
    }
    setPlanes(planesConPrecio);
    setError(undefined);
    toast.success("Planes cargados.");
  }

  return (
    <PaginaPrecios
      productName={productNameDemo}
      diasPrueba={diasPruebaDemo}
      planes={planes}
      error={error}
      onReintentar={reintentar}
      hrefInicio="/demo"
      hrefEntrar={hrefsPublicosDemo.entrar}
      hrefCrearCuenta={hrefsPublicosDemo.crearCuenta}
      hrefContacto={hrefsPublicosDemo.contacto}
      hrefTerminos={hrefsPublicosDemo.terminos}
      hrefPrivacidad={hrefsPublicosDemo.privacidad}
    />
  );
}
