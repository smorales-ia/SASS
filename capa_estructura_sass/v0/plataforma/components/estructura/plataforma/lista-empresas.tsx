"use client"

import * as React from "react"
import { Building2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatoFecha } from "@/lib/formato"
import type { EmpresaResumen, EstadoCuenta } from "@/lib/tipos-estructura"
import type { EstadoLista } from "@/lib/tipos-plataforma"
import { EncabezadoSeccion, Paginacion } from "./comunes"
import { EsqueletoLista, EstadoError, EstadoVacio } from "./estados-lista"
import { etiquetaEstadoCuenta, InsigniaEstadoCuenta } from "./insignias"
import { type Columna, TablaResponsiva } from "./tabla-responsiva"

export interface ListaEmpresasProps extends EstadoLista {
  empresas: EmpresaResumen[]
  planes: string[]
  hrefEmpresa: (id: string) => string
  porPagina?: number
}

const columnas: Columna<EmpresaResumen>[] = [
  { id: "nombre", encabezado: "Nombre", principal: true, celda: (e) => e.nombre },
  { id: "plan", encabezado: "Plan", celda: (e) => e.plan },
  { id: "estado", encabezado: "Estado", celda: (e) => <InsigniaEstadoCuenta estado={e.estado} /> },
  {
    id: "uso",
    encabezado: "Uso del mes",
    celda: (e) => {
      const cerca = e.limiteTrabajos > 0 && e.trabajosMes / e.limiteTrabajos >= 0.9
      return (
        <span className={cerca ? "font-medium text-warning tabular-nums" : "tabular-nums"}>
          {e.trabajosMes}/{e.limiteTrabajos}
        </span>
      )
    },
  },
  { id: "miembros", encabezado: "Miembros", alinear: "derecha", celda: (e) => e.miembros },
  { id: "ultimo", encabezado: "Último ingreso", celda: (e) => formatoFecha(e.ultimoIngreso) },
  { id: "alta", encabezado: "Alta", celda: (e) => formatoFecha(e.alta) },
]

const TODOS = "todos"

export function ListaEmpresas({ empresas, planes, hrefEmpresa, porPagina = 10, cargando, error, onReintentar }: ListaEmpresasProps) {
  const [busqueda, setBusqueda] = React.useState("")
  const [estado, setEstado] = React.useState<string>(TODOS)
  const [plan, setPlan] = React.useState<string>(TODOS)
  const [pagina, setPagina] = React.useState(1)

  const filtradas = React.useMemo(() => {
    const q = busqueda.trim().toLocaleLowerCase("es-CL")
    return empresas.filter(
      (e) =>
        (estado === TODOS || e.estado === estado) &&
        (plan === TODOS || e.plan === plan) &&
        (!q || e.nombre.toLocaleLowerCase("es-CL").includes(q)),
    )
  }, [empresas, busqueda, estado, plan])

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / porPagina))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = filtradas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina)
  const hayFiltros = busqueda || estado !== TODOS || plan !== TODOS

  function limpiar() {
    setBusqueda("")
    setEstado(TODOS)
    setPlan(TODOS)
    setPagina(1)
  }

  return (
    <>
      <EncabezadoSeccion titulo="Empresas" descripcion="Todas las empresas suscritas, en prueba o suspendidas." />

      <div role="search" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="empresas-buscar">Buscar</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="empresas-buscar"
              type="search"
              placeholder="Nombre de la empresa"
              className="bg-card pl-9"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value)
                setPagina(1)
              }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="empresas-estado">Estado</Label>
            <Select value={estado} onValueChange={(v) => { setEstado(v); setPagina(1) }}>
              <SelectTrigger id="empresas-estado" className="w-full bg-card sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos</SelectItem>
                {(Object.keys(etiquetaEstadoCuenta) as EstadoCuenta[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {etiquetaEstadoCuenta[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="empresas-plan">Plan</Label>
            <Select value={plan} onValueChange={(v) => { setPlan(v); setPagina(1) }}>
              <SelectTrigger id="empresas-plan" className="w-full bg-card sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos</SelectItem>
                {planes.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <EsqueletoLista columnas={7} />
      ) : empresas.length === 0 ? (
        <EstadoVacio icono={Building2} titulo="Todavía no hay empresas" texto="Cuando una empresa cree su cuenta aparecerá aquí." />
      ) : filtradas.length === 0 ? (
        <EstadoVacio
          icono={Search}
          titulo="Ninguna empresa coincide con los filtros"
          texto="Prueba con otro nombre o quita algún filtro."
          accion={
            hayFiltros ? (
              <Button variant="outline" size="sm" onClick={limpiar}>
                Quitar filtros
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <TablaResponsiva etiqueta="Empresas" filas={visibles} columnas={columnas} clave={(e) => e.id} hrefFila={(e) => hrefEmpresa(e.id)} />
          <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} total={filtradas.length} porPagina={porPagina} onCambiar={setPagina} />
        </>
      )}
    </>
  )
}
