"use client";

/**
 * «Bitácora» de la empresa en Privacidad (#66 RF-75), que cada nicho monta solo para un admin: pide `GET audit` de a 50
 * eventos, con los filtros Desde, Hasta y Buscar (texto sobre la persona, la acción, el detalle y el nombre del trabajo).
 * Cada evento sale en una tarjeta con su fecha y hora, la persona, la acción, el detalle y, si tiene, el trabajo. Si la
 * bitácora no se pudo cargar se ve el error con «Reintentar», nunca el texto de lista vacía.
 */
import * as React from "react";
import { FileText } from "lucide-react";
import { api, type AuditPage, type AuditQuery } from "@capabase/core/client";

import { ListaCargando, ListaError, type EstadoCarga } from "../comun/estados-lista";
import { Campo } from "../comun/piezas";
import { TarjetaSeccion } from "../comun/tarjeta-seccion";
import { mensajeDeError } from "../comun/use-accion";
import { formatoFechaHora } from "../lib/formato";
import { Button } from "../ui/button";

/** Eventos por página */
const POR_PAGINA = 50;

type Consulta = { from?: string; to?: string; q?: string; page: number };

/** La consulta de `api.audit`, sin los filtros vacíos */
function pedido(c: Consulta): AuditQuery {
  return { ...(c.from ? { from: c.from } : {}), ...(c.to ? { to: c.to } : {}), ...(c.q ? { q: c.q } : {}), page: c.page, limit: POR_PAGINA };
}

export function BitacoraPrivacidad() {
  const id = React.useId();
  const [desde, setDesde] = React.useState("");
  const [hasta, setHasta] = React.useState("");
  const [buscar, setBuscar] = React.useState("");
  const [consulta, setConsulta] = React.useState<Consulta>({ page: 1 });
  const [estado, setEstado] = React.useState<EstadoCarga<AuditPage>>({ tipo: "cargando" });
  // la respuesta que vale es la del último pedido; la misma consulta no se pide dos veces por montaje (también bajo StrictMode)
  const ultimo = React.useRef(0);
  const pedida = React.useRef<string | null>(null);

  const cargar = React.useCallback(async (c: Consulta) => {
    const n = ++ultimo.current;
    try {
      const datos = await api.audit(pedido(c));
      if (n === ultimo.current) setEstado({ tipo: "listo", datos });
    } catch (e) {
      if (n === ultimo.current) setEstado({ tipo: "error", mensaje: mensajeDeError(e) });
    }
  }, []);

  React.useEffect(() => {
    const clave = JSON.stringify(consulta);
    if (pedida.current === clave) return;
    pedida.current = clave;
    setEstado({ tipo: "cargando" });
    void cargar(consulta);
  }, [consulta, cargar]);

  function filtrar(e: React.FormEvent) {
    e.preventDefault();
    const siguiente = { from: desde, to: hasta, q: buscar.trim(), page: 1 };
    // la misma consulta otra vez también se vuelve a pedir
    if (JSON.stringify(siguiente) === pedida.current) pedida.current = null;
    setConsulta(siguiente);
  }

  const irA = (page: number) => setConsulta((c) => ({ ...c, page }));
  const paginas = estado.tipo === "listo" ? Math.max(1, Math.ceil(estado.datos.total / POR_PAGINA)) : 1;

  return (
    <TarjetaSeccion titulo="Bitácora">
      <form onSubmit={filtrar} className="mb-5 grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
        <Campo id={`${id}-desde`} etiqueta="Desde" type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />
        <Campo id={`${id}-hasta`} etiqueta="Hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />
        <Campo id={`${id}-buscar`} etiqueta="Buscar" type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
        <Button type="submit" variant="outline" className="h-10">
          Filtrar
        </Button>
      </form>

      {estado.tipo === "cargando" ? (
        <ListaCargando etiqueta="Cargando la bitácora" filas={3} />
      ) : estado.tipo === "error" ? (
        <ListaError titulo="No pudimos cargar la bitácora" mensaje={estado.mensaje} onReintentar={() => cargar(consulta)} />
      ) : !estado.datos.items.length ? (
        <p className="text-sm text-muted-foreground">No hay eventos con estos filtros.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">{`${estado.datos.total} ${estado.datos.total === 1 ? "evento" : "eventos"}`}</p>
          <ul className="flex flex-col gap-2">
            {estado.datos.items.map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex min-w-0 flex-col gap-1 rounded-md border p-3 text-sm">
                <span className="text-xs text-muted-foreground">{formatoFechaHora(e.at)}</span>
                <span className="font-medium break-words">{e.action}</span>
                <span className="break-words text-muted-foreground">{e.by}</span>
                {e.detail ? <span className="break-words">{e.detail}</span> : null}
                {e.jobName ? (
                  <span className="flex min-w-0 items-center gap-1.5 break-words text-muted-foreground">
                    <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                    {e.jobName}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="outline" className="h-10" disabled={consulta.page <= 1} onClick={() => irA(consulta.page - 1)}>
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground">{`Página ${consulta.page} de ${paginas}`}</span>
            <Button type="button" variant="outline" className="h-10" disabled={consulta.page >= paginas} onClick={() => irA(consulta.page + 1)}>
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </TarjetaSeccion>
  );
}
