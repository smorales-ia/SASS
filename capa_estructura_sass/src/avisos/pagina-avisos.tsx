"use client";

import { useState } from "react";
import { ToggleGroup } from "radix-ui";
import { CheckCheck, Loader2 } from "lucide-react";

import { cn } from "../lib/utils";
import { claveDia, etiquetaDia, formatoFechaRelativa, formatoHora } from "../lib/formato";
import { Button } from "../ui/button";
import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { BotonAccion } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import type { Aviso } from "./aviso-de-api";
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
  /** Fecha de referencia para «Hoy», «Ayer» y «hace 2 horas». Por defecto, ahora. */
  ahora?: string;
}

/** Centro de avisos: resumen, filtro, grupos por día, marcar leído y marcar todo (RF-40, adaptada de `v0/avisos`). */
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
  const marcarTodo = useAccion<void>(onMarcarTodo ?? (async () => {}));
  const { abrir, pendienteId, error: errorAviso, esAccionable } = useAbrirAviso(onLeer);

  const totalNoLeidos = avisos.filter((a) => !a.leido).length;
  const visibles = [...avisos].filter((a) => filtro === "todos" || !a.leido).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const grupos = agruparPorDia(visibles, ahora);
  const claveHoy = claveDia(ahora ?? new Date());
  // Si la carga falló no se sabe cuántos hay sin leer: sin resumen, para no decir «Estás al día.» junto al error.
  const resumen = cargando
    ? "Cargando tus avisos…"
    : error
      ? null
      : totalNoLeidos === 0
        ? "Estás al día."
        : totalNoLeidos === 1
          ? "Tienes 1 aviso sin leer."
          : `Tienes ${totalNoLeidos} avisos sin leer.`;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-balance">Avisos</h1>
          {resumen && <p className="text-sm leading-relaxed text-muted-foreground">{resumen}</p>}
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
            <BotonAccion
              variant="outline"
              size="sm"
              className="h-8 w-auto self-start sm:self-auto"
              pendiente={marcarTodo.pendiente}
              textoPendiente="Marcando…"
              disabled={totalNoLeidos === 0 || cargando}
              onClick={() => marcarTodo.ejecutar()}
            >
              <CheckCheck aria-hidden="true" />
              Marcar todo como leído
            </BotonAccion>
          )}
        </div>
        {marcarTodo.error && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm leading-relaxed text-destructive">
            {marcarTodo.error}
          </p>
        )}
      </header>

      {cargando ? (
        <div aria-busy="true">
          <ListaCargando etiqueta="Cargando avisos" filas={4} />
        </div>
      ) : error ? (
        <ListaError titulo="No pudimos cargar tus avisos" mensaje={error} onReintentar={onReintentar} />
      ) : avisos.length === 0 ? (
        <ListaVacia titulo="No tienes avisos" texto="Aquí verás cuando termine un trabajo, se una un miembro o cambie algo en tu cuenta." />
      ) : visibles.length === 0 ? (
        <ListaVacia titulo="No tienes avisos sin leer" texto="Ya revisaste todo. Puedes ver los avisos anteriores en Todos.">
          <Button variant="outline" size="sm" onClick={() => setFiltro("todos")}>
            Ver todos
          </Button>
        </ListaVacia>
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
                    </>
                  );
                  return (
                    <li key={aviso.id} className={cn(!aviso.leido && "bg-primary/[0.03]")}>
                      {esAccionable(aviso) ? (
                        <button
                          type="button"
                          onClick={() => abrir(aviso)}
                          disabled={pendiente}
                          aria-busy={pendiente || undefined}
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
