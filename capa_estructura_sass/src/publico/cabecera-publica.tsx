import Link from "next/link";

import { Button } from "../ui/button";

export interface CabeceraPublicaProps {
  productName: string;
  hrefInicio?: string;
  hrefEntrar: string;
  hrefCrearCuenta: string;
}

/**
 * Cabecera de una página pública: la marca del producto (enlace a la portada) y los botones «Entrar» y «Crear cuenta».
 * Sin nombre todavía (mientras se lee el pack), la marca queda vacía y sin enlace, para no dejar un enlace sin texto.
 */
export function CabeceraPublica({ productName, hrefInicio, hrefEntrar, hrefCrearCuenta }: CabeceraPublicaProps) {
  const marca = <span className="truncate text-lg font-semibold tracking-tight">{productName}</span>;

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {hrefInicio && productName ? (
          <Link href={hrefInicio} className="min-w-0 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            {marca}
          </Link>
        ) : (
          <div className="min-w-0">{marca}</div>
        )}
        <nav aria-label="Cuenta" className="flex shrink-0 items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href={hrefEntrar}>Entrar</Link>
          </Button>
          <Button asChild size="sm">
            <Link href={hrefCrearCuenta}>Crear cuenta</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
