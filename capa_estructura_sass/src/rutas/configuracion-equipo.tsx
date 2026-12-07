import { notFound } from "next/navigation";

/** Punto de montaje de `/configuracion/equipo`. Responde 404 hasta que se construya su pantalla (RF-38). */
export default function ConfiguracionEquipo(): never {
  notFound();
}
