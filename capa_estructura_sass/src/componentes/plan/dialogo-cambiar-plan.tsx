"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { Plan } from "@capabase/core/client";
import { Alerta } from "../../comun/alerta";
import { BotonAccion, MensajeError } from "../../comun/piezas";
import { useAccion } from "../../comun/use-accion";
import { NOTA_IMPUESTOS_USD, formatoCLP, formatoFechaLarga, formatoNumero, formatoUSD, precioEnDolares } from "../../lib/formato";
import { Button } from "../../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../ui/dialog";
import { tienePrecio } from "./etiquetas";

export interface DialogoCambiarPlanProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** El plan contratado; `null` si ya no está en el catálogo. */
  planActual: Plan | null;
  planNuevo: Plan | null;
  /** Fecha ISO en que empieza el próximo período. */
  periodoFin?: string;
  miembrosActuales: number;
  /** Ruta de la sección del equipo, para quitar personas. */
  miembrosHref?: string;
  onCambiar: (plan: Plan) => Promise<void>;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56). */
  jobNounPlural?: string;
}

function ResumenPlan({ etiqueta, plan, unidad }: { etiqueta: string; plan: Plan; unidad: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-md border border-border p-3">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className="font-medium">{plan.nombre}</span>
      {precioEnDolares(plan) ? (
        // precio en dólares con Lemon Squeezy (RF-44 · respuesta P3); la nota de impuestos va bajo los dos planes
        <span className="text-sm tabular-nums">{formatoUSD(plan.precioUsd ?? "")} al mes</span>
      ) : (
        <span className="text-sm tabular-nums">
          {formatoCLP(plan.precioMensual)}
          {/* precio neto (RF-57) */}
          {tienePrecio(plan.precioMensual) ? " + IVA al mes" : ""}
        </span>
      )}
      <span className="text-xs text-muted-foreground">
        {formatoNumero(plan.limites.trabajosMes)} {unidad} · {formatoNumero(plan.limites.miembros)} personas
      </span>
    </div>
  );
}

/** Cambiar de plan desde el próximo período; si el plan nuevo admite menos personas que las de la empresa, no deja. */
export function DialogoCambiarPlan({
  open,
  onOpenChange,
  planActual,
  planNuevo,
  periodoFin,
  miembrosActuales,
  miembrosHref,
  onCambiar,
  jobNounPlural = "trabajos",
}: DialogoCambiarPlanProps) {
  const cambiar = useAccion<Plan>(onCambiar);
  const unidad = jobNounPlural.trim() || "trabajos";
  const sobranPersonas = planNuevo ? miembrosActuales > planNuevo.limites.miembros : false;

  function cambiarApertura(abierto: boolean) {
    if (!abierto && cambiar.pendiente) return;
    if (!abierto) cambiar.setError(null);
    onOpenChange(abierto);
  }

  async function confirmar() {
    if (!planNuevo) return;
    if (await cambiar.ejecutar(planNuevo)) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!cambiar.pendiente}>
        {planNuevo ? (
          <>
            <DialogHeader>
              <DialogTitle>Cambiar al plan {planNuevo.nombre}</DialogTitle>
              <DialogDescription>
                {periodoFin
                  ? `El cambio rige desde tu próximo período (${formatoFechaLarga(periodoFin)}). No se cobran diferencias.`
                  : "El cambio rige desde tu próximo período. No se cobran diferencias."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              {planActual ? (
                <>
                  <ResumenPlan etiqueta="Plan actual" plan={planActual} unidad={unidad} />
                  <ArrowRight
                    className="size-4 shrink-0 rotate-90 self-center text-muted-foreground sm:rotate-0"
                    aria-hidden="true"
                  />
                </>
              ) : null}
              <ResumenPlan etiqueta="Plan nuevo" plan={planNuevo} unidad={unidad} />
            </div>
            {precioEnDolares(planNuevo) || (planActual && precioEnDolares(planActual)) ? (
              <p className="text-sm text-muted-foreground">{NOTA_IMPUESTOS_USD}</p>
            ) : null}

            {sobranPersonas ? (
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
            ) : null}

            <MensajeError mensaje={cambiar.error} />

            <DialogFooter>
              <Button variant="outline" className="h-10" onClick={() => cambiarApertura(false)} disabled={cambiar.pendiente}>
                Volver
              </Button>
              <BotonAccion
                className="w-full sm:w-auto"
                pendiente={cambiar.pendiente}
                textoPendiente="Cambiando…"
                disabled={sobranPersonas}
                onClick={confirmar}
              >
                Cambiar plan
              </BotonAccion>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
