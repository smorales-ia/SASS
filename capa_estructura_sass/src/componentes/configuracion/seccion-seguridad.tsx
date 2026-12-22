"use client";

import * as React from "react";
import { Laptop, LogOut, Smartphone } from "lucide-react";
import { toast } from "sonner";

import type { SesionActiva } from "@capabase/core/client";
import { ConfirmarAccion } from "../../comun/confirmar-accion";
import { ListaVacia } from "../../comun/estados-lista";
import { BotonAccion, MensajeError } from "../../comun/piezas";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { useAccion } from "../../comun/use-accion";
import { formatoFecha } from "../../lib/formato";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Label } from "../../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";

export interface SeccionSeguridadProps {
  productName: string;
  sesiones: SesionActiva[];
  onCerrarSesion: (sesionId: string) => Promise<void>;
  onCerrarDemas: () => Promise<void>;
  /** Tarjeta «Cierre por inactividad» (RF-52); sin ella, solo las sesiones. */
  inactividad?: TarjetaInactividadProps;
}

function esMovil(dispositivo: string) {
  return /iphone|android|ipad|móvil|movil/i.test(dispositivo);
}

/** Seguridad: las sesiones activas de la persona y, si se da, el cierre por inactividad de la empresa (RF-52). */
export function SeccionSeguridad({ inactividad, ...sesiones }: SeccionSeguridadProps) {
  return (
    <div className="flex flex-col gap-6">
      <TarjetaSesiones {...sesiones} />
      {inactividad ? <TarjetaInactividad {...inactividad} /> : null}
    </div>
  );
}

/** Plazos que la empresa puede elegir (RF-52), en minutos; `0` = nunca. */
const PLAZOS: { minutos: number; etiqueta: string }[] = [
  { minutos: 30, etiqueta: "30 minutos" },
  { minutos: 60, etiqueta: "1 hora" },
  { minutos: 480, etiqueta: "8 horas" },
  { minutos: 0, etiqueta: "Nunca" },
];
/** Plazo de una empresa que no tiene uno guardado (RF-52). */
const PLAZO_POR_OMISION = 480;

/** El plazo guardado de la empresa; sin un valor de la lista, 8 horas (RF-52). */
export function plazoDeEmpresa(settings: { inactividadMinutos?: unknown } | null | undefined): number {
  const v = settings?.inactividadMinutos;
  return PLAZOS.some((p) => p.minutos === v) ? (v as number) : PLAZO_POR_OMISION;
}

export interface TarjetaInactividadProps {
  /** Minutos sin uso que cierran una sesión: 30, 60, 480 o 0 (nunca). */
  minutos: number;
  /** Solo un administrador lo cambia (RF-52 · S1); los demás lo ven. */
  puedeEditar: boolean;
  onGuardar: (minutos: number) => Promise<void>;
}

/** Cierre por inactividad de la empresa (RF-52): el plazo actual y, para un administrador, cambiarlo y guardarlo. */
export function TarjetaInactividad({ minutos, puedeEditar, onGuardar }: TarjetaInactividadProps) {
  const [guardado, setGuardado] = React.useState(minutos);
  const [elegido, setElegido] = React.useState(minutos);
  const guardar = useAccion<number>(onGuardar);
  const etiquetaId = React.useId();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const valor = elegido;
    if (await guardar.ejecutar(valor)) {
      setGuardado(valor);
      toast.success("Cierre por inactividad guardado");
    }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo="Cierre por inactividad"
        pie={
          puedeEditar ? (
            <>
              <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
              <BotonAccion
                type="submit"
                className="w-full sm:w-auto"
                pendiente={guardar.pendiente}
                textoPendiente="Guardando…"
                disabled={elegido === guardado}
              >
                Guardar
              </BotonAccion>
            </>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-2 sm:max-w-md">
          <Label id={etiquetaId} htmlFor={`${etiquetaId}-control`}>
            Cerrar una sesión sin uso después de
          </Label>
          <Select
            value={String(elegido)}
            onValueChange={(v) => setElegido(Number(v))}
            disabled={!puedeEditar || guardar.pendiente}
          >
            <SelectTrigger id={`${etiquetaId}-control`} className="w-full sm:w-56" aria-labelledby={etiquetaId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLAZOS.map((p) => (
                <SelectItem key={p.minutos} value={String(p.minutos)}>
                  {p.etiqueta}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </TarjetaSeccion>
    </form>
  );
}

/** Sesiones activas de la persona: la actual primero, cerrar una y cerrar todas las demás. */
function TarjetaSesiones({ productName, sesiones, onCerrarSesion, onCerrarDemas }: Omit<SeccionSeguridadProps, "inactividad">) {
  const ordenadas = [...sesiones].sort((a, b) => Number(b.actual) - Number(a.actual));
  const otras = sesiones.filter((s) => !s.actual).length;

  return (
    <TarjetaSeccion
      titulo="Sesiones activas"
      descripcion={`Dispositivos donde tu cuenta de ${productName} está abierta. Si no reconoces alguno, ciérralo y cambia tu contraseña.`}
      accionCabecera={
        otras > 0 ? (
          <ConfirmarAccion
            disparador={
              <Button variant="outline">
                <LogOut aria-hidden="true" />
                Cerrar todas las demás
              </Button>
            }
            titulo="Cerrar las demás sesiones"
            descripcion={`Se cerrará tu cuenta en ${otras} ${otras === 1 ? "dispositivo" : "dispositivos"}. Esta sesión seguirá abierta. En esos dispositivos tendrás que volver a ingresar con tu contraseña.`}
            textoConfirmar="Cerrar las demás"
            textoPendiente="Cerrando…"
            onConfirmar={async () => {
              await onCerrarDemas();
              toast.success("Cerramos tus demás sesiones");
            }}
          />
        ) : null
      }
    >
      {ordenadas.length === 0 ? (
        <ListaVacia titulo="No hay sesiones activas" texto="Cuando ingreses desde un dispositivo, aparecerá aquí." />
      ) : (
        <ul className="flex flex-col divide-y" aria-label="Sesiones activas">
          {ordenadas.map((s) => (
            <FilaSesion key={s.id} sesion={s} onCerrarSesion={onCerrarSesion} />
          ))}
        </ul>
      )}
    </TarjetaSeccion>
  );
}

function FilaSesion({ sesion, onCerrarSesion }: { sesion: SesionActiva; onCerrarSesion: (id: string) => Promise<void> }) {
  const cerrar = useAccion<string>(onCerrarSesion);
  const Icono = esMovil(sesion.dispositivo) ? Smartphone : Laptop;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Icono className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
              <span>{sesion.dispositivo}</span>
              {sesion.actual ? <Badge className="bg-success/10 text-success">Esta sesión</Badge> : null}
            </span>
            <span className="text-sm text-muted-foreground">
              IP <span className="tabular-nums">{sesion.ip}</span>
              <span aria-hidden="true"> · </span>
              <span className="sr-only">, </span>
              {sesion.actual ? "En uso ahora" : `Último uso ${formatoFecha(sesion.ultimoUso)}`}
            </span>
          </div>
        </div>
        {!sesion.actual ? (
          <BotonAccion
            variant="outline"
            size="sm"
            className="h-7 w-auto self-start sm:self-auto"
            pendiente={cerrar.pendiente}
            textoPendiente="Cerrando…"
            aria-label={cerrar.pendiente ? undefined : `Cerrar sesión en ${sesion.dispositivo}`}
            onClick={async () => {
              if (await cerrar.ejecutar(sesion.id)) toast.success(`Cerramos la sesión en ${sesion.dispositivo}`);
            }}
          >
            Cerrar
          </BotonAccion>
        ) : null}
      </div>
      <MensajeError mensaje={cerrar.error} />
    </li>
  );
}
