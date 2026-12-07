"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, CheckCheck, Loader2, RotateCw } from "lucide-react";

import { cn } from "../lib/utils";
import { formatoFechaRelativa } from "../lib/formato";
import { Button, buttonVariants } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Skeleton } from "../ui/skeleton";
import { BotonAccion } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import type { Aviso } from "./aviso-de-api";
import { useAbrirAviso } from "./use-abrir-aviso";

export interface CampanaAvisosProps {
  /** Avisos de la persona. La campana muestra los 5 más recientes. */
  avisos: Aviso[];
  /** Total de avisos sin leer (el `unread` del núcleo). Si no viene, se cuenta desde `avisos`. */
  noLeidos?: number;
  /** Destino de «Ver todos». */
  hrefTodos: string;
  onMarcarTodo: () => Promise<void>;
  onLeer?: (id: string) => Promise<void>;
  /** Corre cada vez que se abre el panel (para volver a pedir los avisos). */
  onAbrirPanel?: () => void;
  cargando?: boolean;
  /** Mensaje si no se pudo cargar la lista. */
  error?: string | null;
  onReintentar?: () => Promise<void>;
  /** Fecha de referencia para «hace 2 horas». Por defecto, ahora. */
  ahora?: string;
  className?: string;
}

const MAXIMO_PANEL = 5;

/** Campana de la barra con su contador y la lista breve de avisos (RF-40, adaptada de `v0/avisos`). */
export function CampanaAvisos({
  avisos,
  noLeidos,
  hrefTodos,
  onMarcarTodo,
  onLeer,
  onAbrirPanel,
  cargando = false,
  error = null,
  onReintentar,
  ahora,
  className,
}: CampanaAvisosProps) {
  const [abierto, setAbierto] = useState(false);
  const tituloId = useId();
  const marcarTodo = useAccion<void>(onMarcarTodo);
  const reintentar = useAccion<void>(onReintentar ?? (async () => {}));
  const { abrir, pendienteId, error: errorAviso, esAccionable } = useAbrirAviso(onLeer);

  const totalNoLeidos = noLeidos ?? avisos.filter((a) => !a.leido).length;
  const contador = totalNoLeidos > 9 ? "9+" : String(totalNoLeidos);
  const ultimos = [...avisos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, MAXIMO_PANEL);

  return (
    <Popover
      open={abierto}
      onOpenChange={(valor) => {
        setAbierto(valor);
        if (valor) onAbrirPanel?.();
        else marcarTodo.setError(null);
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className={cn("relative", className)} aria-label={`Avisos, ${totalNoLeidos} sin leer`}>
          <Bell className="size-5" aria-hidden="true" />
          {totalNoLeidos > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] leading-none font-semibold text-primary-foreground ring-2 ring-background tabular-nums"
            >
              {contador}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" aria-labelledby={tituloId} className="w-[min(22rem,calc(100vw-1rem))] gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
          <h2 id={tituloId} className="text-sm font-semibold">
            Avisos
          </h2>
          <BotonAccion
            variant="ghost"
            size="sm"
            className="-mr-2 h-8 w-auto text-muted-foreground hover:text-foreground"
            pendiente={marcarTodo.pendiente}
            textoPendiente="Marcando…"
            disabled={totalNoLeidos === 0 || cargando}
            onClick={() => marcarTodo.ejecutar()}
          >
            <CheckCheck aria-hidden="true" />
            Marcar todo como leído
          </BotonAccion>
        </div>

        {marcarTodo.error && (
          <p role="alert" className="border-b bg-destructive/5 px-4 py-2 text-xs leading-relaxed text-destructive">
            {marcarTodo.error}
          </p>
        )}

        <div className="max-h-[min(24rem,60vh)] overflow-y-auto">
          {cargando ? (
            <ul aria-label="Cargando avisos" aria-busy="true" className="divide-y">
              {Array.from({ length: 3 }).map((_, i) => (
                <li key={i} className="flex flex-col gap-2 px-4 py-3">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-16" />
                </li>
              ))}
            </ul>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
              <p role="alert" className="text-sm leading-relaxed text-muted-foreground">
                {error}
              </p>
              {onReintentar && (
                <BotonAccion
                  variant="outline"
                  size="sm"
                  className="h-8 w-auto"
                  pendiente={reintentar.pendiente}
                  textoPendiente="Reintentando…"
                  onClick={() => reintentar.ejecutar()}
                >
                  <RotateCw aria-hidden="true" />
                  Reintentar
                </BotonAccion>
              )}
            </div>
          ) : ultimos.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <BellOff className="size-5 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm font-medium">No tienes avisos</p>
              <p className="text-xs leading-relaxed text-muted-foreground">Aquí verás cuando termine un trabajo o cambie algo en tu empresa.</p>
            </div>
          ) : (
            <ul className="divide-y">
              {ultimos.map((aviso) => {
                const pendiente = pendienteId === aviso.id;
                const contenido = (
                  <>
                    <span className="mt-1.5 flex size-2 shrink-0 items-center justify-center" aria-hidden="true">
                      {pendiente ? (
                        <Loader2 className="size-3 animate-spin text-muted-foreground" />
                      ) : (
                        !aviso.leido && <span className="size-2 rounded-full bg-primary" />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className={cn("truncate text-sm", aviso.leido ? "text-foreground" : "font-semibold")}>
                        {aviso.titulo}
                        {!aviso.leido && <span className="sr-only"> (sin leer)</span>}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">{aviso.texto}</span>
                      <time dateTime={aviso.fecha} suppressHydrationWarning className="text-xs text-muted-foreground">
                        {formatoFechaRelativa(aviso.fecha, ahora)}
                      </time>
                    </span>
                  </>
                );
                return (
                  <li key={aviso.id}>
                    {esAccionable(aviso) ? (
                      <button
                        type="button"
                        onClick={() => abrir(aviso)}
                        disabled={pendiente}
                        aria-busy={pendiente || undefined}
                        className="flex w-full gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-70"
                      >
                        {contenido}
                      </button>
                    ) : (
                      <div className="flex gap-3 px-4 py-3">{contenido}</div>
                    )}
                    {errorAviso?.id === aviso.id && (
                      <p role="alert" className="px-4 pb-3 pl-9 text-xs leading-relaxed text-destructive">
                        {errorAviso.mensaje}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t p-1.5">
          <Link href={hrefTodos} onClick={() => setAbierto(false)} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-full")}>
            Ver todos
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
