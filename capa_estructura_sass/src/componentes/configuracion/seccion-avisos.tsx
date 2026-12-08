"use client";

import * as React from "react";
import { Loader2, Lock } from "lucide-react";
import { toast } from "sonner";

import { ListaVacia } from "../../comun/estados-lista";
import { MensajeError } from "../../comun/piezas";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { mensajeDeError } from "../../comun/use-accion";
import { Switch } from "../../ui/switch";

/** Una fila de las preferencias: el evento con su rótulo ya resuelto. */
export interface FilaAviso {
  evento: string;
  rotulo: string;
  correo: boolean;
  /** Seguridad y cobro: siempre se envían (RF-27). */
  bloqueado: boolean;
}

export interface SeccionAvisosProps {
  productName: string;
  preferencias: FilaAviso[];
  onCambiarPreferencia: (evento: string, correo: boolean) => Promise<void>;
}

/** Avisos por correo: un interruptor por evento, con guardado inmediato. */
export function SeccionAvisos({ productName, preferencias, onCambiarPreferencia }: SeccionAvisosProps) {
  return (
    <TarjetaSeccion
      titulo="Avisos por correo"
      descripcion={`Elige qué avisos de ${productName} quieres recibir también en tu correo. Dentro de la aplicación siempre verás todos.`}
    >
      {preferencias.length === 0 ? (
        <ListaVacia titulo="No hay avisos configurables" texto="Cuando existan avisos que puedas elegir, aparecerán aquí." />
      ) : (
        <ul className="flex flex-col divide-y" aria-label="Preferencias de avisos">
          {preferencias.map((p) => (
            <FilaPreferencia key={p.evento} preferencia={p} onCambiar={onCambiarPreferencia} />
          ))}
        </ul>
      )}
    </TarjetaSeccion>
  );
}

function FilaPreferencia({ preferencia, onCambiar }: { preferencia: FilaAviso; onCambiar: SeccionAvisosProps["onCambiarPreferencia"] }) {
  const [valorPendiente, setValorPendiente] = React.useState<boolean | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const id = `aviso-${preferencia.evento}`;
  const marcado = preferencia.bloqueado ? true : (valorPendiente ?? preferencia.correo);

  async function cambiar(valor: boolean) {
    setValorPendiente(valor);
    setError(null);
    try {
      await onCambiar(preferencia.evento, valor);
      toast.success("Preferencia guardada");
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setValorPendiente(null);
    }
  }

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            {preferencia.rotulo}
          </label>
          {preferencia.bloqueado ? (
            <p id={`${id}-bloqueo`} className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Lock className="size-3.5 shrink-0" aria-hidden="true" />
              Siempre se envía: es de seguridad o de cobro
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          {valorPendiente !== null ? (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Guardando…
            </span>
          ) : null}
          <span className="text-sm text-muted-foreground" aria-hidden="true">
            Correo
          </span>
          <Switch
            id={id}
            checked={marcado}
            disabled={preferencia.bloqueado || valorPendiente !== null}
            onCheckedChange={(v) => void cambiar(v)}
            aria-describedby={preferencia.bloqueado ? `${id}-bloqueo` : undefined}
            aria-label={`Correo: ${preferencia.rotulo}`}
          />
        </div>
      </div>
      <MensajeError mensaje={error} />
    </li>
  );
}
