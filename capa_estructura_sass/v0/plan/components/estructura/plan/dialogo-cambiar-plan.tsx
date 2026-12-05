"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"

import type { Plan } from "@/lib/tipos-estructura"
import { formatoCLP, formatoFecha, formatoNumero } from "@/lib/formato"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alerta, MensajeError } from "@/components/estructura/comun/alerta"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { useAccion } from "@/components/estructura/comun/use-accion"

export interface DialogoCambiarPlanProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  planActual: Plan
  planNuevo: Plan | null
  /** Fecha ISO en que empieza el próximo período. */
  periodoFin?: string
  miembrosActuales: number
  /** Ruta a la sección Miembros, para quitar personas. */
  miembrosHref?: string
  onCambiar: (plan: Plan) => Promise<void>
}

function ResumenPlan({ etiqueta, plan }: { etiqueta: string; plan: Plan }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-md border border-border p-3">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className="font-medium">{plan.nombre}</span>
      <span className="text-sm tabular-nums">{formatoCLP(plan.precioMensual)} al mes</span>
      <span className="text-xs text-muted-foreground">
        {formatoNumero(plan.limites.trabajosMes)} trabajos · {formatoNumero(plan.limites.miembros)} personas
      </span>
    </div>
  )
}

export function DialogoCambiarPlan({
  open,
  onOpenChange,
  planActual,
  planNuevo,
  periodoFin,
  miembrosActuales,
  miembrosHref,
  onCambiar,
}: DialogoCambiarPlanProps) {
  const cambiar = useAccion(onCambiar)
  const sobranPersonas = planNuevo ? miembrosActuales > planNuevo.limites.miembros : false

  function cambiarApertura(abierto: boolean) {
    if (!abierto && cambiar.pendiente) return
    if (!abierto) cambiar.limpiarError()
    onOpenChange(abierto)
  }

  async function confirmar() {
    if (!planNuevo) return
    const r = await cambiar.ejecutar(planNuevo)
    if (r.ok) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent cerrable={!cambiar.pendiente}>
        {planNuevo && (
          <>
            <DialogHeader>
              <DialogTitle>Cambiar al plan {planNuevo.nombre}</DialogTitle>
              <DialogDescription>
                {periodoFin
                  ? `El cambio rige desde tu próximo período (${formatoFecha(periodoFin)}). No se cobran diferencias.`
                  : "El cambio rige desde tu próximo período. No se cobran diferencias."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              <ResumenPlan etiqueta="Plan actual" plan={planActual} />
              <ArrowRight
                className="size-4 shrink-0 rotate-90 self-center text-muted-foreground sm:rotate-0"
                aria-hidden="true"
              />
              <ResumenPlan etiqueta="Plan nuevo" plan={planNuevo} />
            </div>

            {sobranPersonas && (
              <Alerta
                tono="warning"
                titulo="Quita personas antes de cambiar a este plan"
                acciones={
                  miembrosHref ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={miembrosHref}>Ir a Miembros</Link>
                    </Button>
                  ) : undefined
                }
              >
                Tu empresa tiene {formatoNumero(miembrosActuales)} personas y el plan {planNuevo.nombre} permite hasta{" "}
                {formatoNumero(planNuevo.limites.miembros)}.
              </Alerta>
            )}

            <MensajeError mensaje={cambiar.error} />

            <DialogFooter>
              <Button variant="outline" onClick={() => cambiarApertura(false)} disabled={cambiar.pendiente}>
                Volver
              </Button>
              <BotonAccion
                pendiente={cambiar.pendiente}
                textoPendiente="Cambiando…"
                disabled={sobranPersonas}
                onClick={confirmar}
              >
                Cambiar plan
              </BotonAccion>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
