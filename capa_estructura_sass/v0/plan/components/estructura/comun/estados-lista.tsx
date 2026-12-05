"use client"

import * as React from "react"
import { AlertCircle, RotateCcw, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { MensajeError } from "@/components/estructura/comun/alerta"
import { useAccion } from "@/components/estructura/comun/use-accion"

export function EstadoVacio({
  icono: Icono,
  titulo,
  texto,
  className,
}: {
  icono: LucideIcon
  titulo: string
  texto?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-10 text-center",
        className,
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-muted">
        <Icono className="size-5 text-muted-foreground" aria-hidden="true" />
      </span>
      <p className="font-medium text-balance">{titulo}</p>
      {texto && <p className="max-w-sm text-sm leading-relaxed text-pretty text-muted-foreground">{texto}</p>}
    </div>
  )
}

export function EstadoError({
  mensaje,
  onReintentar,
  className,
}: {
  mensaje: string
  onReintentar?: () => Promise<void>
  className?: string
}) {
  const reintentar = useAccion(onReintentar ?? (async () => {}))
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-8 text-center",
        className,
      )}
    >
      <AlertCircle className="size-5 text-destructive" aria-hidden="true" />
      <p className="max-w-md text-sm leading-relaxed text-pretty">{mensaje}</p>
      {onReintentar && (
        <BotonAccion
          variant="outline"
          size="sm"
          pendiente={reintentar.pendiente}
          textoPendiente="Reintentando…"
          onClick={() => reintentar.ejecutar()}
        >
          <RotateCcw aria-hidden="true" />
          Reintentar
        </BotonAccion>
      )}
      <MensajeError mensaje={reintentar.error} className="text-left" />
    </div>
  )
}
