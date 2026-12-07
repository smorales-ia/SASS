import type * as React from "react";
import { notFound } from "next/navigation";

/** Valores que el nicho pasa a la pantalla de privacidad. */
export interface ConfiguracionPrivacidadProps {
  /** Contenido de privacidad propio del nicho (lo pasa el nicho desde RF-38). */
  children?: React.ReactNode;
}

/** Punto de montaje de `/configuracion/privacidad`. Responde 404 hasta que se construya su pantalla (RF-38). */
export default function ConfiguracionPrivacidad(_props: ConfiguracionPrivacidadProps): never {
  notFound();
}
