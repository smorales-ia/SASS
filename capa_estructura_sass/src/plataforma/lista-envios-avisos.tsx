"use client";

/**
 * Envíos de avisos a las empresas (RF-16, desde `v0/plataforma`): filtro por estado que aplica el núcleo y «Reintentar»
 * en los fallidos. El evento se muestra con su id.
 */
import * as React from "react";
import { RotateCw } from "lucide-react";
import type { EnvioAvisoPlataforma } from "@capabase/core/client";

import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { BotonAccion, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { formatoFechaHora } from "../lib/formato";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { EncabezadoSeccion } from "./comunes";
import { etiquetaCanal, etiquetaEstadoEnvio, InsigniaEstadoEnvio } from "./insignias";
import { type Columna, TablaResponsiva } from "./tabla-responsiva";

export interface ListaEnviosAvisosProps {
  envios: EnvioAvisoPlataforma[];
  onReintentarEnvio: (envio: EnvioAvisoPlataforma) => Promise<void>;
  /** Pide la lista al núcleo con este estado (vacío = todos). */
  onFiltrar?: (filtro: { estado?: string }) => void;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

const TODOS = "todos";

function BotonReintentar({ envio, onReintentar }: { envio: EnvioAvisoPlataforma; onReintentar: (envio: EnvioAvisoPlataforma) => Promise<void> }) {
  const { ejecutar, pendiente, error } = useAccion(onReintentar);
  return (
    <div className="flex flex-col gap-2 lg:items-end">
      <BotonAccion variant="outline" size="sm" className="h-8 w-auto" pendiente={pendiente} textoPendiente="Reintentando…" onClick={() => ejecutar(envio)}>
        <RotateCw aria-hidden="true" />
        Reintentar
      </BotonAccion>
      <MensajeError mensaje={error} className="max-w-xs text-left" />
    </div>
  );
}

const columnas: Columna<EnvioAvisoPlataforma>[] = [
  { id: "empresa", encabezado: "Empresa", principal: true, celda: (e) => e.empresa || "Empresa sin nombre" },
  { id: "fecha", encabezado: "Fecha", celda: (e) => formatoFechaHora(e.fecha) },
  { id: "evento", encabezado: "Evento", celda: (e) => e.evento },
  { id: "canal", encabezado: "Canal", celda: (e) => etiquetaCanal(e.canal) },
  { id: "estado", encabezado: "Estado", celda: (e) => <InsigniaEstadoEnvio estado={e.estado} /> },
  { id: "intentos", encabezado: "Intentos", alinear: "derecha", celda: (e) => e.intentos },
  {
    id: "error",
    encabezado: "Error",
    className: "lg:max-w-72 lg:whitespace-normal",
    celda: (e) => (e.error ? <span className="text-destructive">{e.error}</span> : <span className="text-muted-foreground">Sin error</span>),
  },
];

export function ListaEnviosAvisos({ envios, onReintentarEnvio, onFiltrar, cargando, error, onReintentar }: ListaEnviosAvisosProps) {
  const [estado, setEstado] = React.useState(TODOS);
  const [aplicado, setAplicado] = React.useState(TODOS);
  const fallidos = envios.filter((e) => e.estado === "fallido").length;

  return (
    <>
      <EncabezadoSeccion
        titulo="Avisos"
        descripcion={
          fallidos
            ? `Envíos de avisos a las empresas. ${fallidos === 1 ? "Hay 1 envío fallido" : `Hay ${fallidos} envíos fallidos`}.`
            : "Envíos de avisos a las empresas, en la app y por correo."
        }
      />
      <div className="flex flex-col gap-1.5 sm:w-48">
        <Label htmlFor="envios-estado">Estado</Label>
        <Select
          value={estado}
          onValueChange={(v) => {
            setEstado(v);
            setAplicado(v);
            onFiltrar?.(v === TODOS ? {} : { estado: v });
          }}
        >
          <SelectTrigger id="envios-estado" className="w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos</SelectItem>
            {Object.keys(etiquetaEstadoEnvio).map((k) => (
              <SelectItem key={k} value={k}>
                {etiquetaEstadoEnvio[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <ListaCargando etiqueta="Cargando avisos…" />
      ) : envios.length === 0 && aplicado === TODOS ? (
        <ListaVacia titulo="Todavía no se han enviado avisos" texto="Los avisos a las empresas aparecerán aquí." />
      ) : envios.length === 0 ? (
        <ListaVacia titulo={`No hay envíos con estado «${etiquetaEstadoEnvio[aplicado] ?? aplicado}»`} texto="Elige otro estado para ver más envíos." />
      ) : (
        <TablaResponsiva
          etiqueta="Envíos de avisos"
          filas={envios}
          columnas={columnas}
          clave={(e) => e.id}
          acciones={(e) => (e.estado === "fallido" ? <BotonReintentar envio={e} onReintentar={onReintentarEnvio} /> : null)}
        />
      )}
    </>
  );
}
