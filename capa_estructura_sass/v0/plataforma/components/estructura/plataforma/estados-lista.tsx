"use client"

import * as React from "react"
import { CloudOff, Inbox, RotateCw } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { BotonAccion, useAccion } from "./accion"

export function EstadoVacio({
  titulo,
  texto,
  icono: Icono = Inbox,
  accion,
}: {
  titulo: string
  texto?: string
  icono?: React.ComponentType<{ className?: string }>
  accion?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-12 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icono className="size-5" aria-hidden="true" />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="font-medium text-balance">{titulo}</p>
        {texto ? <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{texto}</p> : null}
      </div>
      {accion}
    </div>
  )
}

export function EstadoError({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => Promise<void> }) {
  const { ejecutar, pendiente } = useAccion(onReintentar)
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-card px-6 py-12 text-center"
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <CloudOff className="size-5" aria-hidden="true" />
      </div>
      <div className="flex max-w-md flex-col gap-1">
        <p className="font-medium">No pudimos cargar esta lista</p>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{mensaje}</p>
      </div>
      {onReintentar ? (
        <BotonAccion variant="outline" size="sm" pendiente={pendiente} textoPendiente="Reintentando…" onClick={() => ejecutar()}>
          <RotateCw aria-hidden="true" />
          Reintentar
        </BotonAccion>
      ) : null}
    </div>
  )
}

export function EsqueletoLista({ filas = 5, columnas = 5 }: { filas?: number; columnas?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-card" aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      <div className="hidden gap-4 border-b bg-muted/50 px-4 py-3 lg:flex">
        {Array.from({ length: columnas }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1 bg-border" />
        ))}
      </div>
      <ul className="divide-y">
        {Array.from({ length: filas }).map((_, i) => (
          <li key={i} className="flex flex-col gap-2 px-4 py-4 lg:flex-row lg:items-center lg:gap-4">
            {Array.from({ length: columnas }).map((_, j) => (
              <Skeleton
                key={j}
                className={j === 0 ? "h-4 w-2/3 bg-muted lg:w-auto lg:flex-1" : "h-3 w-1/3 bg-muted lg:w-auto lg:flex-1"}
              />
            ))}
          </li>
        ))}
      </ul>
    </div>
  )
}
