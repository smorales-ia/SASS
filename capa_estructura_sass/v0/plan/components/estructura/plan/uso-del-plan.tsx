"use client"

import type { Cuenta, Plan } from "@/lib/tipos-estructura"
import { formatoNumero } from "@/lib/formato"
import { cn } from "@/lib/utils"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"

function nivel(usados: number, limite: number) {
  if (limite <= 0) return { porcentaje: 100, tono: "destructive" as const }
  const porcentaje = (usados / limite) * 100
  if (porcentaje >= 100) return { porcentaje, tono: "destructive" as const }
  if (porcentaje >= 80) return { porcentaje, tono: "warning" as const }
  return { porcentaje, tono: "normal" as const }
}

const claseBarra = { normal: "bg-primary", warning: "bg-warning", destructive: "bg-destructive" }
const claseTexto = { normal: "text-muted-foreground", warning: "text-warning", destructive: "text-destructive" }

function BarraUso({
  id,
  etiqueta,
  usados,
  limite,
  avisoLimite,
}: {
  id: string
  etiqueta: string
  usados: number
  limite: number
  avisoLimite: string
}) {
  const { porcentaje, tono } = nivel(usados, limite)
  const valor = `${formatoNumero(usados)} de ${formatoNumero(limite)}`
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span id={`${id}-etiqueta`} className="font-medium">
          {etiqueta}
        </span>
        <span className={cn("tabular-nums", claseTexto[tono])}>
          {valor}
        </span>
      </div>
      <Progress
        value={porcentaje}
        aria-labelledby={`${id}-etiqueta`}
        getValueLabel={() => valor}
        indicatorClassName={claseBarra[tono]}
      />
      {tono === "destructive" && <p className="text-sm text-destructive">{avisoLimite}</p>}
      {tono === "warning" && <p className="text-sm text-warning">Estás cerca del límite de tu plan.</p>}
    </div>
  )
}

export interface UsoDelPlanProps {
  uso: Cuenta["uso"]
  limites: Plan["limites"]
}

export function UsoDelPlan({ uso, limites }: UsoDelPlanProps) {
  return (
    <section
      aria-labelledby="uso-plan-titulo"
      className="flex flex-col gap-5 rounded-lg border border-border bg-card p-5 text-card-foreground sm:p-6"
    >
      <h2 id="uso-plan-titulo" className="text-base font-semibold">
        Uso del plan
      </h2>
      <BarraUso
        id="uso-trabajos"
        etiqueta="Trabajos este mes"
        usados={uso.trabajosMes}
        limite={limites.trabajosMes}
        avisoLimite="Llegaste al límite de trabajos del mes. Cambia de plan o espera al próximo período."
      />
      <BarraUso
        id="uso-personas"
        etiqueta="Personas"
        usados={uso.miembros}
        limite={limites.miembros}
        avisoLimite="Llegaste al límite de personas. Cambia de plan para invitar a más miembros."
      />
    </section>
  )
}

export function UsoDelPlanSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando el uso del plan"
      className="flex flex-col gap-5 rounded-lg border border-border bg-card p-5 sm:p-6"
    >
      <Skeleton className="h-5 w-28" />
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      ))}
    </div>
  )
}
