"use client";

/**
 * Contenedor de `/configuracion/seguridad` (RF-38): sesiones abiertas de la persona con el SDK del núcleo (RF-04), el
 * cierre por inactividad de la empresa (RF-52), que solo un administrador cambia, y el segundo factor (RF-51).
 */
import * as React from "react";
import { api, plazoInactividad } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { mensajeDeError } from "../../comun/use-accion";
import { SeccionSegundoFactor } from "../../componentes/configuracion/seccion-segundo-factor";
import { SeccionSeguridad } from "../../componentes/configuracion/seccion-seguridad";

async function cargar() {
  const [pack, sesiones, sesion] = await Promise.all([api.pack(), api.sessions(), api.me()]);
  return {
    productName: pack.branding.productName,
    sesiones,
    esAdmin: sesion.user.role === "admin",
    inactividadMinutos: plazoInactividad(sesion.org.settings),
    segundoFactor: Boolean(sesion.user.segundoFactor),
    exigirSegundoFactor: Boolean(sesion.org.settings?.exigirSegundoFactor),
  };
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
    <div className="flex flex-col gap-6">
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
        inactividad={{
          minutos: estado.datos.inactividadMinutos,
          puedeEditar: estado.datos.esAdmin,
          onGuardar: async (minutos) => {
            await api.updateSettings({ inactividadMinutos: minutos });
            actualizar((d) => ({ ...d, inactividadMinutos: minutos }));
          },
        }}
      />
      <SeccionSegundoFactor
        activo={estado.datos.segundoFactor}
        exigido={estado.datos.exigirSegundoFactor}
        esAdmin={estado.datos.esAdmin}
        onPreparar={() => api.totpSetup()}
        onConfirmar={async (codigo) => {
          const { backupCodes } = await api.totpEnable(codigo);
          actualizar((d) => ({ ...d, segundoFactor: true }));
          return backupCodes;
        }}
        onDesactivar={async (codigo) => {
          await api.totpDisable(codigo);
          actualizar((d) => ({ ...d, segundoFactor: false }));
        }}
        onGenerarCodigos={async (codigo) => (await api.totpBackupCodes(codigo)).backupCodes}
        onExigir={async (valor) => {
          await api.updateSettings({ exigirSegundoFactor: valor });
          actualizar((d) => ({ ...d, exigirSegundoFactor: valor }));
        }}
      />
    </div>
  );
}
