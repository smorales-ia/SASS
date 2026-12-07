"use client";

/**
 * Contenedor de `/configuracion/privacidad` (RF-38): dibuja el contenido de privacidad que pasa el nicho y, a quien
 * no es administrador, el aviso de solo administrador. Mientras se lee la sesión (o si no se pudo) no hay aviso: el
 * permiso lo decide el núcleo.
 */
import type * as React from "react";
import { api } from "@capabase/core/client";

import { useCarga } from "../../comun/estados-lista";
import { SeccionPrivacidad } from "../../componentes/configuracion/seccion-privacidad";

export interface PaginaPrivacidadProps {
  /** Contenido de privacidad propio del nicho. */
  children?: React.ReactNode;
}

export function PaginaPrivacidad({ children }: PaginaPrivacidadProps) {
  const { estado } = useCarga(() => api.me());
  const puedeEditar = estado.tipo !== "listo" || estado.datos.user.role === "admin";
  return <SeccionPrivacidad puedeEditar={puedeEditar}>{children}</SeccionPrivacidad>;
}
