"use client";

/**
 * Mensajes de la página de contacto en la consola (RF-54): nombre, correo, empresa, teléfono, mensaje, fecha y estado
 * de cada uno, del más nuevo al más viejo, con «Marcar respondido» en los pendientes. Marcar no borra nada ni se puede
 * confundir con otra acción, por eso no pide confirmación (S7). Tabla en pantallas anchas y tarjetas en las angostas.
 */
import * as React from "react";
import { Check } from "lucide-react";
import type { Contacto } from "@capabase/core/client";

import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { BotonAccion, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { formatoFecha } from "../lib/formato";
import { EncabezadoSeccion } from "./comunes";
import { Insignia } from "./insignias";
import { type Columna, TablaResponsiva } from "./tabla-responsiva";

export interface ListaContactosProps {
  contactos: Contacto[];
  /** Marca un mensaje como respondido; con error, lanza su mensaje */
  onMarcar: (id: string) => Promise<void>;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

const idNombre = (c: Contacto) => `contacto-${c.id}-nombre`;

export function ListaContactos({ contactos, onMarcar, cargando, error, onReintentar }: ListaContactosProps) {
  const columnas: Columna<Contacto>[] = [
    { id: "nombre", encabezado: "Nombre", principal: true, celda: (c) => <span id={idNombre(c)}>{c.nombre}</span> },
    { id: "correo", encabezado: "Correo", className: "lg:min-w-48", celda: (c) => <span className="break-words">{c.correo}</span> },
    { id: "empresa", encabezado: "Empresa", celda: (c) => c.empresa },
    { id: "telefono", encabezado: "Teléfono", celda: (c) => <span className="whitespace-nowrap">{c.telefono || "Sin teléfono"}</span> },
    { id: "mensaje", encabezado: "Mensaje", className: "lg:max-w-md", celda: (c) => <span className="whitespace-pre-wrap break-words">{c.mensaje}</span> },
    { id: "creado", encabezado: "Fecha", celda: (c) => <span className="whitespace-nowrap">{formatoFecha(c.creado)}</span> },
    {
      id: "estado",
      encabezado: "Estado",
      celda: (c) => (c.respondido ? <Insignia tono="exito">Respondido</Insignia> : <Insignia tono="aviso">Pendiente</Insignia>),
    },
  ];

  return (
    <>
      <EncabezadoSeccion titulo="Contactos" descripcion="Mensajes recibidos desde la página de contacto." />

      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <ListaCargando etiqueta="Cargando mensajes…" />
      ) : contactos.length === 0 ? (
        <ListaVacia titulo="Todavía no hay mensajes de contacto" texto="Los mensajes que lleguen desde la página de contacto aparecerán aquí." />
      ) : (
        <TablaResponsiva
          etiqueta="Mensajes de contacto"
          filas={contactos}
          columnas={columnas}
          clave={(c) => c.id}
          acciones={(c) => (c.respondido ? null : <MarcarRespondido contacto={c} onMarcar={onMarcar} />)}
        />
      )}
    </>
  );
}

/** «Marcar respondido» de un mensaje: en vuelo dice «Marcando…»; con error, el texto va junto al botón (Regla D) */
function MarcarRespondido({ contacto, onMarcar }: { contacto: Contacto; onMarcar: (id: string) => Promise<void> }) {
  const { pendiente, error, ejecutar } = useAccion<string>(onMarcar);
  return (
    <div className="flex w-full flex-col items-stretch gap-2 lg:items-end">
      <BotonAccion
        variant="outline"
        size="sm"
        className="h-8 w-full lg:w-auto"
        pendiente={pendiente}
        textoPendiente="Marcando…"
        aria-describedby={idNombre(contacto)}
        onClick={() => void ejecutar(contacto.id)}
      >
        <Check aria-hidden="true" />
        Marcar respondido
      </BotonAccion>
      <MensajeError mensaje={error} className="text-left" />
    </div>
  );
}
