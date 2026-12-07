"use client";

/**
 * Tabla en pantallas anchas y tarjetas apiladas en pantallas angostas (desde `v0/plataforma`), con un solo marcado: en
 * móvil cada fila se dibuja como tarjeta y cada celda muestra su encabezado. Así cada enlace y cada botón existen una
 * vez (los lectores de pantalla no los oyen dos veces).
 */
import * as React from "react";
import Link from "next/link";

import { cn } from "../lib/utils";

export interface Columna<T> {
  id: string;
  encabezado: string;
  celda: (fila: T) => React.ReactNode;
  /** La columna principal es el título de la tarjeta en móvil y el enlace de la fila. */
  principal?: boolean;
  alinear?: "derecha";
  className?: string;
}

interface Props<T> {
  etiqueta: string;
  filas: T[];
  columnas: Columna<T>[];
  clave: (fila: T) => string;
  hrefFila?: (fila: T) => string;
  acciones?: (fila: T) => React.ReactNode;
  etiquetaAcciones?: string;
}

export function TablaResponsiva<T>({ etiqueta, filas, columnas, clave, hrefFila, acciones, etiquetaAcciones = "Acciones" }: Props<T>) {
  const principal = columnas.find((c) => c.principal) ?? columnas[0];

  return (
    <div className="lg:overflow-x-auto lg:rounded-lg lg:border lg:bg-card">
      <table className="block w-full text-sm lg:table">
        <caption className="sr-only">{etiqueta}</caption>
        <thead className="sr-only lg:not-sr-only lg:table-header-group">
          <tr className="border-b bg-muted/50">
            {columnas.map((c) => (
              <th
                key={c.id}
                scope="col"
                className={cn("h-9 px-3 text-left text-xs font-medium whitespace-nowrap text-muted-foreground", c.alinear === "derecha" && "text-right")}
              >
                {c.encabezado}
              </th>
            ))}
            {acciones ? (
              <th scope="col" className="h-9 px-3 text-right text-xs font-medium text-muted-foreground">
                <span className="sr-only">{etiquetaAcciones}</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody className="flex flex-col gap-3 lg:table-row-group">
          {filas.map((fila) => {
            const href = hrefFila?.(fila);
            return (
              <tr
                key={clave(fila)}
                className="flex flex-col gap-2 rounded-lg border bg-card p-4 lg:table-row lg:rounded-none lg:border-0 lg:border-b lg:p-0 lg:last:border-b-0 lg:hover:bg-muted/40"
              >
                {columnas.map((c) => {
                  const esPrincipal = c === principal;
                  return (
                    <td
                      key={c.id}
                      data-encabezado={esPrincipal ? undefined : c.encabezado}
                      className={cn(
                        "flex min-w-0 flex-col gap-0.5 break-words lg:table-cell lg:px-3 lg:py-2.5 lg:align-middle",
                        !esPrincipal && "before:text-xs before:text-muted-foreground before:content-[attr(data-encabezado)] lg:before:content-none",
                        esPrincipal && "font-medium",
                        c.alinear === "derecha" && "lg:text-right lg:tabular-nums",
                        c.className,
                      )}
                    >
                      {esPrincipal && href ? (
                        <Link
                          href={href}
                          className="font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          {c.celda(fila)}
                        </Link>
                      ) : (
                        c.celda(fila)
                      )}
                    </td>
                  );
                })}
                {acciones ? (
                  <td className="flex flex-wrap gap-2 border-t pt-3 lg:table-cell lg:border-t-0 lg:px-3 lg:py-2 lg:text-right">{acciones(fila)}</td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
