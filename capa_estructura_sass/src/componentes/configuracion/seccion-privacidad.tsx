import type * as React from "react";

import { AvisoSoloAdmin } from "./configuracion-marco";

export interface SeccionPrivacidadProps {
  /** false muestra el aviso de solo administrador sobre el contenido. */
  puedeEditar: boolean;
  /** La privacidad propia del nicho (su texto y su retención de documentos). */
  children?: React.ReactNode;
}

/** Espacio de la sección Privacidad: recibe el contenido de cada nicho. */
export function SeccionPrivacidad({ puedeEditar, children }: SeccionPrivacidadProps) {
  return (
    <div className="flex flex-col gap-6">
      {!puedeEditar ? <AvisoSoloAdmin /> : null}
      {children}
    </div>
  );
}
