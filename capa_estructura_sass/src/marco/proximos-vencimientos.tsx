"use client";

/**
 * «Próximos vencimientos» del inicio de cada nicho (#66 RF-72): pide `GET plazos/proximos` al montar y lista lo que vence
 * en los próximos 14 días, hoy incluido, cada fecha con el enlace a su operación (`hrefOperacion`). Si la lista no se
 * pudo cargar se ve el error con «Reintentar», nunca el texto de lista vacía.
 */
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { DIAS_PROXIMOS, api, type VencimientoProximo } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../comun/estados-lista";
import { TarjetaSeccion } from "../comun/tarjeta-seccion";
import { formatoFechaLarga } from "../lib/formato";

export interface ProximosVencimientosProps {
  /** Ruta de la operación de una fecha en el nicho */
  hrefOperacion: (jobId: string) => string;
}

const TITULO = "Próximos vencimientos";
const DESCRIPCION = `Fechas que vencen en los próximos ${DIAS_PROXIMOS} días.`;

/** «Vence hoy» o «Vence el 15 de marzo de 2027 · en 14 días» (en singular con 1) */
function cuando(v: VencimientoProximo): string {
  if (v.dias <= 0) return "Vence hoy";
  return `Vence el ${formatoFechaLarga(v.fecha)} · en ${v.dias} ${v.dias === 1 ? "día" : "días"}`;
}

export function ProximosVencimientos({ hrefOperacion }: ProximosVencimientosProps) {
  const { estado, recargar } = useCarga(() => api.proximosVencimientos());

  return (
    <TarjetaSeccion titulo={TITULO} descripcion={DESCRIPCION}>
      {estado.tipo === "cargando" ? (
        <ListaCargando etiqueta="Cargando los vencimientos" filas={2} />
      ) : estado.tipo === "error" ? (
        <ListaError titulo="No pudimos cargar los vencimientos" mensaje={estado.mensaje} onReintentar={recargar} />
      ) : !estado.datos.items.length ? (
        <p className="text-sm text-muted-foreground">{`No hay fechas que venzan en los próximos ${DIAS_PROXIMOS} días.`}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {estado.datos.items.map((v) => (
            <li key={`${v.jobId}:${v.plazoId}`}>
              <Link
                href={hrefOperacion(v.jobId)}
                className="flex items-start gap-3 rounded-md border p-3 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CalendarClock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="flex min-w-0 flex-col gap-0.5 text-sm">
                  <span className="font-medium break-words">{v.nombre}</span>
                  <span className="break-words text-muted-foreground">{v.trabajo}</span>
                  <span className={v.dias <= 1 ? "font-medium text-destructive" : "text-muted-foreground"}>{cuando(v)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </TarjetaSeccion>
  );
}
