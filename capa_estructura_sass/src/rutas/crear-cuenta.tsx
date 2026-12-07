import { notFound } from "next/navigation";

/** Valores que el nicho pasa a la pantalla Crear cuenta. */
export interface CrearCuentaProps {
  /** Inicio del nicho. */
  hrefInicio: string;
}

/** Punto de montaje de `/crear-cuenta`. Responde 404 hasta que se construya su pantalla (RF-36). */
export default function CrearCuenta(_props: CrearCuentaProps): never {
  notFound();
}
