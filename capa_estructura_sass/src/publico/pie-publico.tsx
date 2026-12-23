import Link from "next/link";

export interface PiePublicoProps {
  productName: string;
  /** Ruta de los términos de servicio del nicho (RF-55); con las dos rutas, el pie las enlaza */
  hrefTerminos?: string;
  /** Ruta de la política de privacidad del nicho (RF-55) */
  hrefPrivacidad?: string;
}

/**
 * Pie de una página pública: el nombre del producto y, si el nicho pasa sus dos rutas, la navegación «Términos y
 * privacidad» con sus dos enlaces (RF-55). Sin ellas, solo el nombre (Respuesta RF-42 · P3).
 */
export function PiePublico({ productName, hrefTerminos, hrefPrivacidad }: PiePublicoProps) {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-muted-foreground">{productName}</p>
        {hrefTerminos && hrefPrivacidad ? (
          <nav aria-label="Términos y privacidad" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              href={hrefTerminos}
              className="rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Términos de servicio
            </Link>
            <Link
              href={hrefPrivacidad}
              className="rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Política de privacidad
            </Link>
          </nav>
        ) : null}
      </div>
    </footer>
  );
}
