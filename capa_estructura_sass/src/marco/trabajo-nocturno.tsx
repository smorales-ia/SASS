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
import { api, type EstadoTrabajoNocturno, type ItemNoche, type ListaNocheGuardada } from "@capabase/core/client";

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

type Rechazadas = ListaNocheGuardada["rechazadas"];
/** Lo que una pieza avisa a las demás cuando la lista cambia: la lista nueva y, tras un `PUT night`, lo que no entró */
const EVENTO_LISTA = "capabase:noche";
/** Lo que una pieza avisa a las demás cuando empieza o termina una escritura de la lista */
const EVENTO_ESCRIBIENDO = "capabase:noche-escribiendo";
/** Una sola lectura en vuelo para todas las piezas montadas a la vez (las filas de una lista) */
let enVuelo: Promise<EstadoTrabajoNocturno> | null = null;
/** La última lista recibida (lectura o escritura): las escrituras arman sus ids con ella al ejecutar, no con la del clic */
let ultimaCola: ItemNoche[] = [];
/** Escrituras de la lista en vuelo (`PUT night` o `POST night/now`), compartidas por todas las piezas */
let escribiendo = 0;

function leerNoche(): Promise<EstadoTrabajoNocturno> {
  enVuelo ??= api
    .night()
    .then((d) => {
      ultimaCola = d.cola;
      return d;
    })
    .finally(() => {
      enVuelo = null;
    });
  return enVuelo;
}

const idsActuales = () => ultimaCola.map((c) => c.jobId);

function avisarLista(cola: ItemNoche[], rechazadas?: Rechazadas) {
  ultimaCola = cola;
  window.dispatchEvent(new CustomEvent<{ cola: ItemNoche[]; rechazadas?: Rechazadas }>(EVENTO_LISTA, { detail: { cola, rechazadas } }));
}

/** Corre una escritura de la lista; mientras dura, ningún botón que cambia la lista queda habilitado en ninguna pieza */
async function escribir<T>(escritura: () => Promise<T>): Promise<T> {
  escribiendo += 1;
  window.dispatchEvent(new Event(EVENTO_ESCRIBIENDO));
  try {
    return await escritura();
  } finally {
    escribiendo -= 1;
    window.dispatchEvent(new Event(EVENTO_ESCRIBIENDO));
  }
}

function oirEscribiendo(avisar: () => void) {
  window.addEventListener(EVENTO_ESCRIBIENDO, avisar);
  return () => window.removeEventListener(EVENTO_ESCRIBIENDO, avisar);
}

/** Si hay una escritura de la lista en vuelo, de cualquier pieza */
function useEscribiendo(): boolean {
  return React.useSyncExternalStore(
    oirEscribiendo,
    () => escribiendo > 0,
    () => false,
  );
}

/** El estado de `GET night` con la lista al día cuando otra pieza la cambia, y lo que no entró en el último `PUT night` */
function useNoche() {
  const carga = useCarga(leerNoche);
  const { actualizar } = carga;
  const [rechazadas, setRechazadas] = React.useState<Rechazadas>([]);
  React.useEffect(() => {
    const oir = (e: Event) => {
      const { cola, rechazadas: fuera } = (e as CustomEvent<{ cola: ItemNoche[]; rechazadas?: Rechazadas }>).detail;
      actualizar((d) => ({ ...d, cola }));
      if (fuera) setRechazadas(fuera);
    };
    window.addEventListener(EVENTO_LISTA, oir);
    return () => window.removeEventListener(EVENTO_LISTA, oir);
  }, [actualizar]);
  return { ...carga, rechazadas };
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

export interface ParaLaNocheProps {
  /** Corre tras el éxito de «Ahora», para que la pantalla vuelva a leer los estados de sus operaciones */
  onProcesado?: () => void;
}

/**
 * El panel «Para la noche»: las operaciones de la lista en su orden, cada una con subir, bajar y quitar, y «Ahora», que
 * las procesa ya por el camino de día, y lo que no entró en el último cambio de la lista. Sin el trabajo nocturno, o con
 * la lista vacía y nada rechazado, no pinta nada.
 */
export function ParaLaNoche({ onProcesado }: ParaLaNocheProps = {}) {
  const { estado, recargar, rechazadas } = useNoche();
  const [fila, setFila] = React.useState<{ jobId: string; mov: Movimiento } | null>(null);
  const guardar = useAccion<{ jobId: string; mov: Movimiento }>(async ({ jobId, mov }) => {
    const r = await escribir(() => api.saveNight(moverEnLista(idsActuales(), jobId, mov)));
    avisarLista(r.cola, r.rechazadas);
  });
  const ahora = useAccion<void>(async () => {
    avisarLista((await escribir(() => api.nightNow())).cola);
    onProcesado?.();
  });
  const ocupado = useEscribiendo();

  if (estado.tipo === "cargando") return null;
  if (estado.tipo === "error") {
    return (
      <TarjetaSeccion titulo={TITULO_LISTA}>
        <ListaError titulo="No pudimos cargar la lista" mensaje={estado.mensaje} onReintentar={recargar} />
      </TarjetaSeccion>
    );
  }
  const { habilitado, cola } = estado.datos;
  if (!habilitado || (!cola.length && !rechazadas.length)) return null;

  function mover(jobId: string, mov: Movimiento) {
    setFila({ jobId, mov });
    void guardar.ejecutar({ jobId, mov });
  }

  return (
    <TarjetaSeccion
      titulo={TITULO_LISTA}
      accionCabecera={
        cola.length ? (
          <div className="flex flex-col gap-2 sm:items-end">
            <BotonAccion size="sm" className="h-11 w-full sm:h-8 sm:w-auto" pendiente={ahora.pendiente} textoPendiente="Procesando…" disabled={ocupado} onClick={() => void ahora.ejecutar()}>
              <Play aria-hidden="true" />
              Ahora
            </BotonAccion>
            <MensajeError mensaje={ahora.error} />
          </div>
        ) : undefined
      }
    >
      {cola.length ? (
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
      ) : null}
      {rechazadas.length ? (
        <ul className="mt-3 flex flex-col gap-1 text-sm leading-relaxed text-destructive">
          {rechazadas.map((r) => (
            <li key={r.jobId} className="break-words">
              {noEntra(r.nombre, r.faltan)}
            </li>
          ))}
        </ul>
      ) : null}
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
  const escribiendoLista = useEscribiendo();
  const marcar = useAccion<void>(async () => {
    const ids = idsActuales();
    const r = await escribir(() => api.saveNight(ids.includes(jobId) ? ids : [...ids, jobId]));
    avisarLista(r.cola, r.rechazadas);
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
      <BotonAccion
        variant="outline"
        size="sm"
        className="h-11 w-auto sm:h-7"
        pendiente={marcar.pendiente}
        textoPendiente="Guardando…"
        disabled={escribiendoLista}
        onClick={() => void marcar.ejecutar()}
      >
        <Moon aria-hidden="true" />
        {TITULO_LISTA}
      </BotonAccion>
      {/* la celda de la tabla no corta líneas: el rechazo se ajusta a su ancho y no ensancha la tabla */}
      <MensajeError className="max-w-64 whitespace-normal break-words" mensaje={marcar.error} />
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
                  <li key={it.jobId} className={hrefOperacion ? "min-w-0" : "flex min-w-0 flex-col gap-0.5 rounded-md border p-3 text-sm"}>
                    {hrefOperacion ? (
                      // la tarjeta entera es el enlace, como en «Próximos vencimientos»
                      <Link
                        href={hrefOperacion(it.jobId)}
                        className="flex min-w-0 flex-col gap-0.5 rounded-md border p-3 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="font-medium break-words">{it.nombre}</span>
                        {it.motivo ? <span className="break-words text-muted-foreground">{it.motivo}</span> : null}
                      </Link>
                    ) : (
                      <>
                        <span className="font-medium break-words">{it.nombre}</span>
                        {it.motivo ? <span className="break-words text-muted-foreground">{it.motivo}</span> : null}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </TarjetaSeccion>
  );
}
