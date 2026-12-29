"use client";

/**
 * Resumen de la plataforma (RF-15, desde `v0/plataforma`): los indicadores de `GET plataforma/summary`, con los montos
 * solo como texto (RN-05). Las listas «Pruebas que terminan esta semana» y «Pagos pendientes» del v0 no van: el núcleo
 * no las entrega. Debajo, el último respaldo de la base y su aviso de atraso (RF-49), si el resumen lo trae.
 */
import type { ReactNode } from "react";
import type { ResumenPlataforma as DatosResumen } from "@capabase/core/client";

import { Alerta } from "../comun/alerta";
import { ListaError } from "../comun/estados-lista";
import { formatoCLP, formatoFechaHora, formatoNumero, formatoTamano, formatoUSD } from "../lib/formato";
import { Skeleton } from "../ui/skeleton";
import { EncabezadoSeccion } from "./comunes";

export interface ResumenPlataformaProps {
  resumen?: DatosResumen | null;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

/**
 * Un monto del resumen con su parte en dólares, si el servidor la trae (RF-44 · respuesta P0): cada moneda sumada aparte,
 * en el mismo indicador («$49.000 · US$ 49.00»). Cada monto va entero en su línea: en una tarjeta angosta se corta en
 * el « · », nunca dentro de una cifra
 */
function dosMonedas(clp: string, usd: string | undefined): ReactNode {
  if (usd === undefined) return formatoCLP(clp);
  return (
    <>
      <span className="whitespace-nowrap">{formatoCLP(clp)}</span> · <span className="whitespace-nowrap">{formatoUSD(usd)}</span>
    </>
  );
}

function Indicador({ etiqueta, valor, detalle }: { etiqueta: string; valor: ReactNode; detalle?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg border bg-card p-4">
      <dt className="text-xs font-medium text-muted-foreground">{etiqueta}</dt>
      <dd className="text-2xl font-semibold tracking-tight break-words tabular-nums">{valor}</dd>
      {detalle ? <dd className="text-xs text-muted-foreground">{detalle}</dd> : null}
    </div>
  );
}

/** «Último respaldo» de la base (RF-49): fecha y hora y tamaño, o «Sin respaldos»; con más de 48 horas, el aviso */
function UltimoRespaldo({ respaldo }: { respaldo: NonNullable<DatosResumen["respaldo"]> }) {
  const { ultimo, atrasado } = respaldo;
  return (
    <div className="flex flex-col gap-3">
      <dl className="overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
          <dt className="text-sm text-muted-foreground">Último respaldo</dt>
          <dd className="min-w-0 font-semibold tabular-nums">
            {ultimo ? `${formatoFechaHora(ultimo.fecha)} · ${formatoTamano(ultimo.bytes)}` : "Sin respaldos"}
          </dd>
        </div>
      </dl>
      {atrasado ? (
        <Alerta tono="warning" role="status">
          Pasaron más de 48 horas sin un respaldo.
        </Alerta>
      ) : null}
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
            <Indicador etiqueta="Ingreso mensual recurrente" valor={dosMonedas(resumen.ingresoMensual, resumen.ingresoMensualUsd)} />
          </dl>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2">
            <div className="flex items-baseline justify-between gap-3 bg-card px-4 py-3">
              <dt className="text-sm text-muted-foreground">Altas de los últimos 30 días</dt>
              <dd className="font-semibold tabular-nums">{formatoNumero(resumen.altas30)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 bg-card px-4 py-3">
              <dt className="text-sm text-muted-foreground">Cobros del mes</dt>
              <dd className="font-semibold break-words tabular-nums">{dosMonedas(resumen.cobrosMes, resumen.cobrosMesUsd)}</dd>
            </div>
          </dl>
          {resumen.respaldo ? <UltimoRespaldo respaldo={resumen.respaldo} /> : null}
        </>
      )}
    </>
  );
}
