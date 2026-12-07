"use client";

/**
 * Resumen de la plataforma (RF-15, desde `v0/plataforma`): los indicadores de `GET plataforma/summary`, con los montos
 * solo como texto (RN-05). Las listas «Pruebas que terminan esta semana» y «Pagos pendientes» del v0 no van: el núcleo
 * no las entrega.
 */
import type { ResumenPlataforma as DatosResumen } from "@capabase/core/client";

import { ListaError } from "../comun/estados-lista";
import { formatoCLP, formatoNumero } from "../lib/formato";
import { Skeleton } from "../ui/skeleton";
import { EncabezadoSeccion } from "./comunes";

export interface ResumenPlataformaProps {
  resumen?: DatosResumen | null;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

function Indicador({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg border bg-card p-4">
      <dt className="text-xs font-medium text-muted-foreground">{etiqueta}</dt>
      <dd className="text-2xl font-semibold tracking-tight break-all tabular-nums">{valor}</dd>
      {detalle ? <dd className="text-xs text-muted-foreground">{detalle}</dd> : null}
    </div>
  );
}

export function ResumenPlataforma({ resumen, cargando, error, onReintentar }: ResumenPlataformaProps) {
  return (
    <>
      <EncabezadoSeccion titulo="Resumen" descripcion="Estado de las empresas y de los cobros de este mes." />
      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando || !resumen ? (
        <div role="status" aria-live="polite" className="flex flex-col gap-6">
          <span className="sr-only">Cargando resumen…</span>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-14 rounded-lg" />
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-4">
            <Indicador
              etiqueta="Empresas activas"
              valor={formatoNumero(resumen.porEstado.activa)}
              detalle={resumen.porEstado.suspendida === 1 ? "1 suspendida" : `${formatoNumero(resumen.porEstado.suspendida)} suspendidas`}
            />
            <Indicador etiqueta="En prueba" valor={formatoNumero(resumen.porEstado.prueba)} />
            <Indicador etiqueta="Con pago pendiente" valor={formatoNumero(resumen.porEstado.pago_pendiente)} />
            <Indicador etiqueta="Ingreso mensual recurrente" valor={formatoCLP(resumen.ingresoMensual)} />
          </dl>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2">
            <div className="flex items-baseline justify-between gap-3 bg-card px-4 py-3">
              <dt className="text-sm text-muted-foreground">Altas de los últimos 30 días</dt>
              <dd className="font-semibold tabular-nums">{formatoNumero(resumen.altas30)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 bg-card px-4 py-3">
              <dt className="text-sm text-muted-foreground">Cobros del mes</dt>
              <dd className="font-semibold break-all tabular-nums">{formatoCLP(resumen.cobrosMes)}</dd>
            </div>
          </dl>
        </>
      )}
    </>
  );
}
