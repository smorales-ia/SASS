import Link from "next/link";
import { Check } from "lucide-react";
import type { Plan } from "@capabase/core/client";

import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import { NOTA_IMPUESTOS_USD, formatoCLP, formatoNumero, formatoUSD, precioEnDolares } from "../lib/formato";

export interface TarjetaPlanProps {
  plan: Plan;
  hrefCrearCuenta: string;
  hrefContacto: string;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56). */
  jobNounPlural?: string;
}

/**
 * Un plan del catálogo público: nombre, descripción, precio mensual desde su texto canónico (RN-05; sin precio,
 * «A convenir», RN-07) con el total con IVA que entrega el servidor (RF-57), límites con la unidad del pack y el botón «Crear cuenta» o, sin precio, «Contactar». Con
 * `precioUsd` (Lemon Squeezy, RF-44 · respuesta P3), el precio en dólares con la nota de impuestos en vez de «+ IVA».
 */
export function TarjetaPlan({ plan, hrefCrearCuenta, hrefContacto, jobNounPlural }: TarjetaPlanProps) {
  const unidad = jobNounPlural?.trim() || "trabajos";
  const tienePrecio = plan.precioMensual.trim() !== "";
  const totalConIva = plan.precioTotal?.trim() ?? "";
  // el servidor entrega `precioUsd` solo con Lemon Squeezy elegido (RF-44); un plan sin precio sigue «A convenir»
  const enUsd = precioEnDolares(plan);
  const idTitulo = `plan-${plan.id}-titulo`;

  return (
    <article aria-labelledby={idTitulo} className="flex flex-col gap-6 rounded-lg border bg-card p-6 text-card-foreground">
      <div className="flex flex-col gap-2">
        <h2 id={idTitulo} className="text-lg font-semibold">
          {plan.nombre}
        </h2>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{plan.descripcion}</p>
      </div>

      <div className="flex flex-col gap-1 border-y py-5">
        {enUsd ? (
          <>
            {/* precio en dólares con Lemon Squeezy (RF-44 · respuesta P3): sin IVA chileno */}
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-3xl font-semibold tracking-tight tabular-nums">{formatoUSD(plan.precioUsd ?? "")}</span>
              <span className="text-sm text-muted-foreground"> al mes</span>
            </p>
            <p className="text-sm text-muted-foreground">{NOTA_IMPUESTOS_USD}</p>
          </>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-3xl font-semibold tracking-tight tabular-nums">{formatoCLP(plan.precioMensual)}</span>
              {tienePrecio ? <span className="text-sm text-muted-foreground">+ IVA</span> : null}
            </p>
            <p className="text-sm text-muted-foreground">{tienePrecio ? "Por mes" : "Precio según volumen y condiciones"}</p>
            {/* el total con IVA lo calcula el servidor (RF-57); la pantalla solo lo muestra */}
            {tienePrecio && totalConIva !== "" ? (
              <p className="text-sm text-muted-foreground tabular-nums">Total con IVA: {formatoCLP(totalConIva)}</p>
            ) : null}
          </>
        )}
      </div>

      <ul className="flex flex-col gap-3 text-sm" aria-label={`Incluye el plan ${plan.nombre}`}>
        <li className="flex items-start gap-3">
          <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            <span className="font-medium tabular-nums">{formatoNumero(plan.limites.trabajosMes)}</span> {unidad} al mes
          </span>
        </li>
        <li className="flex items-start gap-3">
          <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Hasta <span className="font-medium tabular-nums">{formatoNumero(plan.limites.miembros)}</span>{" "}
            {plan.limites.miembros === 1 ? "miembro" : "miembros"}
          </span>
        </li>
      </ul>

      <div className="mt-auto pt-2">
        {tienePrecio ? (
          <Button asChild className="h-10 w-full">
            <Link href={hrefCrearCuenta} aria-label={`Crear cuenta con el plan ${plan.nombre}`}>
              Crear cuenta
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline" className="h-10 w-full">
            <Link href={hrefContacto} aria-label={`Contactar por el plan ${plan.nombre}`}>
              Contactar
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}

/** Lugar de una tarjeta mientras se leen los planes. */
export function TarjetaPlanSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6 rounded-lg border bg-card p-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <div className="flex flex-col gap-2 border-y py-5">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-32" />
      </div>
      <Skeleton className="mt-2 h-10 w-full" />
    </div>
  );
}
