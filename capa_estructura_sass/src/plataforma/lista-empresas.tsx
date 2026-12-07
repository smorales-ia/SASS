"use client";

/**
 * Empresas de la plataforma (RF-15, desde `v0/plataforma`): tabla, búsqueda y filtros que filtra el núcleo (S6: la
 * búsqueda se envía al pulsar Enter y cada filtro al cambiarlo), 10 por página, vacío y sin resultados.
 */
import * as React from "react";
import { Search } from "lucide-react";
import type { EmpresaResumen, EstadoCuenta, FiltroEmpresas, Plan } from "@capabase/core/client";

import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { formatoFecha } from "../lib/formato";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { EncabezadoSeccion, Paginacion } from "./comunes";
import { etiquetaEstadoCuenta, InsigniaEstadoCuenta } from "./insignias";
import { type Columna, TablaResponsiva } from "./tabla-responsiva";

export interface ListaEmpresasProps {
  empresas: EmpresaResumen[];
  /** Los planes del catálogo: el filtro «Plan» envía su id y muestra su nombre. */
  planes: Plan[];
  hrefEmpresa: (id: string) => string;
  /** Pide la lista al núcleo con estos filtros (sin los vacíos). */
  onFiltrar?: (filtro: FiltroEmpresas) => void;
  porPagina?: number;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

const TODOS = "todos";

const fechaOSinRegistro = (iso?: string) => (iso ? formatoFecha(iso) : "Sin registro");

const columnas: Columna<EmpresaResumen>[] = [
  { id: "nombre", encabezado: "Nombre", principal: true, celda: (e) => e.nombre },
  { id: "plan", encabezado: "Plan", celda: (e) => e.plan || "Sin plan" },
  { id: "estado", encabezado: "Estado", celda: (e) => <InsigniaEstadoCuenta estado={e.estado} /> },
  {
    id: "uso",
    encabezado: "Uso del mes",
    celda: (e) => {
      const limite = e.limiteTrabajos;
      const cerca = limite !== null && limite > 0 && e.trabajosMes * 10 >= limite * 9;
      return (
        <span className={cerca ? "font-medium text-warning tabular-nums" : "tabular-nums"}>
          {e.trabajosMes}/{limite ?? "Sin límite"}
        </span>
      );
    },
  },
  { id: "miembros", encabezado: "Miembros", alinear: "derecha", celda: (e) => e.miembros },
  { id: "ultimo", encabezado: "Último ingreso", celda: (e) => fechaOSinRegistro(e.ultimoIngreso) },
  { id: "alta", encabezado: "Alta", celda: (e) => fechaOSinRegistro(e.alta) },
];

/** Los filtros con valor, como los pide el núcleo. */
function filtroDe(q: string, estado: string, plan: string): FiltroEmpresas {
  return {
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(estado !== TODOS ? { estado } : {}),
    ...(plan !== TODOS ? { plan } : {}),
  };
}

export function ListaEmpresas({ empresas, planes, hrefEmpresa, onFiltrar, porPagina = 10, cargando, error, onReintentar }: ListaEmpresasProps) {
  const [busqueda, setBusqueda] = React.useState("");
  const [estado, setEstado] = React.useState<string>(TODOS);
  const [plan, setPlan] = React.useState<string>(TODOS);
  /** Los filtros de la última lectura: distinguen «no hay empresas» de «ninguna coincide». */
  const [aplicados, setAplicados] = React.useState<FiltroEmpresas>({});
  const [pagina, setPagina] = React.useState(1);

  function aplicar(filtro: FiltroEmpresas) {
    setAplicados(filtro);
    setPagina(1);
    onFiltrar?.(filtro);
  }

  const totalPaginas = Math.max(1, Math.ceil(empresas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = empresas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);
  const hayFiltros = Object.keys(aplicados).length > 0;

  function limpiar() {
    setBusqueda("");
    setEstado(TODOS);
    setPlan(TODOS);
    aplicar({});
  }

  return (
    <>
      <EncabezadoSeccion titulo="Empresas" descripcion="Todas las empresas suscritas, en prueba o suspendidas." />

      <div role="search" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <form
          className="flex flex-1 flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            aplicar(filtroDe(busqueda, estado, plan));
          }}
        >
          <Label htmlFor="empresas-buscar">Buscar</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="empresas-buscar"
              type="search"
              placeholder="Nombre de la empresa"
              aria-describedby="empresas-buscar-ayuda"
              className="bg-card pl-9"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <p id="empresas-buscar-ayuda" className="sr-only">
            Pulsa Enter para buscar.
          </p>
        </form>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="empresas-estado">Estado</Label>
            <Select
              value={estado}
              onValueChange={(v) => {
                setEstado(v);
                aplicar(filtroDe(busqueda, v, plan));
              }}
            >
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
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="empresas-plan">Plan</Label>
            <Select
              value={plan}
              onValueChange={(v) => {
                setPlan(v);
                aplicar(filtroDe(busqueda, estado, v));
              }}
            >
              <SelectTrigger id="empresas-plan" className="w-full bg-card sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos</SelectItem>
                {planes.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <ListaCargando etiqueta="Cargando empresas…" />
      ) : empresas.length === 0 && !hayFiltros ? (
        <ListaVacia titulo="Todavía no hay empresas" texto="Cuando una empresa cree su cuenta aparecerá aquí." />
      ) : empresas.length === 0 ? (
        <ListaVacia titulo="Ninguna empresa coincide con los filtros" texto="Prueba con otro nombre o quita algún filtro.">
          <Button variant="outline" size="sm" onClick={limpiar}>
            Quitar filtros
          </Button>
        </ListaVacia>
      ) : (
        <>
          <TablaResponsiva etiqueta="Empresas" filas={visibles} columnas={columnas} clave={(e) => e.id} hrefFila={(e) => hrefEmpresa(e.id)} />
          <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} total={empresas.length} porPagina={porPagina} onCambiar={setPagina} />
        </>
      )}
    </>
  );
}
