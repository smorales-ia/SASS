import type { CobroHistorial, EstadoCuenta } from "@capabase/core/client";

export const etiquetaEstadoCuenta: Record<EstadoCuenta, string> = {
  prueba: "Prueba",
  activa: "Activo",
  pago_pendiente: "Pago pendiente",
  suspendida: "Suspendido",
};

/** Colores de la insignia de estado: solo variables presentes en los dos nichos; texto sobre `--destructive` con `text-background`. */
export const claseEstadoCuenta: Record<EstadoCuenta, string> = {
  prueba: "bg-primary/10 text-primary",
  activa: "bg-success/10 text-success",
  pago_pendiente: "bg-warning/10 text-warning",
  suspendida: "bg-destructive text-background",
};

export const etiquetaEstadoCobro: Record<CobroHistorial["estado"], string> = {
  pendiente: "Pendiente",
  pagado: "Pagado",
  rechazado: "Rechazado",
  anulado: "Anulado",
  devuelto: "Devuelto",
};

export const claseEstadoCobro: Record<CobroHistorial["estado"], string> = {
  pendiente: "bg-warning/10 text-warning",
  pagado: "bg-success/10 text-success",
  rechazado: "bg-destructive/10 text-destructive",
  anulado: "bg-muted text-muted-foreground",
  // el mismo tono que «Rechazado» (#91 · S8)
  devuelto: "bg-destructive/10 text-destructive",
};

/** Un plan tiene precio publicado si su monto trae cifras; sin precio se lee «A convenir» (RN-07). */
export function tienePrecio(precioMensual: string): boolean {
  return precioMensual.replace(/\D/g, "") !== "";
}
