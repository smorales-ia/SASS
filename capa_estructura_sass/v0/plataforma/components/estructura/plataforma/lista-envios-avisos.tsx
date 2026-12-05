"use client"

import * as React from "react"
import { BellRing, RotateCw } from "lucide-react"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatoFechaHora } from "@/lib/formato"
import type { EnvioAviso } from "@/lib/tipos-estructura"
import type { EstadoLista } from "@/lib/tipos-plataforma"
import { BotonAccion, MensajeError, useAccion } from "./accion"
import { EncabezadoSeccion } from "./comunes"
import { EsqueletoLista, EstadoError, EstadoVacio } from "./estados-lista"
import { etiquetaEstadoEnvio, InsigniaEstadoEnvio } from "./insignias"
import { type Columna, TablaResponsiva } from "./tabla-responsiva"

export interface ListaEnviosAvisosProps extends EstadoLista {
  envios: EnvioAviso[]
  etiquetasEvento?: Record<string, string>
  onReintentarEnvio: (id: string) => Promise<void>
}

const TODOS = "todos"

function BotonReintentar({ envio, onReintentar }: { envio: EnvioAviso; onReintentar: (id: string) => Promise<void> }) {
  const { ejecutar, pendiente, error } = useAccion(onReintentar)
  return (
    <div className="flex flex-col items-end gap-2">
      <BotonAccion
        variant="outline"
        size="sm"
        pendiente={pendiente}
        textoPendiente="Reintentando…"
        aria-label={`Reintentar envío a ${envio.empresa}`}
        onClick={async () => {
          if (await ejecutar(envio.id)) toast.success(`Reintento en cola para ${envio.empresa}.`)
        }}
      >
        <RotateCw aria-hidden="true" />
        Reintentar
      </BotonAccion>
      <MensajeError mensaje={error} className="max-w-xs text-left" />
    </div>
  )
}

export function ListaEnviosAvisos({ envios, etiquetasEvento = {}, onReintentarEnvio, cargando, error, onReintentar }: ListaEnviosAvisosProps) {
  const [estado, setEstado] = React.useState(TODOS)
  const filtrados = envios.filter((e) => estado === TODOS || e.estado === estado)
  const fallidos = envios.filter((e) => e.estado === "fallido").length

  const columnas: Columna<EnvioAviso>[] = [
    { id: "empresa", encabezado: "Empresa", principal: true, celda: (e) => e.empresa },
    { id: "fecha", encabezado: "Fecha", celda: (e) => formatoFechaHora(e.fecha) },
    { id: "evento", encabezado: "Evento", celda: (e) => etiquetasEvento[e.evento] ?? e.evento },
    { id: "canal", encabezado: "Canal", celda: (e) => (e.canal === "app" ? "En la app" : "Correo") },
    { id: "estado", encabezado: "Estado", celda: (e) => <InsigniaEstadoEnvio estado={e.estado} /> },
    { id: "intentos", encabezado: "Intentos", alinear: "derecha", celda: (e) => e.intentos },
    {
      id: "error",
      encabezado: "Error",
      className: "max-w-72 whitespace-normal",
      celda: (e) => (e.error ? <span className="text-destructive">{e.error}</span> : <span className="text-muted-foreground">—</span>),
    },
  ]

  return (
    <>
      <EncabezadoSeccion
        titulo="Avisos"
        descripcion={fallidos ? `Envíos de avisos a las empresas. ${fallidos === 1 ? "Hay 1 envío fallido" : `Hay ${fallidos} envíos fallidos`}.` : "Envíos de avisos a las empresas, en la app y por correo."}
      />
      <div className="flex flex-col gap-1.5 sm:w-48">
        <Label htmlFor="envios-estado">Estado</Label>
        <Select value={estado} onValueChange={setEstado}>
          <SelectTrigger id="envios-estado" className="w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos</SelectItem>
            {(Object.keys(etiquetaEstadoEnvio) as EnvioAviso["estado"][]).map((k) => (
              <SelectItem key={k} value={k}>
                {etiquetaEstadoEnvio[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <EsqueletoLista columnas={7} />
      ) : envios.length === 0 ? (
        <EstadoVacio icono={BellRing} titulo="Todavía no se han enviado avisos" />
      ) : filtrados.length === 0 ? (
        <EstadoVacio icono={BellRing} titulo={`No hay envíos con estado “${etiquetaEstadoEnvio[estado as EnvioAviso["estado"]]}”`} />
      ) : (
        <TablaResponsiva
          etiqueta="Envíos de avisos"
          filas={filtrados}
          columnas={columnas}
          clave={(e) => e.id}
          acciones={(e) => (e.estado === "fallido" ? <BotonReintentar envio={e} onReintentar={onReintentarEnvio} /> : null)}
        />
      )}
    </>
  )
}
