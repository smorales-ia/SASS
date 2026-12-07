"use client";

/** Contenedor de `/configuracion/seguridad` (RF-38): sesiones abiertas de la persona con el SDK del núcleo (RF-04). */
import * as React from "react";
import { api } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { mensajeDeError } from "../../comun/use-accion";
import { SeccionSeguridad } from "../../componentes/configuracion/seccion-seguridad";

async function cargar() {
  const [pack, sesiones] = await Promise.all([api.pack(), api.sessions()]);
  return { productName: pack.branding.productName, sesiones };
}

export function PaginaSeguridad() {
  const { estado, recargar, actualizar } = useCarga(cargar);
  const [errorRecarga, setErrorRecarga] = React.useState<string | null>(null);

  /** Tras cerrar sesiones se vuelve a pedir la lista; si falla, se muestra el error con «Reintentar». */
  const recargarSesiones = React.useCallback(async () => {
    try {
      const sesiones = await api.sessions();
      setErrorRecarga(null);
      actualizar((d) => ({ ...d, sesiones }));
    } catch (e) {
      setErrorRecarga(mensajeDeError(e));
    }
  }, [actualizar]);

  if (estado.tipo !== "listo" || errorRecarga) {
    return (
      <TarjetaSeccion titulo="Sesiones activas">
        {estado.tipo === "cargando" ? (
          <ListaCargando etiqueta="Cargando sesiones" />
        ) : estado.tipo === "error" ? (
          <ListaError mensaje={estado.mensaje} onReintentar={recargar} />
        ) : (
          <ListaError mensaje={errorRecarga ?? ""} onReintentar={recargarSesiones} />
        )}
      </TarjetaSeccion>
    );
  }

  return (
    <SeccionSeguridad
      productName={estado.datos.productName}
      sesiones={estado.datos.sesiones}
      onCerrarSesion={async (id) => {
        await api.closeSession(id);
        void recargarSesiones();
      }}
      onCerrarDemas={async () => {
        await api.closeOtherSessions();
        void recargarSesiones();
      }}
    />
  );
}
