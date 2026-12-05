"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, CheckCheck, Loader2, RotateCw } from "lucide-react";

import type { Aviso } from "@/lib/tipos-estructura";
import { formatoFechaRelativa } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccion } from "@/components/estructura/compartido/use-accion";
import { useAbrirAviso } from "./use-abrir-aviso";

export interface CampanaAvisosProps {
  /** Avisos de la persona. La campana muestra los 5 más recientes. */
  avisos: Aviso[];
  /** Total de avisos sin leer. Si no viene, se cuenta desde `avisos`. */
  noLeidos?: number;
  /** Destino de "Ver todos". */
  hrefTodos: string;
  onMarcarTodo: () => Promise<void>;
  onLeer?: (id: string) => Promise<void>;
  cargando?: boolean;
  /** Mensaje si no se pudo cargar la lista. */
  error?: string | null;
  onReintentar?: () => Promise<void>;
  /** Fecha de referencia para "hace 2 horas". Por defecto, ahora. */
  ahora?: string;
  className?: string;
}

const MAXIMO_PANEL = 5;

export function CampanaAvisos({
  avisos,
  noLeidos,
  hrefTodos,
  onMarcarTodo,
  onLeer,
  cargando = false,
  error = null,
  onReintentar,
  ahora,
  className,
}: CampanaAvisosProps) {
  const [abierto, setAbierto] = useState(false);
  const tituloId = useId();
  const marcarTodo = useAccion(onMarcarTodo);
  const reintentar = useAccion(onReintentar ?? (async () => {}));
  const { abrir, pendienteId, error: errorAviso, esAccionable } = useAbrirAviso(onLeer, () => setAbierto(false));

  const totalNoLeidos = noLeidos ?? avisos.filter((a) => !a.leido).length;
  const contador = totalNoLeidos > 9 ? "9+" : String(totalNoLeidos);
  const ultimos = [...avisos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, MAXIMO_PANEL);

  return (
    <Popover
      open={abierto}
      onOpenChange={(valor) => {
        setAbierto(valor);
        if (!valor) marcarTodo.limpiarError();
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

      <PopoverContent align="end" aria-labelledby={tituloId} className="flex w-[min(22rem,calc(100vw-1rem))] flex-col p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
          <h2 id={tituloId} className="text-sm font-semibold">
            Avisos
          </h2>
          <Button
            variant="ghost"
            size="sm"
            className="-mr-2 text-muted-foreground hover:text-foreground"
            disabled={marcarTodo.pendiente || totalNoLeidos === 0 || cargando}
            onClick={() => marcarTodo.ejecutar()}
          >
            {marcarTodo.pendiente ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
            {marcarTodo.pendiente ? "Marcando…" : "Marcar todo como leído"}
          </Button>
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
                <Button variant="outline" size="sm" disabled={reintentar.pendiente} onClick={() => reintentar.ejecutar()}>
                  {reintentar.pendiente ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
                  {reintentar.pendiente ? "Reintentando…" : "Reintentar"}
                </Button>
              )}
              {reintentar.error && (
                <p role="alert" className="text-xs text-destructive">
                  {reintentar.error}
                </p>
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
                        aria-busy={pendiente}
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
