import { notFound } from "next/navigation";

/** Valores que el nicho pasa a la pantalla Entrar. */
export interface EntrarProps {
  /** Inicio del nicho: destino tras entrar cuando `volver` falta o no sirve. */
  hrefInicio: string;
  /** Consulta de la página; trae `volver`, la ruta a la que se vuelve tras entrar. */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Punto de montaje de `/entrar`. Responde 404 hasta que se construya su pantalla (RF-36). */
export default function Entrar(_props: EntrarProps): never {
  notFound();
}
