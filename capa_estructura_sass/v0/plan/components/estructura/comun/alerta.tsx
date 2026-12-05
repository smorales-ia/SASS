import * as React from "react"
import { AlertCircle, Info, TriangleAlert, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type Tono = "destructive" | "warning" | "info" | "neutral"

const estilos: Record<Tono, { caja: string; icono: string; IconoBase: LucideIcon }> = {
  destructive: { caja: "border-destructive/30 bg-destructive/5", icono: "text-destructive", IconoBase: AlertCircle },
  warning: { caja: "border-warning/30 bg-warning/5", icono: "text-warning", IconoBase: TriangleAlert },
  info: { caja: "border-primary/20 bg-primary/5", icono: "text-primary", IconoBase: Info },
  neutral: { caja: "border-border bg-muted", icono: "text-muted-foreground", IconoBase: Info },
}

interface AlertaProps extends Omit<React.ComponentProps<"div">, "title"> {
  tono: Tono
  titulo?: React.ReactNode
  icono?: LucideIcon
  acciones?: React.ReactNode
}

export function Alerta({ tono, titulo, icono, acciones, className, children, ...props }: AlertaProps) {
  const { caja, icono: claseIcono, IconoBase } = estilos[tono]
  const Icono = icono ?? IconoBase
  return (
    <div className={cn("flex flex-col gap-3 rounded-md border p-4 text-sm", caja, className)} {...props}>
      <div className="flex gap-3">
        <Icono className={cn("mt-0.5 size-4 shrink-0", claseIcono)} aria-hidden="true" />
        <div className="flex min-w-0 flex-col gap-1 leading-relaxed text-pretty">
          {titulo && <p className="font-medium text-foreground">{titulo}</p>}
          {children && <div className="text-foreground">{children}</div>}
        </div>
      </div>
      {acciones && <div className="flex flex-col gap-2 sm:flex-row sm:pl-7">{acciones}</div>}
    </div>
  )
}

export function MensajeError({ mensaje, className }: { mensaje: string | null | undefined; className?: string }) {
  if (!mensaje) return null
  return (
    <p
      role="alert"
      className={cn(
        "flex gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm leading-relaxed text-destructive",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 text-pretty">{mensaje}</span>
    </p>
  )
}
