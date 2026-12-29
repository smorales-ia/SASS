"use client";

/**
 * Contenedor de `/configuracion/privacidad` (RF-38): dibuja el contenido de privacidad que pasa el nicho y, a quien
 * no es administrador, el aviso de solo administrador. Mientras se lee la sesión (o si no se pudo) no hay aviso: el
 * permiso lo decide el núcleo. Debajo del contenido del nicho, solo al administrador que no es una sesión de soporte,
 * «Tus datos» (#90): descargar todos los datos y dar de baja la cuenta, también con la cuenta suspendida (RF-13).
 */
import type * as React from "react";
import { api } from "@capabase/core/client";

import { useCarga } from "../../comun/estados-lista";
import { SeccionPrivacidad } from "../../componentes/configuracion/seccion-privacidad";
import { SeccionTusDatos } from "../../componentes/configuracion/seccion-tus-datos";

export interface PaginaPrivacidadProps {
  /** Contenido de privacidad propio del nicho. */
  children?: React.ReactNode;
}

export function PaginaPrivacidad({ children }: PaginaPrivacidadProps) {
  const { estado } = useCarga(() => api.me());
  const puedeEditar = estado.tipo !== "listo" || estado.datos.user.role === "admin";
  const sesion = estado.tipo === "listo" && estado.datos.user.role === "admin" && !estado.datos.soporte ? estado.datos : null;

  async function darDeBaja(confirmacion: string) {
    await api.deleteOrg(confirmacion);
    // el núcleo ya borró la cookie: una carga completa de la portada, sin el estado de la sesión borrada
    globalThis.location.assign("/");
  }

  return (
    <SeccionPrivacidad puedeEditar={puedeEditar}>
      {children}
      {sesion ? <SeccionTusDatos nombreCuenta={sesion.org.name} urlExportar={api.exportOrgUrl()} onDarDeBaja={darDeBaja} /> : null}
    </SeccionPrivacidad>
  );
}
