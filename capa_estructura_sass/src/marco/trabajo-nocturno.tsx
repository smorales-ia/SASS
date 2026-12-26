"use client";

/**
 * Trabajo nocturno (#67 RF-80), las tres piezas que cada nicho monta: el panel «Para la noche» (la lista con subir, bajar,
 * quitar y «Ahora»), el botón «Para la noche» de una fila y la sección «Resultado de la noche» de Inicio. Las tres leen
 * `GET night` por el SDK; con el trabajo nocturno apagado no pintan nada. Las piezas montadas a la vez comparten la misma
 * lectura y, cuando una cambia la lista, las demás la reciben sin volver a pedirla. Regla D en cada acción y el error
 * tal como viene del núcleo; una carga fallida muestra el error con «Reintentar», nunca una lista vacía.
 */
import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Moon, Play, X } from "lucide-react";
import { api, type EstadoTrabajoNocturno, type ItemNoche } from "@capabase/core/client";

import { ListaError, useCarga } from "../comun/estados-lista";
import { BotonAccion, MensajeError } from "../comun/piezas";
import { TarjetaSeccion } from "../comun/tarjeta-seccion";
import { useAccion } from "../comun/use-accion";
import { formatoFechaLarga } from "../lib/formato";
import { Badge } from "../ui/badge";

const TITULO_LISTA = "Para la noche";
const TITULO_RESULTADO = "Resultado de la noche";
/** Aviso de una operación que no entró por los insumos exigidos que le faltan (respuesta RF-80 · P1) */
const noEntra = (nombre: string, faltan: string[]) => `${nombre} no entra a la noche. Faltan: ${faltan.join(", ")}.`;

/** Lo que una pieza avisa a las demás cuando la lista cambia */
const EVENTO_LISTA = "capabase:noche";
/** Una sola lectura en vuelo para todas las piezas montadas a la vez (las filas de una lista) */
let enVuelo: Promise<EstadoTrabajoNocturno> | null = null;

function leerNoche(): Promise<EstadoTrabajoNocturno> {
  enVuelo ??= api.night().finally(() => {
    enVuelo = null;
  });
  return enVuelo;
}

function avisarLista(cola: ItemNoche[]) {
  window.dispatchEvent(new CustomEvent<ItemNoche[]>(EVENTO_LISTA, { detail: cola }));
}

/** El estado de `GET night` con la lista al día cuando otra pieza la cambia */
function useNoche() {
  const carga = useCarga(leerNoche);
  const { actualizar } = carga;
  React.useEffect(() => {
    const oir = (e: Event) => actualizar((d) => ({ ...d, cola: (e as CustomEvent<ItemNoche[]>).detail }));
    window.addEventListener(EVENTO_LISTA, oir);
    return () => window.removeEventListener(EVENTO_LISTA, oir);
  }, [actualizar]);
  return carga;
}

type Movimiento = "Subir" | "Bajar" | "Quitar";

/** La lista con el cambio de una fila: sube, baja o sale */
function moverEnLista(ids: string[], jobId: string, mov: Movimiento): string[] {
  const i = ids.indexOf(jobId);
  if (mov === "Quitar") return ids.filter((id) => id !== jobId);
  const j = mov === "Subir" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const out = [...ids];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

const ICONO: Record<Movimiento, typeof X> = { Subir: ChevronUp, Bajar: ChevronDown, Quitar: X };

/**
 * El panel «Para la noche»: las operaciones de la lista en su orden, cada una con subir, bajar y quitar, y «Ahora», que
 * las procesa ya por el camino de día. Sin el trabajo nocturno, o con la lista vacía, no pinta nada.
 */
export function ParaLaNoche() {
  const { estado, recargar } = useNoche();
  const [fila, setFila] = React.useState<{ jobId: string; mov: Movimiento } | null>(null);
  const guardar = useAccion<{ ids: string[] }>(async ({ ids }) => avisarLista((await api.saveNight(ids)).cola));
  const ahora = useAccion<void>(async () => avisarLista((await api.nightNow()).cola));
  const ocupado = guardar.pendiente || ahora.pendiente;

  if (estado.tipo === "cargando") return null;
  if (estado.tipo === "error") {
    return (
      <TarjetaSeccion titulo={TITULO_LISTA}>
        <ListaError titulo="No pudimos cargar la lista" mensaje={estado.mensaje} onReintentar={recargar} />
      </TarjetaSeccion>
    );
  }
  const { habilitado, cola } = estado.datos;
  if (!habilitado || !cola.length) return null;
  const ids = cola.map((c) => c.jobId);

  function mover(jobId: string, mov: Movimiento) {
    setFila({ jobId, mov });
    void guardar.ejecutar({ ids: moverEnLista(ids, jobId, mov) });
  }

  return (
    <TarjetaSeccion
      titulo={TITULO_LISTA}
      accionCabecera={
        <div className="flex flex-col gap-2 sm:items-end">
          <BotonAccion size="sm" className="h-11 w-full sm:h-8 sm:w-auto" pendiente={ahora.pendiente} textoPendiente="Procesando…" disabled={guardar.pendiente} onClick={() => void ahora.ejecutar()}>
            <Play aria-hidden="true" />
            Ahora
          </BotonAccion>
          <MensajeError mensaje={ahora.error} />
        </div>
      }
    >
      <ol className="flex flex-col gap-2">
        {cola.map((c, i) => (
          <li key={c.jobId} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex min-w-0 items-baseline gap-2 text-sm">
              <span className="shrink-0 tabular-nums text-muted-foreground">{i + 1}.</span>
              <span className="min-w-0 font-medium break-words">{c.nombre}</span>
            </span>
            <span className="flex shrink-0 gap-1 self-end sm:self-auto">
              {(["Subir", "Bajar", "Quitar"] as const).map((mov) => {
                const Icono = ICONO[mov];
                const limite = (mov === "Subir" && i === 0) || (mov === "Bajar" && i === cola.length - 1);
                const esta = guardar.pendiente && fila?.jobId === c.jobId && fila.mov === mov;
                return (
                  <BotonAccion
                    key={mov}
                    variant="outline"
                    size="sm"
                    className="h-11 w-auto min-w-11 sm:h-8 sm:min-w-8"
                    aria-label={mov}
                    pendiente={esta}
                    textoPendiente="Guardando…"
                    disabled={ocupado || limite}
                    onClick={() => mover(c.jobId, mov)}
                  >
                    <Icono aria-hidden="true" />
                  </BotonAccion>
                );
              })}
            </span>
          </li>
        ))}
      </ol>
      <MensajeError className="mt-3" mensaje={guardar.error} />
    </TarjetaSeccion>
  );
}

export interface BotonParaLaNocheProps {
  /** La operación de la fila */
  jobId: string;
}

/**
 * El botón «Para la noche» de una fila: suma la operación al final de la lista. Si le faltan insumos exigidos no entra y
 * se dice cuáles. Ya en la lista, queda la marca «Para la noche». Sin el trabajo nocturno no pinta nada.
 */
export function BotonParaLaNoche({ jobId }: BotonParaLaNocheProps) {
  const { estado } = useNoche();
  const marcar = useAccion<string[]>(async (ids) => {
    const r = await api.saveNight(ids);
    avisarLista(r.cola);
    const fuera = r.rechazadas.find((x) => x.jobId === jobId);
    if (fuera) throw new Error(noEntra(fuera.nombre, fuera.faltan));
  });

  if (estado.tipo !== "listo" || !estado.datos.habilitado) return null;
  const ids = estado.datos.cola.map((c) => c.jobId);
  if (ids.includes(jobId)) {
    return (
      <Badge variant="secondary" className="h-7 gap-1">
        <Moon aria-hidden="true" />
        {TITULO_LISTA}
      </Badge>
    );
  }
  return (
    <span className="flex flex-col gap-2">
      <BotonAccion variant="outline" size="sm" className="h-11 w-auto sm:h-7" pendiente={marcar.pendiente} textoPendiente="Guardando…" onClick={() => void marcar.ejecutar([...ids, jobId])}>
        <Moon aria-hidden="true" />
        {TITULO_LISTA}
      </BotonAccion>
      <MensajeError mensaje={marcar.error} />
    </span>
  );
}

export interface ResultadoNocheProps {
  /** Ruta de una operación en el nicho; sin ella, los nombres van sin enlace */
  hrefOperacion?: (jobId: string) => string;
}

/**
 * «Resultado de la noche» del Inicio: lo listo, lo que tiene alertas y lo no procesado con su motivo, de la última noche.
 * Sin el trabajo nocturno o sin una noche con resultados, no pinta nada.
 */
export function ResultadoNoche({ hrefOperacion }: ResultadoNocheProps) {
  const { estado, recargar } = useNoche();
  if (estado.tipo === "cargando") return null;
  if (estado.tipo === "error") {
    return (
      <TarjetaSeccion titulo={TITULO_RESULTADO}>
        <ListaError titulo="No pudimos cargar el resultado de la noche" mensaje={estado.mensaje} onReintentar={recargar} />
      </TarjetaSeccion>
    );
  }
  const { habilitado, ultimaNoche } = estado.datos;
  if (!habilitado || !ultimaNoche) return null;
  const grupos: Array<{ titulo: string; items: Array<{ jobId: string; nombre: string; motivo?: string }> }> = [
    { titulo: "Listas", items: ultimaNoche.listas },
    { titulo: "Con alertas", items: ultimaNoche.conAlertas },
    { titulo: "No procesadas", items: ultimaNoche.noProcesadas },
  ];
  return (
    <TarjetaSeccion titulo={TITULO_RESULTADO} descripcion={formatoFechaLarga(ultimaNoche.noche)}>
      <div className="grid gap-4 md:grid-cols-3">
        {grupos
          .filter((g) => g.items.length)
          .map((g) => (
            <section key={g.titulo} className="flex min-w-0 flex-col gap-2">
              <h3 className="text-sm font-semibold">{g.titulo}</h3>
              <ul className="flex flex-col gap-2">
                {g.items.map((it) => (
                  <li key={it.jobId} className="flex min-w-0 flex-col gap-0.5 rounded-md border p-3 text-sm">
                    {hrefOperacion ? (
                      <Link href={hrefOperacion(it.jobId)} className="font-medium break-words underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                        {it.nombre}
                      </Link>
                    ) : (
                      <span className="font-medium break-words">{it.nombre}</span>
                    )}
                    {it.motivo ? <span className="break-words text-muted-foreground">{it.motivo}</span> : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </TarjetaSeccion>
  );
}
