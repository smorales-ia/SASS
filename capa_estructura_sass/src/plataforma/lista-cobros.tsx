"use client";

/**
 * Cobros de todas las empresas (RF-16, RF-22, desde `v0/plataforma`): filtros por estado y período que filtra el núcleo
 * (S6), registrar la factura (folio y PDF) de todo cobro pagado sin factura y anular con motivo un cobro manual. El tope
 * del PDF lo decide el núcleo.
 */
import * as React from "react";
import Link from "next/link";
import { FileUp, XCircle } from "lucide-react";
import type { Cobro, CobroConsola, FiltroCobros } from "@capabase/core/client";

import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { formatoFechaLarga, formatoMonto, formatoPeriodo } from "../lib/formato";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { CampoConEtiqueta, EncabezadoSeccion } from "./comunes";
import { DialogoAccion } from "./dialogo-accion";
import { etiquetaEstadoCobro, Insignia, InsigniaEstadoCobro } from "./insignias";
import { type Columna, TablaResponsiva } from "./tabla-responsiva";

export interface DatosFactura {
  cobroId: string;
  folio: string;
  archivo: File;
}
export interface DatosAnularCobro {
  cobroId: string;
  motivo: string;
}

export interface ListaCobrosProps {
  cobros: CobroConsola[];
  hrefEmpresa: (id: string) => string;
  onRegistrarFactura: (d: DatosFactura) => Promise<void>;
  onAnular: (d: DatosAnularCobro) => Promise<void>;
  /** Pide la lista al núcleo con estos filtros (sin los vacíos). */
  onFiltrar?: (filtro: FiltroCobros) => void;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

const TODOS = "todos";

const esManual = (c: CobroConsola) => !c.proveedor || c.proveedor === "manual";
const esPdf = (f: File) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
const describir = (c: CobroConsola) => [c.empresa || "Empresa sin nombre", formatoMonto(c.monto, c.moneda), c.periodo ? formatoPeriodo(c.periodo) : null].filter(Boolean).join(" · ");

function filtroDe(estado: string, periodo: string): FiltroCobros {
  return { ...(estado !== TODOS ? { estado } : {}), ...(/^\d{4}-\d{2}$/.test(periodo) ? { periodo } : {}) };
}

export function ListaCobros({ cobros, hrefEmpresa, onRegistrarFactura, onAnular, onFiltrar, cargando, error, onReintentar }: ListaCobrosProps) {
  const [estado, setEstado] = React.useState(TODOS);
  const [periodo, setPeriodo] = React.useState("");
  const [aplicados, setAplicados] = React.useState<FiltroCobros>({});
  const [dialogo, setDialogo] = React.useState<{ tipo: "factura" | "anular"; cobro: CobroConsola } | null>(null);
  const [folio, setFolio] = React.useState("");
  const [archivo, setArchivo] = React.useState<File | null>(null);

  function aplicar(filtro: FiltroCobros) {
    setAplicados(filtro);
    onFiltrar?.(filtro);
  }

  function abrir(tipo: "factura" | "anular", cobro: CobroConsola) {
    setFolio("");
    setArchivo(null);
    setDialogo({ tipo, cobro });
  }

  const errorArchivo = archivo && !esPdf(archivo) ? "El archivo debe ser un PDF. Exporta la factura como PDF y vuelve a subirla." : null;
  const hayFiltros = Object.keys(aplicados).length > 0;

  const columnas: Columna<CobroConsola>[] = [
    {
      id: "empresa",
      encabezado: "Empresa",
      principal: true,
      celda: (c) => (
        <Link
          href={hrefEmpresa(c.orgId)}
          className="font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {c.empresa || "Empresa sin nombre"}
        </Link>
      ),
    },
    { id: "fecha", encabezado: "Fecha", celda: (c) => formatoFechaLarga(c.fecha) },
    { id: "periodo", encabezado: "Período", celda: (c) => (c.periodo ? formatoPeriodo(c.periodo) : "Sin período") },
    { id: "monto", encabezado: "Monto", alinear: "derecha", celda: (c) => formatoMonto(c.monto, c.moneda) },
    {
      id: "estado",
      encabezado: "Estado",
      celda: (c) => (
        <span className="flex flex-wrap gap-1">
          <InsigniaEstadoCobro estado={c.estado} />
          {esManual(c) ? <Insignia>Manual</Insignia> : null}
        </span>
      ),
    },
    { id: "folio", encabezado: "Folio", celda: (c) => c.factura?.folio ?? <span className="text-muted-foreground">Sin factura</span> },
  ];

  return (
    <>
      <EncabezadoSeccion
        titulo="Cobros"
        descripcion="Cobros automáticos y pagos registrados a mano. Solo los cobros manuales se pueden anular."
      />

      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:flex">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="cobros-estado">Estado</Label>
          <Select
            value={estado}
            onValueChange={(v) => {
              setEstado(v);
              aplicar(filtroDe(v, periodo));
            }}
          >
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
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="cobros-periodo">Período</Label>
          <Input
            id="cobros-periodo"
            type="month"
            className="w-full bg-card sm:w-48"
            value={periodo}
            onChange={(e) => {
              setPeriodo(e.target.value);
              aplicar(filtroDe(estado, e.target.value));
            }}
          />
        </div>
      </div>

      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <ListaCargando etiqueta="Cargando cobros…" />
      ) : cobros.length === 0 && !hayFiltros ? (
        <ListaVacia titulo="Todavía no hay cobros" texto="Los cobros aparecerán aquí cuando las empresas empiecen a pagar." />
      ) : cobros.length === 0 ? (
        <ListaVacia titulo="Ningún cobro coincide con los filtros" texto="Prueba con otro estado o período.">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEstado(TODOS);
              setPeriodo("");
              aplicar({});
            }}
          >
            Quitar filtros
          </Button>
        </ListaVacia>
      ) : (
        <TablaResponsiva
          etiqueta="Cobros"
          filas={cobros}
          columnas={columnas}
          clave={(c) => c.id}
          acciones={(c) => {
            const factura = c.estado === "pagado" && !c.factura;
            const anular = esManual(c) && c.estado !== "anulado";
            if (!factura && !anular) return null;
            return (
              <div className="flex flex-wrap gap-2 lg:justify-end">
                {factura ? (
                  <Button variant="outline" size="sm" onClick={() => abrir("factura", c)} aria-label={`Registrar factura del cobro de ${c.empresa}`}>
                    <FileUp aria-hidden="true" />
                    Registrar factura
                  </Button>
                ) : null}
                {anular ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => abrir("anular", c)}
                    aria-label={`Anular cobro de ${c.empresa}`}
                  >
                    <XCircle aria-hidden="true" />
                    Anular
                  </Button>
                ) : null}
              </div>
            );
          }}
        />
      )}

      <DialogoAccion
        idBase="factura"
        abierto={dialogo?.tipo === "factura"}
        onCambio={(v) => {
          if (!v) setDialogo(null);
        }}
        conMotivo={false}
        titulo="Registrar factura"
        descripcion={dialogo ? describir(dialogo.cobro) : undefined}
        textoBoton="Registrar factura"
        textoPendiente="Subiendo…"
        valido={/^\d+$/.test(folio) && !!archivo && !errorArchivo}
        onEnviar={async () => {
          if (dialogo && archivo) await onRegistrarFactura({ cobroId: dialogo.cobro.id, folio, archivo });
        }}
      >
        <CampoConEtiqueta id="factura-folio" etiqueta="Folio">
          <Input id="factura-folio" inputMode="numeric" value={folio} onChange={(e) => setFolio(e.target.value.replace(/\D/g, ""))} />
        </CampoConEtiqueta>
        <CampoConEtiqueta id="factura-pdf" etiqueta="Factura en PDF">
          <Input
            id="factura-pdf"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
            aria-invalid={!!errorArchivo || undefined}
            className="file:mr-3 file:text-foreground"
          />
        </CampoConEtiqueta>
        {errorArchivo ? (
          <p role="alert" className="text-sm text-destructive">
            {errorArchivo}
          </p>
        ) : null}
      </DialogoAccion>

      <DialogoAccion
        idBase="anular"
        abierto={dialogo?.tipo === "anular"}
        onCambio={(v) => {
          if (!v) setDialogo(null);
        }}
        titulo="Anular cobro manual"
        descripcion={dialogo ? `Vas a anular el cobro de ${describir(dialogo.cobro)}. No se puede deshacer.` : undefined}
        textoBoton="Anular cobro"
        textoPendiente="Anulando…"
        destructivo
        onEnviar={async (motivo) => {
          if (dialogo) await onAnular({ cobroId: dialogo.cobro.id, motivo });
        }}
      />
    </>
  );
}
