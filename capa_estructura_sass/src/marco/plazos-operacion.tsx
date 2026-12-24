"use client";

/**
 * Sección «Plazos y vencimientos» de una operación (#66 RF-72), que cada nicho monta en su página de la operación. Pide
 * `GET jobs/:id/plazos` al montar: los tipos que declara el pack, con su fecha o vacíos, y las fechas que agregó la
 * persona. Con `puedeEditar` cada fecha es un campo y se guarda la lista entera (`PUT jobs/:id/plazos`); sin permiso se
 * ve la lista, con «______» en la fecha que falta. Ninguna fecha se propone desde los documentos.
 */
import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, type PlazoOperacion } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../comun/estados-lista";
import { BotonAccion, Campo, MensajeError } from "../comun/piezas";
import { TarjetaSeccion } from "../comun/tarjeta-seccion";
import { useAccion } from "../comun/use-accion";
import { formatoFechaLarga } from "../lib/formato";
import { Button } from "../ui/button";

export interface PlazosOperacionProps {
  jobId: string;
  /** Editor o admin: los campos y el guardado. La pantalla no decide permisos: el servidor responde 403 igual. */
  puedeEditar: boolean;
}

const TITULO = "Plazos y vencimientos";
const DESCRIPCION = "Fechas con vencimiento de esta operación. Una fecha que no está en los documentos queda vacía.";
const SIN_DATO = "______";
/** Tope de fechas agregadas por operación (respuesta RF-72 · P2); el servidor lo valida igual */
const MAX_AGREGADAS = 20;

export function PlazosOperacion({ jobId, puedeEditar }: PlazosOperacionProps) {
  const { estado, recargar } = useCarga(() => api.jobPlazos(jobId));

  if (estado.tipo === "cargando") {
    return (
      <TarjetaSeccion titulo={TITULO} descripcion={DESCRIPCION}>
        <ListaCargando etiqueta="Cargando los plazos" filas={2} />
      </TarjetaSeccion>
    );
  }
  if (estado.tipo === "error") {
    return (
      <TarjetaSeccion titulo={TITULO} descripcion={DESCRIPCION}>
        <ListaError mensaje={estado.mensaje} onReintentar={recargar} />
      </TarjetaSeccion>
    );
  }
  return puedeEditar ? <FormPlazos jobId={jobId} plazos={estado.datos.plazos} /> : <ListaPlazos plazos={estado.datos.plazos} />;
}

function ListaPlazos({ plazos }: { plazos: PlazoOperacion[] }) {
  return (
    <TarjetaSeccion titulo={TITULO} descripcion={DESCRIPCION}>
      <dl className="flex flex-col gap-3 text-sm">
        {plazos.map((p) => (
          <div key={p.id} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="break-words text-muted-foreground">{p.nombre}</dt>
            <dd className="font-medium break-words">{p.fecha ? formatoFechaLarga(p.fecha) : SIN_DATO}</dd>
          </div>
        ))}
      </dl>
    </TarjetaSeccion>
  );
}

/** Una fila del formulario: la de un tipo del pack (`tipo`) o una agregada (`id` si ya está guardada) */
interface Fila {
  clave: string;
  tipo?: string;
  id?: string;
  nombre: string;
  fecha: string;
}

const filasDe = (plazos: PlazoOperacion[]): Fila[] =>
  plazos.map((p) => (p.tipo !== undefined ? { clave: p.id, tipo: p.tipo, nombre: p.nombre, fecha: p.fecha ?? "" } : { clave: p.id, id: p.id, nombre: p.nombre, fecha: p.fecha ?? "" }));

function FormPlazos({ jobId, plazos }: { jobId: string; plazos: PlazoOperacion[] }) {
  const [filas, setFilas] = React.useState<Fila[]>(() => filasDe(plazos));
  const nuevas = React.useRef(0);
  const guardar = useAccion<Fila[]>(async (lista) => {
    const cuerpo = lista.map((f) => (f.tipo !== undefined ? { tipo: f.tipo, fecha: f.fecha || null } : { ...(f.id ? { id: f.id } : {}), nombre: f.nombre, fecha: f.fecha || null }));
    const r = await api.saveJobPlazos(jobId, cuerpo);
    setFilas(filasDe(r.plazos));
  });

  const cambiar = (clave: string, cambio: Partial<Fila>) => setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, ...cambio } : f)));
  const agregadas = filas.filter((f) => f.tipo === undefined).length;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (await guardar.ejecutar(filas)) toast.success("Plazos guardados");
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo={TITULO}
        descripcion={DESCRIPCION}
        pie={
          <>
            <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
            <BotonAccion type="submit" className="w-full sm:w-auto" pendiente={guardar.pendiente} textoPendiente="Guardando…">
              Guardar plazos
            </BotonAccion>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          {filas.map((f) =>
            f.tipo !== undefined ? (
              <div key={f.clave} className="sm:max-w-xs">
                <Campo id={`plazo-${f.clave}`} etiqueta={f.nombre} type="date" value={f.fecha} onChange={(e) => cambiar(f.clave, { fecha: e.target.value })} />
              </div>
            ) : (
              <div key={f.clave} className="flex flex-col gap-3 rounded-md border p-3 sm:flex-row sm:items-end">
                <div className="min-w-0 sm:flex-1">
                  <Campo id={`plazo-${f.clave}-nombre`} etiqueta="Nombre de la fecha" value={f.nombre} maxLength={80} onChange={(e) => cambiar(f.clave, { nombre: e.target.value })} />
                </div>
                <div className="min-w-0 sm:w-48">
                  <Campo id={`plazo-${f.clave}-fecha`} etiqueta="Fecha" type="date" value={f.fecha} onChange={(e) => cambiar(f.clave, { fecha: e.target.value })} />
                </div>
                <Button type="button" variant="ghost" className="h-10 w-full sm:w-auto" onClick={() => setFilas((fs) => fs.filter((x) => x.clave !== f.clave))}>
                  <Trash2 aria-hidden="true" />
                  Quitar
                </Button>
              </div>
            ),
          )}
          <div>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full sm:w-auto"
              disabled={agregadas >= MAX_AGREGADAS}
              onClick={() => {
                nuevas.current += 1;
                setFilas((fs) => [...fs, { clave: `nueva-${nuevas.current}`, nombre: "", fecha: "" }]);
              }}
            >
              <Plus aria-hidden="true" />
              Agregar fecha
            </Button>
          </div>
        </div>
      </TarjetaSeccion>
    </form>
  );
}
