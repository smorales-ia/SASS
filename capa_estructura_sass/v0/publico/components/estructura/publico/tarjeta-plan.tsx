import Link from "next/link";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatoCLP, formatoNumero } from "@/lib/formato";
import type { Plan } from "@/lib/tipos-estructura";

export interface TarjetaPlanProps {
  plan: Plan;
  hrefCrearCuenta: string;
  hrefContacto: string;
}

export function TarjetaPlan({ plan, hrefCrearCuenta, hrefContacto }: TarjetaPlanProps) {
  const tienePrecio = plan.precioMensual.trim() !== "";
  const idTitulo = `plan-${plan.id}-titulo`;

  return (
    <article
      aria-labelledby={idTitulo}
      className="flex flex-col gap-6 rounded-lg border bg-card p-6 text-card-foreground"
    >
      <div className="flex flex-col gap-2">
        <h2 id={idTitulo} className="text-lg font-semibold">
          {plan.nombre}
        </h2>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{plan.descripcion}</p>
      </div>

      <div className="flex flex-col gap-1 border-y py-5">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {formatoCLP(plan.precioMensual)}
          </span>
          {tienePrecio && <span className="text-sm text-muted-foreground">+ IVA</span>}
        </p>
        <p className="text-sm text-muted-foreground">
          {tienePrecio ? "Por mes" : "Precio según volumen y condiciones"}
        </p>
      </div>

      <ul className="flex flex-col gap-3 text-sm" aria-label={`Incluye el plan ${plan.nombre}`}>
        <li className="flex items-start gap-3">
          <Check aria-hidden="true" className="mt-0.5 size-4 text-primary" />
          <span>
            <span className="font-medium tabular-nums">{formatoNumero(plan.limites.trabajosMes)}</span> trabajos al
            mes
          </span>
        </li>
        <li className="flex items-start gap-3">
          <Check aria-hidden="true" className="mt-0.5 size-4 text-primary" />
          <span>
            Hasta <span className="font-medium tabular-nums">{formatoNumero(plan.limites.miembros)}</span>{" "}
            {plan.limites.miembros === 1 ? "miembro" : "miembros"}
          </span>
        </li>
      </ul>

      <div className="mt-auto pt-2">
        {tienePrecio ? (
          <Button asChild className="w-full">
            <Link href={hrefCrearCuenta} aria-label={`Crear cuenta con el plan ${plan.nombre}`}>
              Crear cuenta
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline" className="w-full">
            <Link href={hrefContacto} aria-label={`Contactar por el plan ${plan.nombre}`}>
              Contactar
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}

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
