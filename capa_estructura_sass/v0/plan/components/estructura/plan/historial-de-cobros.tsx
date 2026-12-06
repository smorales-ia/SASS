"use client"

import { useState } from "react"
import { Download, Loader2, Receipt } from "lucide-react"

import type { Cobro } from "@/lib/tipos-estructura"
import { formatoCLP, formatoFecha } from "@/lib/formato"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { MensajeError } from "@/components/estructura/comun/alerta"
import { EstadoError, EstadoVacio } from "@/components/estructura/comun/estados-lista"
import { claseEstadoCobro, etiquetaEstadoCobro } from "@/components/estructura/plan/etiquetas"

export interface HistorialDeCobrosProps {
  cobros: Cobro[]
  cargando?: boolean
  error?: string | null
  onReintentar?: () => Promise<void>
  onDescargarFactura: (cobro: Cobro) => Promise<void>
}

function useDescargas(onDescargarFactura: (cobro: Cobro) => Promise<void>) {
  const [pendientes, setPendientes] = useState<Record<string, boolean>>({})
  const [errores, setErrores] = useState<Record<string, string | undefined>>({})

  async function descargar(cobro: Cobro) {
    setPendientes((p) => ({ ...p, [cobro.id]: true }))
    setErrores((e) => ({ ...e, [cobro.id]: undefined }))
    try {
      await onDescargarFactura(cobro)
    } catch (e) {
      const mensaje =
        e instanceof Error && e.message
          ? e.message
          : "No pudimos descargar la factura. Revisa tu conexión e intenta de nuevo."
      setErrores((prev) => ({ ...prev, [cobro.id]: mensaje }))
    } finally {
      setPendientes((p) => ({ ...p, [cobro.id]: false }))
    }
  }

  return { pendientes, errores, descargar }
}

function BotonFactura({
  cobro,
  pendiente,
  onDescargar,
}: {
  cobro: Cobro
  pendiente: boolean
  onDescargar: (cobro: Cobro) => void
}) {
  if (!cobro.tieneFactura) return <span className="text-sm text-muted-foreground">Sin factura</span>
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pendiente}
      aria-busy={pendiente || undefined}
      aria-label={pendiente ? undefined : `Descargar factura folio ${cobro.folio ?? ""} de ${cobro.periodo}`}
      onClick={() => onDescargar(cobro)}
    >
      {pendiente ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          Descargando…
        </>
      ) : (
        <>
          <Download aria-hidden="true" />
          Descargar factura
        </>
      )}
    </Button>
  )
}

function Folio({ folio }: { folio?: string }) {
  return folio ? (
    <span className="tabular-nums">{folio}</span>
  ) : (
    <span className="text-muted-foreground">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Sin folio</span>
    </span>
  )
}

export function HistorialDeCobros({
  cobros,
  cargando,
  error,
  onReintentar,
  onDescargarFactura,
}: HistorialDeCobrosProps) {
  const { pendientes, errores, descargar } = useDescargas(onDescargarFactura)

  return (
    <section aria-labelledby="cobros-titulo" className="flex flex-col gap-4">
      <h2 id="cobros-titulo" className="text-base font-semibold">
        Historial de cobros
      </h2>

      {cargando ? (
        <div role="status" aria-label="Cargando cobros" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="hidden h-4 w-28 sm:block" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cobros.length === 0 ? (
        <EstadoVacio
          icono={Receipt}
          titulo="Aún no hay cobros"
          texto="Cuando contrates un plan, aquí verás cada cobro y podrás descargar sus facturas."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
            <table className="w-full text-sm">
              <caption className="sr-only">Cobros de tu plan, del más reciente al más antiguo</caption>
              <thead className="bg-muted text-left text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Fecha</th>
                  <th scope="col" className="px-4 py-3 font-medium">Período</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Monto</th>
                  <th scope="col" className="px-4 py-3 font-medium">Estado</th>
                  <th scope="col" className="px-4 py-3 font-medium">Folio</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    <span className="sr-only">Factura</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cobros.map((cobro) => (
                  <tr key={cobro.id} className="align-middle">
                    <td className="px-4 py-3 whitespace-nowrap">{formatoFecha(cobro.fecha)}</td>
                    <td className="px-4 py-3">{cobro.periodo}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatoCLP(cobro.monto)}</td>
                    <td className="px-4 py-3">
                      <Badge className={claseEstadoCobro[cobro.estado]}>{etiquetaEstadoCobro[cobro.estado]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Folio folio={cobro.folio} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-col items-end gap-2">
                        <BotonFactura cobro={cobro} pendiente={Boolean(pendientes[cobro.id])} onDescargar={descargar} />
                        <MensajeError mensaje={errores[cobro.id]} className="max-w-xs text-left" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 md:hidden" aria-label="Cobros de tu plan">
            {cobros.map((cobro) => (
              <li key={cobro.id} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium">{cobro.periodo}</span>
                    <span className="text-sm text-muted-foreground">{formatoFecha(cobro.fecha)}</span>
                  </div>
                  <Badge className={claseEstadoCobro[cobro.estado]}>{etiquetaEstadoCobro[cobro.estado]}</Badge>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex flex-col">
                    <dt className="text-muted-foreground">Monto</dt>
                    <dd className="tabular-nums">{formatoCLP(cobro.monto)}</dd>
                  </div>
                  <div className="flex flex-col">
                    <dt className="text-muted-foreground">Folio</dt>
                    <dd>
                      <Folio folio={cobro.folio} />
                    </dd>
                  </div>
                </dl>
                {cobro.tieneFactura && (
                  <div className="flex flex-col gap-2 [&>button]:w-full">
                    <BotonFactura cobro={cobro} pendiente={Boolean(pendientes[cobro.id])} onDescargar={descargar} />
                    <MensajeError mensaje={errores[cobro.id]} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
