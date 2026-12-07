import { Suspense } from "react";
import { notFound } from "next/navigation";

import { ContenedorPlataforma } from "../plataforma/contenedor";
import { resolverPantalla } from "../plataforma/secciones";

/** Valores que el nicho pasa a la consola del operador. */
export interface PlataformaProps {
  /** Inicio del nicho: a donde vuelve la persona tras dar soporte. */
  hrefInicio: string;
  /** Segmentos de la ruta bajo `/plataforma` (vacío en `/plataforma`). */
  params?: Promise<{ ruta?: string[] }>;
}

/**
 * Punto de montaje de `/plataforma/**` (RF-35 · RF-41): resuelve la pantalla de la consola del operador y la monta con
 * el inicio del nicho; una ruta que no existe responde no encontrado. El token del alta se lee en el navegador
 * (`useSearchParams`), por eso el contenedor va dentro de `Suspense`.
 */
export default async function Plataforma({ hrefInicio, params }: PlataformaProps) {
  const { ruta } = (await params) ?? {};
  const pantalla = resolverPantalla(ruta);
  if (!pantalla) notFound();
  return (
    <Suspense fallback={null}>
      <ContenedorPlataforma pantalla={pantalla} hrefInicio={hrefInicio} />
    </Suspense>
  );
}
