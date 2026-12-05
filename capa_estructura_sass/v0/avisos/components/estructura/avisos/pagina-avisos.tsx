"use client";

import { useState } from "react";
import { ToggleGroup } from "radix-ui";
import { BellOff, CheckCheck, ChevronRight, Inbox, Loader2, RotateCw, TriangleAlert } from "lucide-react";

import type { Aviso } from "@/lib/tipos-estructura";
import { claveDia, etiquetaDia, formatoFechaRelativa, formatoHora } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccion } from "@/components/estructura/compartido/use-accion";
import { useAbrirAviso } from "./use-abrir-aviso";

type Filtro = "todos" | "sin_leer";

export interface PaginaAvisosProps {
  avisos: Aviso[];
  onLeer: (id: string) => Promise<void>;
  onMarcarTodo?: () => Promise<void>;
  cargando?: boolean;
  /** Mensaje si no se pudo cargar la lista. */
  error?: string | null;
  onReintentar?: () => Promise<void>;
  filtroInicial?: Filtro;
  /** Fecha de referencia para "Hoy", "Ayer" y "hace 2 horas". Por defecto, ahora. */
  ahora?: string;
}

export function PaginaAvisos({
  avisos,
  onLeer,
  onMarcarTodo,
  cargando = false,
  error = null,
  onReintentar,
  filtroInicial = "todos",
  ahora,
}: PaginaAvisosProps) {
  const [filtro, setFiltro] = useState<Filtro>(filtroInicial);
  const marcarTodo = useAccion(onMarcarTodo ?? (async () => {}));
  const reintentar = useAccion(onReintentar ?? (async () => {}));
  const { abrir, pendienteId, error: errorAviso, esAccionable } = useAbrirAviso(onLeer);

  const totalNoLeidos = avisos.filter((a) => !a.leido).length;
  const visibles = [...avisos]
    .filter((a) => filtro === "todos" || !a.leido)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const grupos = agruparPorDia(visibles, ahora);
  const claveHoy = claveDia(ahora ?? new Date());

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-balance">Avisos</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {cargando
              ? "Cargando tus avisos…"
              : totalNoLeidos === 0
                ? "Estás al día."
                : totalNoLeidos === 1
                  ? "Tienes 1 aviso sin leer."
                  : `Tienes ${totalNoLeidos} avisos sin leer.`}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <ToggleGroup.Root
            type="single"
            value={filtro}
            onValueChange={(valor) => valor && setFiltro(valor as Filtro)}
            aria-label="Filtrar avisos"
            className="inline-flex w-full rounded-lg bg-muted p-1 sm:w-auto"
          >
            {(
              [
                { valor: "todos", etiqueta: "Todos" },
                { valor: "sin_leer", etiqueta: `Sin leer${totalNoLeidos ? ` (${totalNoLeidos})` : ""}` },
              ] as const
            ).map((opcion) => (
              <ToggleGroup.Item
                key={opcion.valor}
                value={opcion.valor}
                className="flex-1 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm sm:flex-none"
              >
                {opcion.etiqueta}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>

          {onMarcarTodo && (
            <Button
              variant="outline"
              size="sm"
              className="self-start sm:self-auto"
              disabled={marcarTodo.pendiente || totalNoLeidos === 0 || cargando}
              onClick={() => marcarTodo.ejecutar()}
            >
              {marcarTodo.pendiente ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
              {marcarTodo.pendiente ? "Marcando…" : "Marcar todo como leído"}
            </Button>
          )}
        </div>
        {marcarTodo.error && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm leading-relaxed text-destructive">
            {marcarTodo.error}
          </p>
        )}
      </header>

      {cargando ? (
        <EsqueletoAvisos />
      ) : error ? (
        <EstadoMensaje icono={<TriangleAlert className="size-5 text-destructive" aria-hidden="true" />} titulo="No pudimos cargar tus avisos" texto={error} rol="alert">
          {onReintentar && (
            <>
              <Button variant="outline" size="sm" disabled={reintentar.pendiente} onClick={() => reintentar.ejecutar()}>
                {reintentar.pendiente ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
                {reintentar.pendiente ? "Reintentando…" : "Reintentar"}
              </Button>
              {reintentar.error && (
                <p role="alert" className="text-sm text-destructive">
                  {reintentar.error}
                </p>
              )}
            </>
          )}
        </EstadoMensaje>
      ) : avisos.length === 0 ? (
        <EstadoMensaje
          icono={<BellOff className="size-5 text-muted-foreground" aria-hidden="true" />}
          titulo="No tienes avisos"
          texto="Aquí verás cuando termine un trabajo, se una un miembro o cambie algo en tu cuenta."
        />
      ) : visibles.length === 0 ? (
        <EstadoMensaje icono={<Inbox className="size-5 text-muted-foreground" aria-hidden="true" />} titulo="No tienes avisos sin leer" texto="Ya revisaste todo. Puedes ver los avisos anteriores en Todos.">
          <Button variant="outline" size="sm" onClick={() => setFiltro("todos")}>
            Ver todos
          </Button>
        </EstadoMensaje>
      ) : (
        <div className="flex flex-col gap-6">
          {grupos.map((grupo) => (
            <section key={grupo.clave} aria-labelledby={`dia-${grupo.clave}`} className="flex flex-col gap-2">
              <h2 id={`dia-${grupo.clave}`} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase" suppressHydrationWarning>
                {grupo.etiqueta}
              </h2>
              <ul className="divide-y overflow-hidden rounded-lg border bg-card">
                {grupo.avisos.map((aviso) => {
                  const pendiente = pendienteId === aviso.id;
                  const esHoy = grupo.clave === claveHoy;
                  const contenido = (
                    <>
                      <span className="mt-1.5 flex size-2 shrink-0 items-center justify-center" aria-hidden="true">
                        {pendiente ? (
                          <Loader2 className="size-3 animate-spin text-muted-foreground" />
                        ) : (
                          !aviso.leido && <span className="size-2 rounded-full bg-primary" />
                        )}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                          <span className={cn("text-sm text-pretty", aviso.leido ? "font-medium" : "font-semibold")}>
                            {aviso.titulo}
                            {!aviso.leido && <span className="sr-only"> (sin leer)</span>}
                          </span>
                          <time dateTime={aviso.fecha} suppressHydrationWarning className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            {esHoy ? formatoFechaRelativa(aviso.fecha, ahora) : formatoHora(aviso.fecha)}
                          </time>
                        </span>
                        <span className="text-sm leading-relaxed text-pretty text-muted-foreground">{aviso.texto}</span>
                      </span>
                      {aviso.href && <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                    </>
                  );
                  return (
                    <li key={aviso.id} className={cn(!aviso.leido && "bg-primary/[0.03]")}>
                      {esAccionable(aviso) ? (
                        <button
                          type="button"
                          onClick={() => abrir(aviso)}
                          disabled={pendiente}
                          aria-busy={pendiente}
                          className="flex w-full gap-3 px-4 py-3.5 text-left transition-colors outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-70"
                        >
                          {contenido}
                        </button>
                      ) : (
                        <div className="flex gap-3 px-4 py-3.5">{contenido}</div>
                      )}
                      {errorAviso?.id === aviso.id && (
                        <p role="alert" className="px-4 pb-3.5 pl-9 text-sm leading-relaxed text-destructive">
                          {errorAviso.mensaje}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function agruparPorDia(avisos: Aviso[], ahora?: string) {
  const grupos: { clave: string; etiqueta: string; avisos: Aviso[] }[] = [];
  for (const aviso of avisos) {
    const clave = claveDia(aviso.fecha);
    let grupo = grupos.find((g) => g.clave === clave);
    if (!grupo) {
      grupo = { clave, etiqueta: etiquetaDia(aviso.fecha, ahora), avisos: [] };
      grupos.push(grupo);
    }
    grupo.avisos.push(aviso);
  }
  return grupos;
}

function EsqueletoAvisos() {
  return (
    <div aria-busy="true" aria-label="Cargando avisos" className="flex flex-col gap-6">
      {[3, 2].map((filas, g) => (
        <div key={g} className="flex flex-col gap-2">
          <Skeleton className="h-3 w-16" />
          <div className="divide-y rounded-lg border bg-card">
            {Array.from({ length: filas }).map((_, i) => (
              <div key={i} className="flex gap-3 px-4 py-3.5">
                <Skeleton className="mt-1 size-2 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function EstadoMensaje({
  icono,
  titulo,
  texto,
  rol,
  children,
}: {
  icono: React.ReactNode;
  titulo: string;
  texto: string;
  rol?: "alert";
  children?: React.ReactNode;
}) {
  return (
    <div role={rol} className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-12 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-muted">{icono}</span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-sm font-semibold">{titulo}</p>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{texto}</p>
      </div>
      {children}
    </div>
  );
}
