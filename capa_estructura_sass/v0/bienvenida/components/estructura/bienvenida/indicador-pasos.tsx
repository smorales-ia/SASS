import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

export function IndicadorPasos({ etiquetas, actual }: { etiquetas: string[]; actual: number }) {
  return (
    <nav aria-label="Pasos de la configuración">
      <ol className="flex items-center gap-2">
        {etiquetas.map((etiqueta, i) => {
          const completado = i < actual
          const esActual = i === actual
          return (
            <li key={etiqueta} className="flex min-w-0 items-center gap-2" aria-current={esActual ? "step" : undefined}>
              <span
                aria-hidden="true"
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
                  esActual ? "font-medium text-foreground" : "sr-only text-muted-foreground md:not-sr-only",
                )}
              >
                <span className="sr-only">
                  {`Paso ${i + 1} de ${etiquetas.length}: `}
                </span>
                {etiqueta}
                <span className="sr-only">{completado ? " (completado)" : esActual ? " (actual)" : ""}</span>
              </span>
              {i < etiquetas.length - 1 && <span aria-hidden="true" className="h-px w-4 shrink-0 bg-border sm:w-6" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
