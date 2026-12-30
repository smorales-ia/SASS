/** Etiquetas y tonos de los estados que muestra la consola del operador (desde `v0/plataforma`). */
import type * as React from "react";
import type { Cobro, EstadoCuenta, MotivoSuspension } from "@capabase/core/client";

import { cn } from "../lib/utils";

type Tono = "neutro" | "exito" | "aviso" | "peligro" | "primario";

const tonos: Record<Tono, string> = {
  neutro: "border-border bg-muted text-muted-foreground",
  exito: "border-success/25 bg-success/10 text-success",
  aviso: "border-warning/25 bg-warning/10 text-warning",
  peligro: "border-destructive/25 bg-destructive/10 text-destructive",
  primario: "border-primary/25 bg-primary/10 text-primary",
};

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
  );
}

export const etiquetaEstadoCuenta: Record<EstadoCuenta, string> = {
  activa: "Activa",
  prueba: "En prueba",
  pago_pendiente: "Pago pendiente",
  suspendida: "Suspendida",
};

const tonoEstadoCuenta: Record<EstadoCuenta, Tono> = {
  activa: "exito",
  prueba: "primario",
  pago_pendiente: "aviso",
  suspendida: "peligro",
};

export function InsigniaEstadoCuenta({ estado }: { estado: EstadoCuenta }) {
  return <Insignia tono={tonoEstadoCuenta[estado] ?? "neutro"}>{etiquetaEstadoCuenta[estado] ?? estado}</Insignia>;
}

export const etiquetaEstadoCobro: Record<Cobro["estado"], string> = {
  pendiente: "Pendiente",
  pagado: "Pagado",
  rechazado: "Rechazado",
  anulado: "Anulado",
  devuelto: "Devuelto",
};

const tonoEstadoCobro: Record<Cobro["estado"], Tono> = {
  pendiente: "aviso",
  pagado: "exito",
  rechazado: "peligro",
  anulado: "neutro",
  // el mismo tono que «Rechazado» (#91 · S8)
  devuelto: "peligro",
};

export function InsigniaEstadoCobro({ estado }: { estado: Cobro["estado"] }) {
  return <Insignia tono={tonoEstadoCobro[estado] ?? "neutro"}>{etiquetaEstadoCobro[estado] ?? estado}</Insignia>;
}

/** Estados de un envío de aviso; uno que no está aquí se muestra con su id. */
export const etiquetaEstadoEnvio: Record<string, string> = {
  pendiente: "Pendiente",
  enviado: "Enviado",
  fallido: "Fallido",
  leido: "Leído",
};

const tonoEstadoEnvio: Record<string, Tono> = {
  pendiente: "aviso",
  enviado: "primario",
  fallido: "peligro",
  leido: "exito",
};

export function InsigniaEstadoEnvio({ estado }: { estado: string }) {
  return <Insignia tono={tonoEstadoEnvio[estado] ?? "neutro"}>{etiquetaEstadoEnvio[estado] ?? estado}</Insignia>;
}

export const etiquetaCanal = (canal: string) => (canal === "app" ? "En la app" : "Correo");

export const etiquetaMotivoSuspension: Record<MotivoSuspension, string> = {
  fin_prueba: "Terminó la prueba",
  impago: "Impago",
  operador: "Suspendida por un operador",
  cancelacion: "Canceló la suscripción",
};
