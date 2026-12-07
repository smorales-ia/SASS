import { notFound } from "next/navigation";

/** Valores que el nicho pasa al asistente de bienvenida. */
export interface BienvenidaProps {
  /** Inicio del nicho. */
  hrefInicio: string;
  /** Pantalla del nicho para empezar un trabajo nuevo. */
  hrefNuevoTrabajo: string;
}

/** Punto de montaje de `/bienvenida`. Responde 404 hasta que se construya su pantalla (RF-37). */
export default function Bienvenida(_props: BienvenidaProps): never {
  notFound();
}
