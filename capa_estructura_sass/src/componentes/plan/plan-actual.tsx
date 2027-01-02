"use client";

import Link from "next/link";
import { CalendarClock, CalendarX, Download, RotateCcw } from "lucide-react";

import type { Cuenta, MotivoSuspension } from "@capabase/core/client";
import { Alerta } from "../../comun/alerta";
import { BotonAccion, MensajeError } from "../../comun/piezas";
import { useAccion } from "../../comun/use-accion";
import { NOTA_IMPUESTOS_USD, formatoCLP, formatoFechaLarga, formatoUSD, precioEnDolares } from "../../lib/formato";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Skeleton } from "../../ui/skeleton";
import { claseEstadoCuenta, etiquetaEstadoCuenta, tienePrecio } from "./etiquetas";

const textoSuspension: Record<MotivoSuspension, string> = {
  fin_prueba: "Tu período de prueba terminó y tu cuenta quedó en solo lectura. Elige un plan para seguir trabajando.",
  impago:
    "Suspendimos tu cuenta porque no pudimos cobrar tu plan. Actualiza tu medio de pago para reactivarla; mientras tanto puedes ver y exportar tus datos.",
  operador:
    "Nuestro equipo suspendió tu cuenta. Escríbenos a soporte para revisar tu caso; mientras tanto puedes ver y exportar tus datos.",
  cancelacion:
    "Cancelaste tu plan y tu cuenta quedó en solo lectura. Puedes ver y exportar tus datos, o elegir un plan para reactivarla.",
};

function textoPeriodo(cuenta: Cuenta): string | null {
  if (cuenta.estado === "prueba") {
    const dias = cuenta.pruebaDiasRestantes ?? 0;
    if (dias <= 0) return "Tu prueba termina hoy";
    if (dias === 1) return "Te queda 1 día de prueba";
    return `Te quedan ${dias} días de prueba`;
  }
  if (cuenta.cancelarAlFinal || !cuenta.periodoFin) return null;
  if (cuenta.estado === "activa") return `Próximo cobro el ${formatoFechaLarga(cuenta.periodoFin)}`;
  if (cuenta.estado === "pago_pendiente") return `Período actual hasta el ${formatoFechaLarga(cuenta.periodoFin)}`;
  return null;
}

export interface PlanActualProps {
  productName: string;
  cuenta: Cuenta;
  /** Reanuda un plan con cancelación pendiente. Sin ella (quien no es admin), no se muestra el botón. */
  onReanudar?: () => Promise<void>;
  /** Abre el diálogo de cancelación. Sin ella (quien no es admin), no se muestra el botón. */
  onAbrirCancelar?: () => void;
  /**
   * Ruta de «Tus datos» en Privacidad (RF-38). Con la cuenta suspendida o con una cancelación en curso, la tarjeta
   * enlaza ahí para descargarlos (RF-39). Sin ella (quien no es admin), no se muestra el enlace.
   */
  datosHref?: string;
}

/** Tarjeta del plan actual: nombre, estado, precio, período y las acciones de cancelar o reanudar. */
export function PlanActual({ productName, cuenta, onReanudar, onAbrirCancelar, datosHref }: PlanActualProps) {
  const reanudar = useAccion<void>(onReanudar ?? (async () => {}));
  const { plan, estado } = cuenta;
  const periodo = textoPeriodo(cuenta);
  const enCurso = estado === "activa" || estado === "pago_pendiente";
  const terminaEl = cuenta.cancelarAlFinal && cuenta.periodoFin ? formatoFechaLarga(cuenta.periodoFin) : null;
  const mostrarCancelar = Boolean(onAbrirCancelar) && enCurso && !cuenta.cancelarAlFinal;
  // con un medio de pago que no deshace la cancelación (RF-43 · P0) no se ofrece reanudar
  const puedeReanudar = Boolean(onReanudar) && !cuenta.sinReanudar;
  const enlaceDatos = datosHref && (estado === "suspendida" || cuenta.cancelarAlFinal) ? datosHref : null;

  return (
    <section
      aria-labelledby="plan-actual-titulo"
      className="flex flex-col rounded-lg border border-border bg-card text-card-foreground"
    >
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-sm text-muted-foreground">Tu plan de {productName}</p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="plan-actual-titulo" className="text-xl font-semibold text-balance">
              {plan ? plan.nombre : "Plan no disponible"}
            </h2>
            <Badge className={claseEstadoCuenta[estado]}>{etiquetaEstadoCuenta[estado]}</Badge>
          </div>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            {plan ? plan.descripcion : "Tu plan ya no está en el catálogo de planes."}
          </p>
        </div>
        {plan && precioEnDolares(plan) ? (
          <div className="flex flex-wrap items-baseline gap-x-1.5 sm:flex-col sm:items-end sm:gap-0">
            {/* precio en dólares con Lemon Squeezy (RF-44 · respuesta P3) */}
            <p className="text-2xl font-semibold tabular-nums">{formatoUSD(plan.precioUsd ?? "")}</p>
            <p className="text-sm text-muted-foreground">al mes</p>
            <p className="basis-full text-sm text-muted-foreground sm:text-right">{NOTA_IMPUESTOS_USD}</p>
          </div>
        ) : plan ? (
          <div className="flex items-baseline gap-1.5 sm:flex-col sm:items-end sm:gap-0">
            <p className="text-2xl font-semibold tabular-nums">{formatoCLP(plan.precioMensual)}</p>
            {/* precio neto (RF-57) */}
            {tienePrecio(plan.precioMensual) ? <p className="text-sm text-muted-foreground">+ IVA</p> : null}
            {tienePrecio(plan.precioMensual) ? <p className="text-sm text-muted-foreground">al mes</p> : null}
          </div>
        ) : null}
      </div>

      {periodo ? (
        <p className="flex items-center gap-2 border-t border-border px-5 py-3 text-sm sm:px-6">
          <CalendarClock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {periodo}
        </p>
      ) : null}

      {terminaEl || estado === "suspendida" || enlaceDatos ? (
        <div className="flex flex-col gap-3 border-t border-border p-5 sm:px-6">
          {estado === "suspendida" ? (
            <Alerta tono="destructive" titulo="Tu cuenta está suspendida">
              {textoSuspension[cuenta.motivoSuspension ?? "operador"]}
            </Alerta>
          ) : null}

          {terminaEl ? (
            <Alerta
              tono="neutral"
              icono={CalendarX}
              titulo={`Tu plan termina el ${terminaEl}`}
              acciones={
                puedeReanudar ? (
                  <BotonAccion
                    className="w-full sm:w-auto"
                    pendiente={reanudar.pendiente}
                    textoPendiente="Reanudando…"
                    onClick={() => reanudar.ejecutar()}
                  >
                    <RotateCcw aria-hidden="true" />
                    Reanudar plan
                  </BotonAccion>
                ) : undefined
              }
            >
              {cuenta.sinReanudar
                ? "Después de esa fecha tu cuenta queda en solo lectura. Podrás contratar de nuevo cuando termine el período pagado."
                : "Después de esa fecha tu cuenta queda en solo lectura. Reanúdalo para seguir con el mismo plan."}
            </Alerta>
          ) : null}
          {enlaceDatos ? (
            <Button asChild variant="outline" className="h-11 w-full sm:h-10 sm:w-auto sm:self-start">
              <Link href={enlaceDatos}>
                <Download aria-hidden="true" />
                Descargar tus datos
              </Link>
            </Button>
          ) : null}
          <MensajeError mensaje={reanudar.error} />
        </div>
      ) : null}

      {mostrarCancelar ? (
        <div className="flex flex-col gap-2 border-t border-border p-5 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
          <Button variant="ghost" className="h-10" onClick={onAbrirCancelar}>
            Cancelar plan
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** Esqueleto de la tarjeta mientras se lee la cuenta. */
export function PlanActualSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="h-4 w-48" />
    </div>
  );
}
