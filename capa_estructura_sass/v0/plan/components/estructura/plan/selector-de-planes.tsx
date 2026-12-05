"use client"

import { Check, Layers } from "lucide-react"

import type { Plan } from "@/lib/tipos-estructura"
import { formatoCLP, formatoNumero } from "@/lib/formato"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { MensajeError } from "@/components/estructura/comun/alerta"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { EstadoError, EstadoVacio } from "@/components/estructura/comun/estados-lista"
import { useAccion } from "@/components/estructura/comun/use-accion"

export interface SelectorDePlanesProps {
  productName: string
  planes: Plan[]
  planActualId?: string
  cargando?: boolean
  error?: string | null
  onReintentar?: () => Promise<void>
  /** Abre el diálogo de contratar o cambiar plan. */
  onElegir: (plan: Plan) => void
  /** Para planes sin precio publicado: envía una solicitud de contacto. */
  onContactar: (plan: Plan) => Promise<void>
}

export function SelectorDePlanes({
  productName,
  planes,
  planActualId,
  cargando,
  error,
  onReintentar,
  onElegir,
  onContactar,
}: SelectorDePlanesProps) {
  const visibles = planes
    .filter((p) => p.visible || p.id === planActualId)
    .sort((a, b) => a.orden - b.orden)

  return (
    <section aria-labelledby="planes-titulo" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="planes-titulo" className="text-base font-semibold">
          Planes de {productName}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Todos los planes se pagan mes a mes y puedes cambiarlos cuando quieras.
        </p>
      </div>

      {cargando ? (
        <ul role="status" aria-label="Cargando planes" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-full" />
            </li>
          ))}
        </ul>
      ) : error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : visibles.length === 0 ? (
        <EstadoVacio
          icono={Layers}
          titulo="No hay planes disponibles"
          texto="Por ahora no hay planes para contratar. Escríbenos a soporte si necesitas cambiar tu plan."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibles.map((plan) => (
            <TarjetaPlan
              key={plan.id}
              plan={plan}
              esActual={plan.id === planActualId}
              onElegir={onElegir}
              onContactar={onContactar}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function TarjetaPlan({
  plan,
  esActual,
  onElegir,
  onContactar,
}: {
  plan: Plan
  esActual: boolean
  onElegir: (plan: Plan) => void
  onContactar: (plan: Plan) => Promise<void>
}) {
  const contactar = useAccion(onContactar)
  const tienePrecio = plan.precioMensual.replace(/\D/g, "") !== ""
  const tituloId = `plan-${plan.id}-titulo`

  return (
    <li
      aria-labelledby={tituloId}
      className={cn(
        "flex flex-col gap-4 rounded-lg border bg-card p-5 text-card-foreground",
        esActual ? "border-primary ring-1 ring-primary" : "border-border",
      )}
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id={tituloId} className="font-semibold">
            {plan.nombre}
          </h3>
          {esActual && <Badge className="bg-primary text-primary-foreground">Tu plan</Badge>}
        </div>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{plan.descripcion}</p>
      </div>

      <p className="flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tabular-nums">{formatoCLP(plan.precioMensual)}</span>
        {tienePrecio && <span className="text-sm text-muted-foreground">al mes</span>}
      </p>

      <ul className="flex flex-col gap-2 text-sm" aria-label={`Límites del plan ${plan.nombre}`}>
        <li className="flex items-center gap-2">
          <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {formatoNumero(plan.limites.trabajosMes)} trabajos al mes
        </li>
        <li className="flex items-center gap-2">
          <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
          Hasta {formatoNumero(plan.limites.miembros)} personas
        </li>
      </ul>

      <div className="mt-auto flex flex-col gap-2">
        {esActual ? (
          <Button variant="outline" disabled>
            Tu plan
          </Button>
        ) : tienePrecio ? (
          <Button onClick={() => onElegir(plan)} aria-describedby={tituloId}>
            Elegir este plan
          </Button>
        ) : (
          <BotonAccion
            variant="outline"
            pendiente={contactar.pendiente}
            textoPendiente="Enviando…"
            onClick={() => contactar.ejecutar(plan)}
            aria-describedby={tituloId}
          >
            Contactar
          </BotonAccion>
        )}
        <MensajeError mensaje={contactar.error} />
      </div>
    </li>
  )
}
