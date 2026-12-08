import type * as React from "react";

import { cn } from "../lib/utils";

/** Máximo de líneas del panel «Así funciona» (Respuesta RF-36 · P3: hasta 3 textos). */
const MAXIMO_LINEAS = 3;

export function Isotipo({ productName, className }: { productName: string; className?: string }) {
  const inicial = productName.trim().charAt(0).toUpperCase() || "·";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-base font-semibold text-primary-foreground",
        className,
      )}
    >
      {inicial}
    </span>
  );
}

export function Marca({ productName }: { productName: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Isotipo productName={productName} />
      <span className="text-lg font-semibold tracking-tight text-foreground">{productName}</span>
    </span>
  );
}

export interface AccesoMarcoProps {
  productName: string;
  /** Textos del panel «Así funciona»; sin ellos no hay panel y se dibujan como máximo los 3 primeros. */
  lineasAcceso?: string[];
  /** Correo del pie «¿Necesitas ayuda?»; sin él no hay pie. */
  correoSoporte?: string;
  children: React.ReactNode;
}

/** Marco de las pantallas de acceso: marca arriba, tarjeta al centro y, si el nicho los da, panel y pie de ayuda. */
export function AccesoMarco({ productName, lineasAcceso, correoSoporte, children }: AccesoMarcoProps) {
  const lineas = (lineasAcceso ?? []).slice(0, MAXIMO_LINEAS);
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="px-4 py-5 sm:px-8">
        <Marca productName={productName} />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8">
        <div className="flex w-full max-w-5xl items-center justify-center gap-16 xl:gap-24">
          {lineas.length > 0 ? (
            <section
              aria-labelledby="acceso-panel-titulo"
              className="hidden max-w-sm flex-1 flex-col gap-8 border-l-2 border-primary pl-8 lg:flex"
            >
              <h2 id="acceso-panel-titulo" className="text-2xl font-semibold tracking-tight text-balance">
                Así funciona {productName}
              </h2>
              <ul className="flex flex-col gap-5">
                {lineas.map((linea, i) => (
                  <li key={`${i}-${linea}`} className="flex gap-3.5 leading-relaxed text-muted-foreground">
                    <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-[2px] bg-primary" />
                    <span className="text-pretty">{linea}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="w-full max-w-[420px] rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
            {children}
          </div>
        </div>
      </main>

      {correoSoporte ? (
        <footer className="px-4 py-6 text-center text-sm text-muted-foreground sm:px-8">
          ¿Necesitas ayuda?{" "}
          <a
            href={`mailto:${correoSoporte}`}
            className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Escríbenos
          </a>
        </footer>
      ) : null}
    </div>
  );
}
