import { notFound } from "next/navigation";

/** Punto de montaje de `/configuracion/avisos`. Responde 404 hasta que se construya su pantalla (RF-38). */
export default function ConfiguracionAvisos(): never {
  notFound();
}
