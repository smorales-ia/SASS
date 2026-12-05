"use client"

import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { formatoCLP, formatoFecha } from "@/lib/formato"
import type { ResumenPlataforma as DatosResumen } from "@/lib/tipos-estructura"
import type { EstadoLista, PagoPendiente, PruebaPorTerminar } from "@/lib/tipos-plataforma"
import { EncabezadoSeccion } from "./comunes"
import { EstadoError } from "./estados-lista"

export interface ResumenPlataformaProps extends EstadoLista {
  resumen?: DatosResumen
  pruebasPorTerminar: PruebaPorTerminar[]
  pagosPendientes: PagoPendiente[]
  hrefEmpresa: (id: string) => string
  hrefEmpresas: string
  hrefCobros: string
}

function Indicador({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border bg-card p-4">
      <dt className="text-xs font-medium text-muted-foreground">{etiqueta}</dt>
      <dd className="text-2xl font-semibold tracking-tight tabular-nums">{valor}</dd>
      {detalle ? <dd className="text-xs text-muted-foreground">{detalle}</dd> : null}
    </div>
  )
}

function ListaCorta({
  titulo,
  vacio,
  href,
  hrefEtiqueta,
  children,
  cantidad,
}: {
  titulo: string
  vacio: string
  href: string
  hrefEtiqueta: string
  children: React.ReactNode
  cantidad: number
}) {
  const id = titulo.toLowerCase().replace(/\s+/g, "-")
  return (
    <section aria-labelledby={id} className="flex flex-col rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h2 id={id} className="text-sm font-semibold">
          {titulo}
        </h2>
        <Link href={href} className="text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
          {hrefEtiqueta}
        </Link>
      </div>
      {cantidad === 0 ? <p className="px-4 py-8 text-center text-sm text-muted-foreground">{vacio}</p> : <ul className="divide-y">{children}</ul>}
    </section>
  )
}

function FilaEnlace({ href, titulo, detalle, extremo }: { href: string; titulo: string; detalle: string; extremo: string }) {
  return (
    <li className="relative flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted/40 focus-within:bg-muted/40">
      <div className="min-w-0">
        <Link href={href} className="block truncate font-medium outline-none after:absolute after:inset-0 focus-visible:underline">
          {titulo}
        </Link>
        <p className="truncate text-xs text-muted-foreground">{detalle}</p>
      </div>
      <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">{extremo}</span>
    </li>
  )
}

export function ResumenPlataforma({
  resumen,
  pruebasPorTerminar,
  pagosPendientes,
  hrefEmpresa,
  hrefEmpresas,
  hrefCobros,
  cargando,
  error,
  onReintentar,
}: ResumenPlataformaProps) {
  return (
    <>
      <EncabezadoSeccion titulo="Resumen" descripcion="Estado de las empresas y de los cobros de este mes." />
      {error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cargando || !resumen ? (
        <div className="flex flex-col gap-6" aria-busy="true">
          <span className="sr-only">Cargando resumen…</span>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg bg-muted" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-56 rounded-lg bg-muted" />
            <Skeleton className="h-56 rounded-lg bg-muted" />
          </div>
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Indicador etiqueta="Empresas activas" valor={resumen.porEstado.activa.toLocaleString("es-CL")} detalle={`${resumen.porEstado.suspendida} suspendidas`} />
            <Indicador etiqueta="En prueba" valor={resumen.porEstado.prueba.toLocaleString("es-CL")} />
            <Indicador etiqueta="Con pago pendiente" valor={resumen.porEstado.pago_pendiente.toLocaleString("es-CL")} />
            <Indicador etiqueta="Ingreso mensual recurrente" valor={formatoCLP(resumen.ingresoMensual)} />
          </dl>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2">
            <div className="flex items-baseline justify-between gap-3 bg-card px-4 py-3">
              <dt className="text-sm text-muted-foreground">Altas de los últimos 30 días</dt>
              <dd className="font-semibold tabular-nums">{resumen.altas30.toLocaleString("es-CL")}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 bg-card px-4 py-3">
              <dt className="text-sm text-muted-foreground">Cobros del mes</dt>
              <dd className="font-semibold tabular-nums">{formatoCLP(resumen.cobrosMes)}</dd>
            </div>
          </dl>
          <div className="grid gap-4 lg:grid-cols-2">
            <ListaCorta titulo="Pruebas que terminan esta semana" vacio="Ninguna prueba termina esta semana." href={hrefEmpresas} hrefEtiqueta="Ver empresas" cantidad={pruebasPorTerminar.length}>
              {pruebasPorTerminar.map((p) => (
                <FilaEnlace key={p.empresaId} href={hrefEmpresa(p.empresaId)} titulo={p.empresa} detalle={`Plan ${p.plan}`} extremo={`Termina el ${formatoFecha(p.termina)}`} />
              ))}
            </ListaCorta>
            <ListaCorta titulo="Pagos pendientes" vacio="No hay pagos pendientes." href={hrefCobros} hrefEtiqueta="Ver cobros" cantidad={pagosPendientes.length}>
              {pagosPendientes.map((p) => (
                <FilaEnlace
                  key={p.empresaId}
                  href={hrefEmpresa(p.empresaId)}
                  titulo={p.empresa}
                  detalle={p.ultimoError ?? `Pendiente desde el ${formatoFecha(p.desde)}`}
                  extremo={formatoCLP(p.monto)}
                />
              ))}
            </ListaCorta>
          </div>
        </>
      )}
    </>
  )
}
