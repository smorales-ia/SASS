import { notFound } from "next/navigation";

/** Valores que el nicho pasa a la consola del operador. */
export interface PlataformaProps {
  /** Inicio del nicho: a donde vuelve la persona tras dar soporte. */
  hrefInicio: string;
  /** Segmentos de la ruta bajo `/plataforma` (vacío en `/plataforma`). */
  params?: Promise<{ ruta?: string[] }>;
}

/** Punto de montaje de `/plataforma/**`. Responde 404 hasta que se construya la consola (RF-41). */
export default function Plataforma(_props: PlataformaProps): never {
  notFound();
}
