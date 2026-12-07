import { notFound } from "next/navigation";

/** Punto de montaje de `/avisos`. Responde 404 hasta que se construya su pantalla (RF-40). */
export default function Avisos(): never {
  notFound();
}
