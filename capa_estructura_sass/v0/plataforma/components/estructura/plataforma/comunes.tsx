"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

export function EncabezadoSeccion({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string
  descripcion?: string
  acciones?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-balance">{titulo}</h1>
        {descripcion ? <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{descripcion}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap gap-2">{acciones}</div> : null}
    </header>
  )
}

/** Campo "Motivo" obligatorio. Lo que se escriba queda en la bitácora. */
export function CampoMotivo({
  id,
  valor,
  onCambio,
  disabled,
  ayuda = "Queda registrado en la bitácora de la plataforma y de la empresa.",
}: {
  id: string
  valor: string
  onCambio: (v: string) => void
  disabled?: boolean
  ayuda?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        Motivo <span className="font-normal text-muted-foreground">(obligatorio)</span>
      </Label>
      <Textarea
        id={id}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        required
        aria-required="true"
        aria-describedby={`${id}-ayuda`}
        rows={3}
        maxLength={500}
        disabled={disabled}
        className="bg-card"
      />
      <p id={`${id}-ayuda`} className="text-xs text-muted-foreground">
        {ayuda}
      </p>
    </div>
  )
}

export function Campo({
  id,
  etiqueta,
  ayuda,
  children,
  className,
}: {
  id: string
  etiqueta: string
  ayuda?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      {ayuda ? (
        <p id={`${id}-ayuda`} className="text-xs leading-relaxed text-muted-foreground">
          {ayuda}
        </p>
      ) : null}
    </div>
  )
}

export function Paginacion({
  pagina,
  totalPaginas,
  total,
  porPagina,
  onCambiar,
}: {
  pagina: number
  totalPaginas: number
  total: number
  porPagina: number
  onCambiar: (p: number) => void
}) {
  if (total === 0) return null
  const desde = (pagina - 1) * porPagina + 1
  const hasta = Math.min(pagina * porPagina, total)
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted-foreground" aria-live="polite">
        {desde}–{hasta} de {total}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => onCambiar(pagina - 1)} disabled={pagina <= 1}>
          <ChevronLeft aria-hidden="true" />
          Anterior
        </Button>
        <span className="text-muted-foreground tabular-nums">
          Página {pagina} de {totalPaginas}
        </span>
        <Button variant="outline" size="sm" onClick={() => onCambiar(pagina + 1)} disabled={pagina >= totalPaginas}>
          Siguiente
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}

export function MarcaPlataforma({ productName, className }: { productName: string; className?: string }) {
  return (
    <span className={cn("flex items-baseline gap-2 font-semibold tracking-tight", className)}>
      <span>{productName}</span>
      <span className="rounded-sm border border-current/30 px-1.5 py-px text-[11px] font-medium tracking-wide uppercase opacity-80">
        Plataforma
      </span>
    </span>
  )
}

export async function copiarTexto(texto: string) {
  await navigator.clipboard.writeText(texto)
}
