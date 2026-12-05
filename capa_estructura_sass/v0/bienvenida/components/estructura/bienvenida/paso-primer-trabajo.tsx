"use client"

import Link from "next/link"
import { ArrowRight, FileText, FolderUp, Loader2, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { MensajeError } from "@/components/estructura/comun/mensaje-error"
import { useAccion } from "@/components/estructura/comun/use-accion"
import type { PasoBienvenida } from "@/lib/tipos-estructura"
import { cn } from "@/lib/utils"
import { MarcoPaso } from "./marco-paso"

const claseTarjeta =
  "group flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-6 text-left text-card-foreground transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-70"

interface PasoPrimerTrabajoProps {
  paso: PasoBienvenida
  tieneMuestras: boolean
  jobNoun: string
  hrefCrearTrabajo: string
  onProbarMuestra: () => Promise<void>
  onMuestraLista: () => void
  onAtras: () => void
  onContinuar: () => void
}

export function PasoPrimerTrabajo({
  paso,
  tieneMuestras,
  jobNoun,
  hrefCrearTrabajo,
  onProbarMuestra,
  onMuestraLista,
  onAtras,
  onContinuar,
}: PasoPrimerTrabajoProps) {
  const { ejecutar, pendiente, error } = useAccion(onProbarMuestra)

  async function probar() {
    if (await ejecutar()) onMuestraLista()
  }

  return (
    <MarcoPaso
      titulo={paso.titulo}
      descripcion={paso.descripcion}
      onAtras={onAtras}
      atrasDeshabilitado={pendiente}
      accionPrincipal={
        <Button type="button" onClick={onContinuar} disabled={pendiente}>
          Continuar
          <ArrowRight aria-hidden="true" />
        </Button>
      }
    >
      <div className={cn("grid gap-4", tieneMuestras && "sm:grid-cols-2")}>
        {tieneMuestras && (
          <button type="button" onClick={probar} disabled={pendiente} aria-busy={pendiente || undefined} className={claseTarjeta}>
            <span className="flex size-10 items-center justify-center rounded-md bg-muted text-primary">
              {pendiente ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <FileText className="size-5" aria-hidden="true" />
              )}
            </span>
            <span className="flex flex-col gap-1.5">
              <span className="font-medium text-balance">
                {pendiente ? "Preparando la muestra…" : "Probar con un documento de muestra"}
              </span>
              <span className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Usa un documento de ejemplo para ver el resultado sin subir archivos tuyos.
              </span>
            </span>
          </button>
        )}

        <Link href={hrefCrearTrabajo} className={cn(claseTarjeta, pendiente && "pointer-events-none opacity-70")}>
          <span className="flex size-10 items-center justify-center rounded-md bg-muted text-primary">
            <FolderUp className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col gap-1.5">
            <span className="font-medium text-balance">{`Crear un ${jobNoun} con tus archivos`}</span>
            <span className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Sube los archivos de tu empresa y revisa el resultado antes de usarlo.
            </span>
          </span>
        </Link>
      </div>

      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        Revisas todo antes de usarlo: nada sale sin tu aprobación.
      </p>

      <MensajeError mensaje={error} />
    </MarcoPaso>
  )
}
