"use client"

import { CalendarClock, CalendarX, CreditCard, RotateCcw } from "lucide-react"

import type { Cuenta, MotivoSuspension } from "@/lib/tipos-estructura"
import { formatoCLP, formatoFecha } from "@/lib/formato"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Alerta, MensajeError } from "@/components/estructura/comun/alerta"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { useAccion } from "@/components/estructura/comun/use-accion"
import { claseEstadoCuenta, etiquetaEstadoCuenta } from "@/components/estructura/plan/etiquetas"

const textoSuspension: Record<MotivoSuspension, string> = {
  fin_prueba: "Tu período de prueba terminó y tu cuenta quedó en solo lectura. Elige un plan para seguir trabajando.",
  impago:
    "Suspendimos tu cuenta porque no pudimos cobrar tu plan. Actualiza tu medio de pago para reactivarla; mientras tanto puedes ver y exportar tus datos.",
  operador:
    "Nuestro equipo suspendió tu cuenta. Escríbenos a soporte para revisar tu caso; mientras tanto puedes ver y exportar tus datos.",
  cancelacion:
    "Cancelaste tu plan y tu cuenta quedó en solo lectura. Puedes ver y exportar tus datos, o elegir un plan para reactivarla.",
}

function textoPeriodo(cuenta: Cuenta): string | null {
  if (cuenta.estado === "prueba") {
    const dias = cuenta.pruebaDiasRestantes ?? 0
    if (dias <= 0) return "Tu prueba termina hoy"
    if (dias === 1) return "Te queda 1 día de prueba"
    return `Te quedan ${dias} días de prueba`
  }
  if (cuenta.cancelarAlFinal || !cuenta.periodoFin) return null
  if (cuenta.estado === "activa") return `Próximo cobro el ${formatoFecha(cuenta.periodoFin)}`
  if (cuenta.estado === "pago_pendiente") return `Período actual hasta el ${formatoFecha(cuenta.periodoFin)}`
  return null
}

export interface PlanActualProps {
  productName: string
  cuenta: Cuenta
  onReanudar: () => Promise<void>
  onActualizarPago: () => Promise<void>
  /** Abre el diálogo para cambiar de plan. Si no se entrega, no se muestra el botón. */
  onAbrirCambiarPlan?: () => void
  /** Abre el diálogo de cancelación. Si no se entrega, no se muestra el botón. */
  onAbrirCancelar?: () => void
}

export function PlanActual({
  productName,
  cuenta,
  onReanudar,
  onActualizarPago,
  onAbrirCambiarPlan,
  onAbrirCancelar,
}: PlanActualProps) {
  const reanudar = useAccion(onReanudar)
  const actualizarPago = useAccion(onActualizarPago)
  const { plan, estado } = cuenta
  const tienePrecio = plan.precioMensual.replace(/\D/g, "") !== ""
  const periodo = textoPeriodo(cuenta)
  const enCurso = estado === "activa" || estado === "pago_pendiente"
  const terminaEl = cuenta.cancelarAlFinal && cuenta.periodoFin ? formatoFecha(cuenta.periodoFin) : null

  const botonPago = (
    <BotonAccion
      pendiente={actualizarPago.pendiente}
      textoPendiente="Actualizando…"
      onClick={() => actualizarPago.ejecutar()}
    >
      <CreditCard aria-hidden="true" />
      Actualizar medio de pago
    </BotonAccion>
  )

  const mostrarCambiar = Boolean(onAbrirCambiarPlan) && enCurso && !cuenta.cancelarAlFinal
  const mostrarCancelar = Boolean(onAbrirCancelar) && enCurso && !cuenta.cancelarAlFinal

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
              {plan.nombre}
            </h2>
            <Badge className={claseEstadoCuenta[estado]}>{etiquetaEstadoCuenta[estado]}</Badge>
          </div>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{plan.descripcion}</p>
        </div>
        <div className="flex items-baseline gap-1.5 sm:flex-col sm:items-end sm:gap-0">
          <p className="text-2xl font-semibold tabular-nums">{formatoCLP(plan.precioMensual)}</p>
          {tienePrecio && <p className="text-sm text-muted-foreground">al mes</p>}
        </div>
      </div>

      {periodo && (
        <p className="flex items-center gap-2 border-t border-border px-5 py-3 text-sm sm:px-6">
          <CalendarClock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {periodo}
        </p>
      )}

      {(terminaEl || cuenta.ultimoErrorPago || estado === "suspendida") && (
        <div className="flex flex-col gap-3 border-t border-border p-5 sm:px-6">
          {estado === "suspendida" && (
            <Alerta
              tono="destructive"
              titulo="Tu cuenta está suspendida"
              acciones={cuenta.motivoSuspension === "impago" && !cuenta.ultimoErrorPago ? botonPago : undefined}
            >
              {textoSuspension[cuenta.motivoSuspension ?? "operador"]}
            </Alerta>
          )}

          {cuenta.ultimoErrorPago && (
            <Alerta tono="destructive" titulo={`No pudimos cobrar tu plan: ${cuenta.ultimoErrorPago}`} acciones={botonPago}>
              Actualiza tu medio de pago y volveremos a intentar el cobro.
            </Alerta>
          )}
          <MensajeError mensaje={actualizarPago.error} />

          {terminaEl && (
            <Alerta
              tono="neutral"
              icono={CalendarX}
              titulo={`Tu plan termina el ${terminaEl}`}
              acciones={
                <BotonAccion
                  pendiente={reanudar.pendiente}
                  textoPendiente="Reanudando…"
                  onClick={() => reanudar.ejecutar()}
                >
                  <RotateCcw aria-hidden="true" />
                  Reanudar plan
                </BotonAccion>
              }
            >
              Después de esa fecha tu cuenta queda en solo lectura. Reanúdalo para seguir con el mismo plan.
            </Alerta>
          )}
          <MensajeError mensaje={reanudar.error} />
        </div>
      )}

      {(mostrarCambiar || mostrarCancelar) && (
        <div className="flex flex-col gap-2 border-t border-border p-5 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
          {mostrarCancelar && (
            <Button variant="ghost" onClick={onAbrirCancelar}>
              Cancelar plan
            </Button>
          )}
          {mostrarCambiar && (
            <Button variant="outline" onClick={onAbrirCambiarPlan}>
              Cambiar plan
            </Button>
          )}
        </div>
      )}
    </section>
  )
}

export function PlanActualSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando tu plan"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-6"
    >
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
  )
}
