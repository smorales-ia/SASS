"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

export interface Columna<T> {
  id: string
  encabezado: string
  celda: (fila: T) => React.ReactNode
  /** La columna principal es el título de la tarjeta en móvil y el enlace de la fila. */
  principal?: boolean
  alinear?: "derecha"
  className?: string
  ocultarEnTarjeta?: boolean
}

interface Props<T> {
  etiqueta: string
  filas: T[]
  columnas: Columna<T>[]
  clave: (fila: T) => string
  hrefFila?: (fila: T) => string
  acciones?: (fila: T) => React.ReactNode
  etiquetaAcciones?: string
}

/**
 * Tabla en pantallas anchas y tarjetas apiladas en pantallas angostas.
 * Si hay hrefFila, la columna principal es un enlace real y toda la fila es clicable.
 */
export function TablaResponsiva<T>({ etiqueta, filas, columnas, clave, hrefFila, acciones, etiquetaAcciones = "Acciones" }: Props<T>) {
  const router = useRouter()
  const principal = columnas.find((c) => c.principal) ?? columnas[0]
  const resto = columnas.filter((c) => c !== principal && !c.ocultarEnTarjeta)

  function alClicFila(e: React.MouseEvent, href?: string) {
    if (!href) return
    const objetivo = e.target as HTMLElement
    if (objetivo.closest("a,button,[role=menuitem],input,label")) return
    router.push(href)
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border bg-card lg:block">
        <Table>
          <caption className="sr-only">{etiqueta}</caption>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {columnas.map((c) => (
                <TableHead
                  key={c.id}
                  className={cn("h-9 px-3 text-xs font-medium text-muted-foreground", c.alinear === "derecha" && "text-right")}
                >
                  {c.encabezado}
                </TableHead>
              ))}
              {acciones ? (
                <TableHead className="h-9 px-3 text-right text-xs font-medium text-muted-foreground">
                  <span className="sr-only">{etiquetaAcciones}</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila) => {
              const href = hrefFila?.(fila)
              return (
                <TableRow
                  key={clave(fila)}
                  onClick={(e) => alClicFila(e, href)}
                  className={cn(href && "cursor-pointer")}
                >
                  {columnas.map((c) => (
                    <TableCell
                      key={c.id}
                      className={cn("px-3 py-2.5 text-sm", c.alinear === "derecha" && "text-right tabular-nums", c.className)}
                    >
                      {c === principal && href ? (
                        <Link
                          href={href}
                          className="font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          {c.celda(fila)}
                        </Link>
                      ) : (
                        c.celda(fila)
                      )}
                    </TableCell>
                  ))}
                  {acciones ? <TableCell className="px-3 py-2 text-right">{acciones(fila)}</TableCell> : null}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <ul className="flex flex-col gap-3 lg:hidden" aria-label={etiqueta}>
        {filas.map((fila) => {
          const href = hrefFila?.(fila)
          return (
            <li
              key={clave(fila)}
              className={cn(
                "relative flex flex-col gap-3 rounded-lg border bg-card p-4",
                href && "transition-colors focus-within:ring-[3px] focus-within:ring-ring/50 hover:bg-muted/40",
              )}
            >
              <div className="min-w-0 font-medium break-words">
                {href ? (
                  <Link href={href} className="outline-none after:absolute after:inset-0 after:content-['']">
                    {principal.celda(fila)}
                  </Link>
                ) : (
                  principal.celda(fila)
                )}
              </div>
              {resto.length ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {resto.map((c) => (
                    <div key={c.id} className="flex min-w-0 flex-col gap-0.5">
                      <dt className="text-xs text-muted-foreground">{c.encabezado}</dt>
                      <dd className="min-w-0 break-words">{c.celda(fila)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {acciones ? <div className="relative z-10 flex flex-wrap gap-2 border-t pt-3">{acciones(fila)}</div> : null}
            </li>
          )
        })}
      </ul>
    </>
  )
}
