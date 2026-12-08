"use client";

import * as React from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../ui/alert-dialog";
import { BotonAccion, MensajeError } from "./piezas";
import { useAccion } from "./use-accion";

export interface ConfirmarAccionProps {
  /** Botón que abre el diálogo; sin él, el diálogo se controla con `abierto`. */
  disparador?: React.ReactNode;
  abierto?: boolean;
  onAbiertoChange?: (abierto: boolean) => void;
  titulo: string;
  descripcion: React.ReactNode;
  textoConfirmar: string;
  /** Gerundio del botón de confirmar mientras la acción está en vuelo (Regla D). */
  textoPendiente: string;
  destructiva?: boolean;
  onConfirmar: () => Promise<void>;
}

/**
 * Diálogo de confirmación de una acción definitiva. Mientras la acción está en vuelo no se cierra y el botón dice su
 * gerundio; si falla, el error del núcleo se muestra dentro del diálogo, que sigue abierto.
 */
export function ConfirmarAccion({
  disparador,
  titulo,
  descripcion,
  textoConfirmar,
  textoPendiente,
  destructiva = true,
  onConfirmar,
  abierto: abiertoControlado,
  onAbiertoChange,
}: ConfirmarAccionProps) {
  const [abiertoInterno, setAbiertoInterno] = React.useState(false);
  const abierto = abiertoControlado ?? abiertoInterno;
  const setAbierto = (valor: boolean) => {
    setAbiertoInterno(valor);
    onAbiertoChange?.(valor);
  };
  const { pendiente, error, setError, ejecutar } = useAccion<void>(onConfirmar);

  return (
    <AlertDialog
      open={abierto}
      onOpenChange={(siguiente) => {
        if (pendiente) return;
        if (!siguiente) setError(null);
        setAbierto(siguiente);
      }}
    >
      {disparador ? <AlertDialogTrigger asChild>{disparador}</AlertDialogTrigger> : null}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed">{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <MensajeError mensaje={error} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pendiente}>Cancelar</AlertDialogCancel>
          <BotonAccion
            variant={destructiva ? "destructive" : "default"}
            className="h-8 w-full sm:w-auto"
            pendiente={pendiente}
            textoPendiente={textoPendiente}
            onClick={async () => {
              const ok = await ejecutar();
              if (ok) setAbierto(false);
            }}
          >
            {textoConfirmar}
          </BotonAccion>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
