"use client"

import * as React from "react"
import Link from "next/link"
import { FileUp, Receipt, Search, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatoCLP, formatoFecha, formatoPeriodo } from "@/lib/formato"
import type { Cobro } from "@/lib/tipos-estructura"
import type { CobroPlataforma, DatosAnularCobro, DatosFactura, EstadoLista } from "@/lib/tipos-plataforma"
import { Campo, EncabezadoSeccion } from "./comunes"
import { DialogoAccion } from "./dialogo-accion"
import { EsqueletoLista, EstadoError, EstadoVacio } from "./estados-lista"
import { etiquetaEstadoCobro, Insignia, InsigniaEstadoCobro } from "./insignias"
import { type Columna, TablaResponsiva } from "./tabla-responsiva"

export interface ListaCobrosProps extends EstadoLista {
  cobros: CobroPlataforma[]
  hrefEmpresa: (id: string) => string
  onRegistrarFactura: (d: DatosFactura) => Promise<void>
  onAnular: (d: DatosAnularCobro) => Promise<void>
  dialogoInicial?: { tipo: "factura" | "anular"; cobroId: string }
}

const TODOS = "todos"
const MAX_PDF = 5 * 1024 * 1024

export function ListaCobros({ cobros, hrefEmpresa, onRegistrarFactura, onAnular, dialogoInicial, cargando, error, onReintentar }: ListaCobrosProps) {
  const [estado, setEstado] = React.useState(TODOS)
  const [periodo, setPeriodo] = React.useState(TODOS)
  const [dialogo, setDialogo] = React.useState<{ tipo: "factura" | "anular"; cobro: CobroPlataforma } | null>(() => {
    const c = dialogoInicial && cobros.find((x) => x.id === dialogoInicial.cobroId)
    return c ? { tipo: dialogoInicial.tipo, cobro: c } : null
  })
  const [folio, setFolio] = React.useState("")
  const [archivo, setArchivo] = React.useState<File | null>(null)

  const periodos = React.useMemo(() => [...new Set(cobros.map((c) => c.periodo))].sort().reverse(), [cobros])
  const filtrados = cobros.filter((c) => (estado === TODOS || c.estado === estado) && (periodo === TODOS || c.periodo === periodo))

  const errorArchivo = archivo
    ? archivo.type !== "application/pdf" && !archivo.name.toLowerCase().endsWith(".pdf")
      ? "El archivo debe ser un PDF. Exporta la factura como PDF y vuelve a subirla."
      : archivo.size > MAX_PDF
        ? "El PDF pesa más de 5 MB. Reduce su tamaño y vuelve a subirlo."
        : null
    : null

  function abrir(tipo: "factura" | "anular", cobro: CobroPlataforma) {
    setFolio("")
    setArchivo(null)
    setDialogo({ tipo, cobro })
  }

  const columnas: Columna<CobroPlataforma>[] = [
    {
      id: "empresa",
      encabezado: "Empresa",
      principal: true,
      celda: (c) => (
        <Link href={hrefEmpresa(c.empresaId)} className="font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
          {c.empresa}
        </Link>
      ),
    },
    { id: "fecha", encabezado: "Fecha", celda: (c) => formatoFecha(c.fecha) },
    { id: "periodo", encabezado: "Período", celda: (c) => formatoPeriodo(c.periodo) },
    { id: "monto", encabezado: "Monto", alinear: "derecha", celda: (c) => formatoCLP(c.monto) },
    {
      id: "estado",
      encabezado: "Estado",
      celda: (c) => (
        <span className="flex flex-wrap gap-1">
          <InsigniaEstadoCobro estado={c.estado} />
          {c.manual ? <Insignia>Manual</Insignia> : null}
        </span>
      ),
    },
    { id: "folio", encabezado: "Folio", celda: (c) => c.folio ?? <span className="text-muted-foreground">Sin factura</span> },
  ]

  const tieneAcciones = (c: CobroPlataforma) => c.manual && c.estado !== "anulado"

  return (
    <>
      <EncabezadoSeccion titulo="Cobros" descripcion="Cobros automáticos y pagos registrados a mano. Solo los cobros manuales se pueden anular." />

      <div className="grid grid-cols-2 gap-3 sm:flex">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cobros-estado">Estado</Label>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger id="cobros-estado" className="w-full bg-card sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos</SelectItem>
              {(Object.keys(etiquetaEstadoCobro) as Cobro["estado"][]).map((k) => (
                <SelectItem key={k} value={k}>
                  {etiquetaEstadoCobro[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cobros-periodo">Período</Label>
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger id="cobros-periodo" className="w-full bg-card sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos</SelectItem>
              {periodos.map((p) => (
                <SelectItem key={p} value={p}>
                  {formatoPeriodo(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <EsqueletoLista columnas={6} />
      ) : cobros.length === 0 ? (
        <EstadoVacio icono={Receipt} titulo="Todavía no hay cobros" texto="Los cobros aparecerán aquí cuando las empresas empiecen a pagar." />
      ) : filtrados.length === 0 ? (
        <EstadoVacio
          icono={Search}
          titulo="Ningún cobro coincide con los filtros"
          accion={
            <Button variant="outline" size="sm" onClick={() => { setEstado(TODOS); setPeriodo(TODOS) }}>
              Quitar filtros
            </Button>
          }
        />
      ) : (
        <TablaResponsiva
          etiqueta="Cobros"
          filas={filtrados}
          columnas={columnas}
          clave={(c) => c.id}
          acciones={(c) =>
            tieneAcciones(c) ? (
              <div className="flex flex-wrap justify-end gap-2">
                {!c.tieneFactura && c.estado === "pagado" ? (
                  <Button variant="outline" size="sm" onClick={() => abrir("factura", c)} aria-label={`Registrar factura del cobro de ${c.empresa}`}>
                    <FileUp aria-hidden="true" />
                    Registrar factura
                  </Button>
                ) : null}
                <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => abrir("anular", c)} aria-label={`Anular cobro de ${c.empresa}`}>
                  <XCircle aria-hidden="true" />
                  Anular
                </Button>
              </div>
            ) : null
          }
        />
      )}

      <DialogoAccion
        idBase="factura"
        abierto={dialogo?.tipo === "factura"}
        onCambio={(v) => !v && setDialogo(null)}
        conMotivo={false}
        titulo="Registrar factura"
        descripcion={dialogo ? `${dialogo.cobro.empresa} · ${formatoCLP(dialogo.cobro.monto)} · ${formatoPeriodo(dialogo.cobro.periodo)}` : undefined}
        textoBoton="Registrar factura"
        textoPendiente="Subiendo…"
        valido={/^\d+$/.test(folio) && !!archivo && !errorArchivo}
        onEnviar={() => onRegistrarFactura({ cobroId: dialogo!.cobro.id, folio, archivo: archivo! })}
      >
        <Campo id="factura-folio" etiqueta="Folio">
          <Input id="factura-folio" inputMode="numeric" value={folio} onChange={(e) => setFolio(e.target.value.replace(/\D/g, ""))} />
        </Campo>
        <Campo id="factura-pdf" etiqueta="Factura en PDF" ayuda="Hasta 5 MB.">
          <Input
            id="factura-pdf"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
            aria-describedby="factura-pdf-ayuda"
            aria-invalid={!!errorArchivo || undefined}
            className="file:mr-3 file:text-foreground"
          />
        </Campo>
        {errorArchivo ? (
          <p role="alert" className="text-sm text-destructive">
            {errorArchivo}
          </p>
        ) : null}
      </DialogoAccion>

      <DialogoAccion
        idBase="anular"
        abierto={dialogo?.tipo === "anular"}
        onCambio={(v) => !v && setDialogo(null)}
        titulo="Anular cobro manual"
        descripcion={dialogo ? `Vas a anular el cobro de ${formatoCLP(dialogo.cobro.monto)} a ${dialogo.cobro.empresa} por ${formatoPeriodo(dialogo.cobro.periodo)}. No se puede deshacer.` : undefined}
        textoBoton="Anular cobro"
        textoPendiente="Anulando…"
        destructivo
        onEnviar={(motivo) => onAnular({ cobroId: dialogo!.cobro.id, motivo })}
      />
    </>
  )
}
