import { Check } from "lucide-react";

import { cn } from "../lib/utils";

/**
 * Indicador de pasos del asistente. La fila de círculos es visual; los lectores de pantalla oyen
 * «Paso n de m: etiqueta» cada vez que cambia el paso.
 */
export function IndicadorPasos({ etiquetas, actual }: { etiquetas: string[]; actual: number }) {
  return (
    <nav aria-label="Pasos de la configuración">
      <p className="sr-only" aria-live="polite">
        {`Paso ${actual + 1} de ${etiquetas.length}: ${etiquetas[actual] ?? ""}`}
      </p>
      <ol aria-hidden="true" className="flex items-center gap-2">
        {etiquetas.map((etiqueta, i) => {
          const completado = i < actual;
          const esActual = i === actual;
          return (
            <li key={etiqueta} className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                  completado && "border-primary bg-primary text-primary-foreground",
                  esActual && "border-primary bg-card text-primary",
                  !completado && !esActual && "border-border bg-card text-muted-foreground",
                )}
              >
                {completado ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "truncate text-sm",
                  esActual ? "font-medium text-foreground" : "hidden text-muted-foreground md:inline",
                )}
              >
                {etiqueta}
              </span>
              {i < etiquetas.length - 1 && <span className="h-px w-4 shrink-0 bg-border sm:w-6" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
