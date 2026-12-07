"use client";

import * as React from "react";
import { AlertCircle, Inbox, RotateCw } from "lucide-react";

import { Skeleton } from "../ui/skeleton";
import { BotonAccion } from "./piezas";
import { mensajeDeError, useAccion } from "./use-accion";

/** Lista cargando: filas de esqueleto y un estado anunciado a los lectores de pantalla. */
export function ListaCargando({ filas = 3, etiqueta }: { filas?: number; etiqueta: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{etiqueta}</span>
      {Array.from({ length: filas }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-md border p-4">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="hidden h-8 w-20 sm:block" />
        </div>
      ))}
    </div>
  );
}

/** Lista que no se pudo cargar: un título opcional, el error tal como viene y, si se puede, «Reintentar». */
export function ListaError({ mensaje, onReintentar, titulo }: { mensaje: string; onReintentar?: () => Promise<void>; titulo?: string }) {
  const { pendiente, error, ejecutar } = useAccion<void>(onReintentar ?? (async () => {}));
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-md border border-dashed border-destructive/40 px-4 py-8 text-center">
      <AlertCircle className="size-6 text-destructive" aria-hidden="true" />
      {titulo ? <p className="text-sm font-semibold">{titulo}</p> : null}
      <p className="max-w-sm text-sm leading-relaxed text-pretty">{error ?? mensaje}</p>
      {onReintentar ? (
        <BotonAccion
          variant="outline"
          size="sm"
          className="h-8 w-auto"
          pendiente={pendiente}
          textoPendiente="Reintentando…"
          onClick={() => ejecutar()}
        >
          <RotateCw aria-hidden="true" />
          Reintentar
        </BotonAccion>
      ) : null}
    </div>
  );
}

/** Lista sin elementos; `children`, opcional, va debajo del texto (por ejemplo, un botón para quitar un filtro). */
export function ListaVacia({ titulo, texto, children }: { titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-dashed px-4 py-8 text-center">
      <Inbox className="size-6 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">{titulo}</p>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">{texto}</p>
      {children}
    </div>
  );
}

export type EstadoCarga<T> = { tipo: "cargando" } | { tipo: "error"; mensaje: string } | { tipo: "listo"; datos: T };

/**
 * Carga datos una sola vez por montaje (también bajo `<StrictMode>`) y expone su estado. `recargar` vuelve a pedirlos
 * sin pasar por «cargando»: lo que se ve se mantiene hasta que llega la respuesta o el error.
 */
export function useCarga<T>(cargar: () => Promise<T>) {
  const [estado, setEstado] = React.useState<EstadoCarga<T>>({ tipo: "cargando" });
  const iniciada = React.useRef(false);
  const cargarRef = React.useRef(cargar);
  cargarRef.current = cargar;

  const recargar = React.useCallback(async () => {
    try {
      const datos = await cargarRef.current();
      setEstado({ tipo: "listo", datos });
    } catch (e) {
      setEstado({ tipo: "error", mensaje: mensajeDeError(e) });
    }
  }, []);

  React.useEffect(() => {
    if (iniciada.current) return;
    iniciada.current = true;
    void recargar();
  }, [recargar]);

  /** Cambia los datos ya cargados (tras guardar algo) sin volver a pedirlos. */
  const actualizar = React.useCallback((cambio: (datos: T) => T) => {
    setEstado((e) => (e.tipo === "listo" ? { tipo: "listo", datos: cambio(e.datos) } : e));
  }, []);

  return { estado, recargar, actualizar };
}
