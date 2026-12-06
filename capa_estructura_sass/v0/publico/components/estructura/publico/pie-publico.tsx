import Link from "next/link";

export interface PiePublicoProps {
  productName: string;
  hrefTerminos: string;
  hrefPrivacidad: string;
}

const claseEnlace =
  "rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function PiePublico({ productName, hrefTerminos, hrefPrivacidad }: PiePublicoProps) {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-muted-foreground">{productName}</p>
        <nav aria-label="Información legal">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <Link href={hrefTerminos} className={claseEnlace}>
                Términos de servicio
              </Link>
            </li>
            <li>
              <Link href={hrefPrivacidad} className={claseEnlace}>
                Política de privacidad
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
