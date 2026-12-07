import { notFound } from "next/navigation";

/** Valores que el nicho pasa a las pantallas de `/acceso/*` (verificar, olvide, restablecer, invitacion). */
export interface AccesoProps {
  /** Inicio del nicho. */
  hrefInicio: string;
  /** Segmentos de la ruta bajo `/acceso`. */
  params?: Promise<{ ruta?: string[] }>;
}

/** Punto de montaje de `/acceso/*`. Responde 404 hasta que se construyan sus pantallas (RF-36). */
export default function Acceso(_props: AccesoProps): never {
  notFound();
}
