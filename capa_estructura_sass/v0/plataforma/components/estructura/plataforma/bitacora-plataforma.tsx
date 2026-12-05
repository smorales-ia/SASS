"use client"

import * as React from "react"
import { ScrollText, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatoFecha } from "@/lib/formato"
import type { EntradaBitacoraPlataforma, EstadoLista } from "@/lib/tipos-plataforma"
import { EncabezadoSeccion } from "./comunes"
import { EsqueletoLista, EstadoError, EstadoVacio } from "./estados-lista"

export interface BitacoraPlataformaProps extends EstadoLista {
  entradas: EntradaBitacoraPlataforma[]
}

const horaCL = new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit", timeZone: "America/Santiago" })
const diaCL = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" })

export function BitacoraPlataforma({ entradas, cargando, error, onReintentar }: BitacoraPlataformaProps) {
  const [busqueda, setBusqueda] = React.useState("")

  const grupos = React.useMemo(() => {
    const q = busqueda.trim().toLocaleLowerCase("es-CL")
    const filtradas = [...entradas]
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .filter((e) => !q || [e.quien, e.accion, e.detalle, e.empresa, e.motivo].some((t) => t?.toLocaleLowerCase("es-CL").includes(q)))
    const mapa = new Map<string, EntradaBitacoraPlataforma[]>()
    for (const e of filtradas) {
      const dia = diaCL.format(new Date(e.fecha))
      mapa.set(dia, [...(mapa.get(dia) ?? []), e])
    }
    return [...mapa.entries()]
  }, [entradas, busqueda])

  return (
    <>
      <EncabezadoSeccion titulo="Bitácora" descripcion="Todo lo que hacen los operadores queda registrado aquí, con su motivo." />
      <div role="search" className="flex flex-col gap-1.5 sm:max-w-sm">
        <Label htmlFor="bitacora-buscar">Buscar</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input id="bitacora-buscar" type="search" placeholder="Operador, acción o empresa" className="bg-card pl-9" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
      </div>

      {error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <EsqueletoLista columnas={4} />
      ) : entradas.length === 0 ? (
        <EstadoVacio icono={ScrollText} titulo="La bitácora está vacía" texto="Las acciones de los operadores aparecerán aquí." />
      ) : grupos.length === 0 ? (
        <EstadoVacio icono={Search} titulo="Ningún registro coincide con la búsqueda" />
      ) : (
        <div className="flex flex-col gap-6">
          {grupos.map(([dia, lista]) => (
            <section key={dia} aria-labelledby={`dia-${dia}`} className="flex flex-col gap-2">
              <h2 id={`dia-${dia}`} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {formatoFecha(dia)}
              </h2>
              <ol className="flex flex-col divide-y rounded-lg border bg-card">
                {lista.map((e) => (
                  <li key={e.id} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[4rem_1fr] sm:gap-4">
                    <time dateTime={e.fecha} className="text-xs text-muted-foreground tabular-nums sm:pt-0.5">
                      {horaCL.format(new Date(e.fecha))}
                    </time>
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="text-pretty">
                        <span className="font-medium">{e.quien}</span> · {e.accion}
                        {e.empresa ? (
                          <>
                            {" "}
                            · <span className="font-medium">{e.empresa}</span>
                          </>
                        ) : null}
                      </p>
                      <p className="leading-relaxed text-muted-foreground">{e.detalle}</p>
                      {e.motivo ? (
                        <p className="leading-relaxed">
                          <span className="text-muted-foreground">Motivo: </span>
                          {e.motivo}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
