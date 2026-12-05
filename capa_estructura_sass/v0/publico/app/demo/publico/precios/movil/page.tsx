import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Precios en móvil",
};

const MARCOS = [
  { src: "/demo/publico/precios", titulo: "Tres planes con precio" },
  { src: "/demo/publico/precios/a-convenir", titulo: "Con un plan a convenir" },
];

export default function DemoPreciosMovil() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/demo"
          className="self-start rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Volver al índice
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Precios en móvil</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Cada marco tiene 375 px de ancho, el tamaño de referencia para teléfonos.
        </p>
      </div>
      <div className="flex flex-wrap gap-8">
        {MARCOS.map((marco) => (
          <figure key={marco.src} className="flex flex-col gap-3">
            <figcaption className="text-sm font-medium">{marco.titulo}</figcaption>
            <iframe
              src={marco.src}
              title={`Vista móvil: ${marco.titulo}`}
              width={375}
              height={760}
              className="max-w-full rounded-xl border bg-card"
            />
          </figure>
        ))}
      </div>
    </main>
  );
}
