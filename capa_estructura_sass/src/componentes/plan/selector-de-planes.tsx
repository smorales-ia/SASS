"use client";

import { Check } from "lucide-react";

import type { Plan } from "@capabase/core/client";
import { ListaError, ListaVacia } from "../../comun/estados-lista";
import { BotonAccion, MensajeError } from "../../comun/piezas";
import { useAccion } from "../../comun/use-accion";
import { NOTA_IMPUESTOS_USD, formatoCLP, formatoNumero, formatoUSD, precioEnDolares } from "../../lib/formato";
import { cn } from "../../lib/utils";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Skeleton } from "../../ui/skeleton";
import { tienePrecio } from "./etiquetas";

export interface SelectorDePlanesProps {
  productName: string;
  planes: Plan[];
  /** El plan contratado; su tarjeta dice «Tu plan». Sin él, ninguna lo dice. */
  planActualId?: string;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
  /** Abre el diálogo de contratar o de cambiar de plan. */
  onElegir: (plan: Plan) => void;
  /**
   * Contrata directo un plan sin precio publicado («Contactar»). Sin ella, «Contactar» abre el mismo diálogo que
   * `onElegir`.
   */
  onContactar?: (plan: Plan) => Promise<void>;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56). */
  jobNounPlural?: string;
}

/** Tarjetas de los planes visibles, en su orden, con el botón que corresponde a cada uno. */
export function SelectorDePlanes({
  productName,
  planes,
  planActualId,
  cargando,
  error,
  onReintentar,
  onElegir,
  onContactar,
  jobNounPlural = "trabajos",
}: SelectorDePlanesProps) {
  const visibles = planes.filter((p) => p.visible || p.id === planActualId).sort((a, b) => a.orden - b.orden);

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
        <div role="status" aria-label="Cargando planes" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : visibles.length === 0 ? (
        <ListaVacia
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
              unidad={jobNounPlural.trim() || "trabajos"}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function TarjetaPlan({
  plan,
  esActual,
  onElegir,
  onContactar,
  unidad,
}: {
  plan: Plan;
  esActual: boolean;
  onElegir: (plan: Plan) => void;
  onContactar?: (plan: Plan) => Promise<void>;
  unidad: string;
}) {
  const contactar = useAccion<Plan>(onContactar ?? (async () => {}));
  const conPrecio = tienePrecio(plan.precioMensual);
  const tituloId = `plan-${plan.id}-titulo`;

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
          {esActual ? <Badge className="bg-primary text-primary-foreground">Tu plan</Badge> : null}
        </div>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{plan.descripcion}</p>
      </div>

      {precioEnDolares(plan) ? (
        <div className="flex flex-col gap-0.5">
          {/* precio en dólares con Lemon Squeezy (RF-44 · respuesta P3) */}
          <p className="flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tabular-nums">{formatoUSD(plan.precioUsd ?? "")}</span>
            <span className="text-sm text-muted-foreground">al mes</span>
          </p>
          <p className="text-sm text-muted-foreground">{NOTA_IMPUESTOS_USD}</p>
        </div>
      ) : (
        <p className="flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold tabular-nums">{formatoCLP(plan.precioMensual)}</span>
          {/* precio neto (RF-57) */}
          {conPrecio ? <span className="text-sm text-muted-foreground">+ IVA</span> : null}
          {conPrecio ? <span className="text-sm text-muted-foreground">al mes</span> : null}
        </p>
      )}

      <ul className="flex flex-col gap-2 text-sm" aria-label={`Límites del plan ${plan.nombre}`}>
        <li className="flex items-center gap-2">
          <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {formatoNumero(plan.limites.trabajosMes)} {unidad} al mes
        </li>
        <li className="flex items-center gap-2">
          <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
          Hasta {formatoNumero(plan.limites.miembros)} personas
        </li>
      </ul>

      <div className="mt-auto flex flex-col gap-2">
        {esActual ? (
          <Button variant="outline" className="h-10 w-full" disabled>
            Tu plan
          </Button>
        ) : conPrecio ? (
          <Button className="h-10 w-full" onClick={() => onElegir(plan)} aria-describedby={tituloId}>
            Elegir este plan
          </Button>
        ) : onContactar ? (
          <BotonAccion
            variant="outline"
            pendiente={contactar.pendiente}
            textoPendiente="Enviando…"
            onClick={() => contactar.ejecutar(plan)}
            aria-describedby={tituloId}
          >
            Contactar
          </BotonAccion>
        ) : (
          <Button variant="outline" className="h-10 w-full" onClick={() => onElegir(plan)} aria-describedby={tituloId}>
            Contactar
          </Button>
        )}
        <MensajeError mensaje={contactar.error} />
      </div>
    </li>
  );
}
