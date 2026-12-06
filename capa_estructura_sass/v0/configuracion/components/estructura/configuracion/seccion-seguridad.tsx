"use client";

import * as React from "react";
import { Laptop, LogOut, Smartphone } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatoFecha } from "@/lib/formato";
import type { SesionActiva } from "@/lib/tipos-estructura";
import {
  BotonAccion,
  ConfirmarAccion,
  ListaCargando,
  ListaError,
  ListaVacia,
  MensajeError,
  TarjetaSeccion,
  useAccion,
} from "./compartido";

export interface SeccionSeguridadProps {
  productName: string;
  sesiones: SesionActiva[];
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
  onCerrarSesion: (sesionId: string) => Promise<void>;
  onCerrarDemas: () => Promise<void>;
}

function esMovil(dispositivo: string) {
  return /iphone|android|ipad|móvil|movil/i.test(dispositivo);
}

export function SeccionSeguridad({
  productName,
  sesiones,
  cargando,
  error,
  onReintentar,
  onCerrarSesion,
  onCerrarDemas,
}: SeccionSeguridadProps) {
  const ordenadas = [...sesiones].sort((a, b) => Number(b.actual) - Number(a.actual));
  const otras = sesiones.filter((s) => !s.actual).length;

  return (
    <TarjetaSeccion
      titulo="Sesiones activas"
      descripcion={`Dispositivos donde tu cuenta de ${productName} está abierta. Si no reconoces alguno, ciérralo y cambia tu contraseña.`}
      accionCabecera={
        !cargando && !error && otras > 0 ? (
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
      {cargando ? (
        <ListaCargando etiqueta="Cargando sesiones" />
      ) : error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : ordenadas.length === 0 ? (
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

function FilaSesion({
  sesion,
  onCerrarSesion,
}: {
  sesion: SesionActiva;
  onCerrarSesion: (id: string) => Promise<void>;
}) {
  const cerrar = useAccion(onCerrarSesion);
  const Icono = esMovil(sesion.dispositivo) ? Smartphone : Laptop;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
          >
            <Icono className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
              {sesion.dispositivo}
              {sesion.actual ? <Badge variant="success">Esta sesión</Badge> : null}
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
            className="self-start sm:self-auto"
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
