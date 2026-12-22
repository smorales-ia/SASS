"use client";

/**
 * Contenedor de `/precios` (RF-42): lee el pack, los planes y los días de prueba con el SDK y dibuja la página.
 * «Reintentar» vuelve a leerlos sin pasar por «cargando»: el aviso queda hasta que llega la respuesta.
 */
import { api } from "@capabase/core/client";

import { useCarga } from "../comun/estados-lista";
import { cargarPrecios, destinoContacto } from "./cargar-precios";
import { PaginaPrecios } from "./pagina-precios";

const leer = () => cargarPrecios(api);

export function PaginaPreciosConectada() {
  const { estado, recargar } = useCarga(leer);
  const datos = estado.tipo === "listo" ? estado.datos : null;

  return (
    <PaginaPrecios
      productName={datos?.productName ?? ""}
      diasPrueba={datos?.diasPrueba ?? 0}
      planes={datos?.planes ?? []}
      jobNounPlural={datos?.jobNounPlural}
      hrefInicio="/"
      hrefEntrar="/entrar"
      hrefCrearCuenta="/crear-cuenta"
      hrefContacto={destinoContacto(datos?.correoSoporte)}
      cargando={estado.tipo === "cargando"}
      error={estado.tipo === "error" ? estado.mensaje : undefined}
      onReintentar={recargar}
    />
  );
}
