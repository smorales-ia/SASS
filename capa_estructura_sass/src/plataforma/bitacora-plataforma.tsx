"use client";

/**
 * Bitácora de la plataforma (RF-16, RN-04, desde `v0/plataforma`): lo que hacen los operadores, con su motivo, agrupado
 * por día en la hora de Chile y con búsqueda por texto.
 */
import * as React from "react";
import { Search } from "lucide-react";
import type { FilaBitacoraPlataforma } from "@capabase/core/client";

import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { claveDia, formatoFechaLarga, formatoHora } from "../lib/formato";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { EncabezadoSeccion } from "./comunes";
import { filtrarBitacora } from "./secciones";

export interface BitacoraPlataformaProps {
  entradas: FilaBitacoraPlataforma[];
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

export function BitacoraPlataforma({ entradas, cargando, error, onReintentar }: BitacoraPlataformaProps) {
  const [busqueda, setBusqueda] = React.useState("");

  const grupos = React.useMemo(() => {
    const filtradas = filtrarBitacora([...entradas].sort((a, b) => b.fecha.localeCompare(a.fecha)), busqueda);
    const mapa = new Map<string, FilaBitacoraPlataforma[]>();
    for (const e of filtradas) {
      const dia = claveDia(e.fecha);
      mapa.set(dia, [...(mapa.get(dia) ?? []), e]);
    }
    return [...mapa.entries()];
  }, [entradas, busqueda]);

  return (
    <>
      <EncabezadoSeccion titulo="Bitácora" descripcion="Todo lo que hacen los operadores queda registrado aquí, con su motivo." />
      <div role="search" className="flex flex-col gap-1.5 sm:max-w-sm">
        <Label htmlFor="bitacora-buscar">Buscar</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="bitacora-buscar"
            type="search"
            placeholder="Operador, acción, detalle o motivo"
            className="bg-card pl-9"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <ListaCargando etiqueta="Cargando bitácora…" />
      ) : entradas.length === 0 ? (
        <ListaVacia titulo="La bitácora está vacía" texto="Las acciones de los operadores aparecerán aquí." />
      ) : grupos.length === 0 ? (
        <ListaVacia titulo="Ningún registro coincide con la búsqueda" texto="Prueba con otro texto." />
      ) : (
        <div className="flex flex-col gap-6">
          {grupos.map(([dia, lista]) => (
            <section key={dia} aria-labelledby={`dia-${dia}`} className="flex flex-col gap-2">
              <h2 id={`dia-${dia}`} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {formatoFechaLarga(dia)}
              </h2>
              <ol className="flex flex-col divide-y rounded-lg border bg-card">
                {lista.map((e) => (
                  <li key={e.id} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[4rem_1fr] sm:gap-4">
                    <time dateTime={e.fecha} className="text-xs text-muted-foreground tabular-nums sm:pt-0.5">
                      {formatoHora(e.fecha)}
                    </time>
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="break-words text-pretty">
                        <span className="font-medium">{e.operador || "Operador sin nombre"}</span> · {e.accion}
                      </p>
                      {e.detalle ? <p className="leading-relaxed break-words text-muted-foreground">{e.detalle}</p> : null}
                      {e.motivo ? (
                        <p className="leading-relaxed break-words">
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
  );
}
