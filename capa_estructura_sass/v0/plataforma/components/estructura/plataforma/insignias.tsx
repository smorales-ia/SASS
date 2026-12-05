import type { Cobro, EnvioAviso, EstadoCuenta } from "@/lib/tipos-estructura"
import { cn } from "@/lib/utils"

type Tono = "neutro" | "exito" | "aviso" | "peligro" | "primario"

const tonos: Record<Tono, string> = {
  neutro: "border-border bg-muted text-muted-foreground",
  exito: "border-success/25 bg-success/10 text-success",
  aviso: "border-warning/25 bg-warning/10 text-warning",
  peligro: "border-destructive/25 bg-destructive/10 text-destructive",
  primario: "border-primary/25 bg-primary/10 text-primary",
}

export function Insignia({ tono = "neutro", children, className }: { tono?: Tono; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        tonos[tono],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  )
}

export const etiquetaEstadoCuenta: Record<EstadoCuenta, string> = {
  activa: "Activa",
  prueba: "En prueba",
  pago_pendiente: "Pago pendiente",
  suspendida: "Suspendida",
}

const tonoEstadoCuenta: Record<EstadoCuenta, Tono> = {
  activa: "exito",
  prueba: "primario",
  pago_pendiente: "aviso",
  suspendida: "peligro",
}

export function InsigniaEstadoCuenta({ estado }: { estado: EstadoCuenta }) {
  return <Insignia tono={tonoEstadoCuenta[estado]}>{etiquetaEstadoCuenta[estado]}</Insignia>
}

export const etiquetaEstadoCobro: Record<Cobro["estado"], string> = {
  pendiente: "Pendiente",
  pagado: "Pagado",
  rechazado: "Rechazado",
  anulado: "Anulado",
}

const tonoEstadoCobro: Record<Cobro["estado"], Tono> = {
  pendiente: "aviso",
  pagado: "exito",
  rechazado: "peligro",
  anulado: "neutro",
}

export function InsigniaEstadoCobro({ estado }: { estado: Cobro["estado"] }) {
  return <Insignia tono={tonoEstadoCobro[estado]}>{etiquetaEstadoCobro[estado]}</Insignia>
}

export const etiquetaEstadoEnvio: Record<EnvioAviso["estado"], string> = {
  pendiente: "Pendiente",
  enviado: "Enviado",
  fallido: "Fallido",
  leido: "Leído",
}

const tonoEstadoEnvio: Record<EnvioAviso["estado"], Tono> = {
  pendiente: "aviso",
  enviado: "primario",
  fallido: "peligro",
  leido: "exito",
}

export function InsigniaEstadoEnvio({ estado }: { estado: EnvioAviso["estado"] }) {
  return <Insignia tono={tonoEstadoEnvio[estado]}>{etiquetaEstadoEnvio[estado]}</Insignia>
}
