import { notFound } from "next/navigation";

/** Punto de montaje de `/precios`. Responde 404 hasta que se construya su pantalla (RF-42). */
export default function Precios(): never {
  notFound();
}
