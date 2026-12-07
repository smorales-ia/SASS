import { notFound } from "next/navigation";

/** Punto de montaje de `/configuracion/plan`. Responde 404 hasta que se construya su pantalla (RF-39). */
export default function ConfiguracionPlan(): never {
  notFound();
}
