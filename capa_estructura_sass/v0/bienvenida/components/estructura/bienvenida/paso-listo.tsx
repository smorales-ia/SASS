import Link from "next/link"
import { ArrowRight, CheckCircle2, Circle } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { PasoBienvenida } from "@/lib/tipos-estructura"
import { cn } from "@/lib/utils"
import { MarcoPaso } from "./marco-paso"

export interface ItemResumen {
  id: string
  hecho: boolean
  texto: string
  detalle?: string
}

interface PasoListoProps {
  paso: PasoBienvenida
  resumen: ItemResumen[]
  hrefInicio: string
  onAtras: () => void
}

export function PasoListo({ paso, resumen, hrefInicio, onAtras }: PasoListoProps) {
  return (
    <MarcoPaso
      titulo={paso.titulo}
      descripcion={paso.descripcion}
      onAtras={onAtras}
      accionPrincipal={
        <Button asChild>
          <Link href={hrefInicio}>
            Ir al inicio
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
        {resumen.map((item) => (
          <li key={item.id} className="flex items-start gap-3 p-4 sm:p-5">
            {item.hecho ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            <div className="flex min-w-0 flex-col gap-1">
              <p className={cn("leading-relaxed", item.hecho ? "text-foreground" : "text-muted-foreground")}>
                <span className="sr-only">{item.hecho ? "Hecho: " : "Pendiente: "}</span>
                {item.texto}
              </p>
              {item.detalle && <p className="text-sm break-words text-muted-foreground">{item.detalle}</p>}
            </div>
          </li>
        ))}
      </ul>
    </MarcoPaso>
  )
}
