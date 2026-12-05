import type { Cobro, EstadoCuenta } from "@/lib/tipos-estructura"

export const etiquetaEstadoCuenta: Record<EstadoCuenta, string> = {
  prueba: "Prueba",
  activa: "Activo",
  pago_pendiente: "Pago pendiente",
  suspendida: "Suspendido",
}

export const claseEstadoCuenta: Record<EstadoCuenta, string> = {
  prueba: "bg-primary/10 text-primary",
  activa: "bg-success text-success-foreground",
  pago_pendiente: "bg-warning text-warning-foreground",
  suspendida: "bg-destructive text-destructive-foreground",
}

export const etiquetaEstadoCobro: Record<Cobro["estado"], string> = {
  pendiente: "Pendiente",
  pagado: "Pagado",
  rechazado: "Rechazado",
  anulado: "Anulado",
}

export const claseEstadoCobro: Record<Cobro["estado"], string> = {
  pendiente: "bg-warning/10 text-warning",
  pagado: "bg-success/10 text-success",
  rechazado: "bg-destructive/10 text-destructive",
  anulado: "bg-muted text-muted-foreground",
}
