"use client";

/**
 * Sección «Carpeta de entrega» de Empresa (#67 RF-77), solo para un admin y dibujada por props (`estado` = `GET
 * carpeta`). Muestra dónde se guardan los documentos: en la carpeta interna (con el nombre de la carpeta y «Conectar
 * OneDrive» o «Conectar Google Drive», solo los disponibles), conectada (con «Desconectar») o con el acceso vencido (con
 * «Conectar de nuevo»). Conectar redirige al proveedor y el botón sigue en vuelo hasta que la pantalla cambie (Regla D,
 * `mantenerTrasExito`). Sin proveedores disponibles y sin conexión, no pinta nada. Textos: respuesta RF-77 · P1.
 */
import * as React from "react";
import { type EstadoCarpeta, NOMBRE_PROVEEDOR_CARPETA, type ProveedorCarpeta } from "@capabase/core/client";

import { BotonAccion, Campo, MensajeError } from "../../comun/piezas";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { useAccion } from "../../comun/use-accion";
import { formatoFechaLarga } from "../../lib/formato";

export interface SeccionCarpetaProps {
  estado: EstadoCarpeta;
  /** Pide la URL de autorización del proveedor (`api.connectFolder`) */
  onConectar: (proveedor: ProveedorCarpeta, carpeta: string) => Promise<{ url: string }>;
  /** Desconecta (`api.disconnectFolder`); quien la pasa actualiza `estado` */
  onDesconectar: () => Promise<unknown>;
}

/** Título de la sección; el contenedor lo reutiliza en su estado de error */
export const TITULO_CARPETA = "Carpeta de entrega";
const DESCRIPCION = "Dónde se guardan los documentos aprobados y las copias de los archivos que subes.";

export function SeccionCarpeta({ estado, onConectar, onDesconectar }: SeccionCarpetaProps) {
  // la vuelta del proveedor cambia de pantalla: el botón sigue en vuelo hasta entonces (Regla D)
  const [enVuelo, setEnVuelo] = React.useState<ProveedorCarpeta | null>(null);
  const conectar = useAccion<{ proveedor: ProveedorCarpeta; carpeta: string }>(
    async ({ proveedor, carpeta }) => {
      setEnVuelo(proveedor);
      try {
        const { url } = await onConectar(proveedor, carpeta);
        globalThis.location.assign(url);
      } catch (e) {
        setEnVuelo(null);
        throw e;
      }
    },
    { mantenerTrasExito: true },
  );
  const desconectar = useAccion<void>(async () => {
    await onDesconectar();
  });
  const ocupado = conectar.pendiente || desconectar.pendiente;
  const error = conectar.error ?? desconectar.error;

  if (estado.estado === null || estado.proveedor === "interna") {
    if (!estado.disponibles.length) return null;
    return <FormularioConectar disponibles={estado.disponibles} enVuelo={conectar.pendiente ? enVuelo : null} ocupado={ocupado} error={error} onConectar={(proveedor, carpeta) => void conectar.ejecutar({ proveedor, carpeta })} />;
  }

  const nombre = NOMBRE_PROVEEDOR_CARPETA[estado.proveedor];
  const carpeta = estado.carpeta ?? "";
  const vencida = estado.estado === "vencida";
  return (
    <TarjetaSeccion
      titulo={TITULO_CARPETA}
      descripcion={DESCRIPCION}
      pie={
        <>
          <MensajeError mensaje={error} className="sm:mr-auto" />
          <BotonAccion variant="outline" className="sm:w-auto" pendiente={desconectar.pendiente} textoPendiente="Desconectando…" disabled={ocupado} onClick={() => void desconectar.ejecutar()}>
            Desconectar
          </BotonAccion>
          {vencida ? (
            <BotonAccion className="sm:w-auto" pendiente={conectar.pendiente} textoPendiente="Conectando…" disabled={ocupado} onClick={() => void conectar.ejecutar({ proveedor: estado.proveedor as ProveedorCarpeta, carpeta })}>
              Conectar de nuevo
            </BotonAccion>
          ) : null}
        </>
      }
    >
      {vencida ? (
        <p className="text-sm leading-relaxed text-pretty">El acceso a {nombre} venció. Los documentos se guardan en la carpeta interna hasta que la conectes de nuevo.</p>
      ) : (
        <div className="flex flex-col gap-1 text-sm leading-relaxed">
          <p className="break-words text-pretty">
            Conectada a {nombre} en la carpeta «{carpeta}».
          </p>
          {estado.conectadaPor ? (
            <p className="break-words text-muted-foreground">
              La conectó {estado.conectadaPor}
              {estado.conectadaEn ? ` el ${formatoFechaLarga(estado.conectadaEn)}` : ""}.
            </p>
          ) : null}
        </div>
      )}
    </TarjetaSeccion>
  );
}

function FormularioConectar({
  disponibles,
  enVuelo,
  ocupado,
  error,
  onConectar,
}: {
  disponibles: ProveedorCarpeta[];
  enVuelo: ProveedorCarpeta | null;
  ocupado: boolean;
  error: string | null;
  onConectar: (proveedor: ProveedorCarpeta, carpeta: string) => void;
}) {
  const [carpeta, setCarpeta] = React.useState("");
  const vacia = !carpeta.trim();
  return (
    <TarjetaSeccion
      titulo={TITULO_CARPETA}
      descripcion={DESCRIPCION}
      pie={
        <>
          <MensajeError mensaje={error} className="sm:mr-auto" />
          {disponibles.map((p) => (
            <BotonAccion key={p} variant="outline" className="sm:w-auto" pendiente={enVuelo === p} textoPendiente="Conectando…" disabled={ocupado || vacia} onClick={() => onConectar(p, carpeta.trim())}>
              Conectar {NOMBRE_PROVEEDOR_CARPETA[p]}
            </BotonAccion>
          ))}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-pretty">Los documentos se guardan en la carpeta interna.</p>
        <div className="sm:max-w-sm">
          <Campo
            id="carpeta-nombre"
            etiqueta="Nombre de la carpeta"
            value={carpeta}
            maxLength={120}
            disabled={ocupado}
            onChange={(e) => setCarpeta(e.target.value)}
          />
        </div>
      </div>
    </TarjetaSeccion>
  );
}
