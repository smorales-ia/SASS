"use client";

/**
 * Diálogo con formulario y, si la acción lo exige, el campo «Motivo» obligatorio (RN-04). El botón queda deshabilitado
 * sin motivo y dice su gerundio en vuelo (Regla D); se cierra solo cuando la promesa se cumple y, si falla, muestra el
 * error del núcleo tal como llega (desde `v0/plataforma`).
 */
import * as React from "react";
import { TriangleAlert } from "lucide-react";

import { BotonAccion, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { Button } from "../ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { CampoMotivo } from "./comunes";

export interface DialogoAccionProps {
  abierto: boolean;
  onCambio: (abierto: boolean) => void;
  titulo: string;
  descripcion?: React.ReactNode;
  advertencia?: React.ReactNode;
  textoBoton: string;
  textoPendiente: string;
  destructivo?: boolean;
  /** Agrega el campo Motivo obligatorio y lo entrega al enviar. */
  conMotivo?: boolean;
  /** El formulario es válido sin contar el motivo. */
  valido?: boolean;
  onEnviar: (motivo: string) => Promise<void>;
  children?: React.ReactNode;
  idBase: string;
}

export function DialogoAccion({
  abierto,
  onCambio,
  titulo,
  descripcion,
  advertencia,
  textoBoton,
  textoPendiente,
  destructivo,
  conMotivo = true,
  valido = true,
  onEnviar,
  children,
  idBase,
}: DialogoAccionProps) {
  const [motivo, setMotivo] = React.useState("");
  const { pendiente, error, setError, ejecutar } = useAccion<string>(onEnviar);

  React.useEffect(() => {
    if (abierto) {
      setMotivo("");
      setError(null);
    }
  }, [abierto, setError]);

  const habilitado = valido && (!conMotivo || motivo.trim().length > 0);

  return (
    <Dialog open={abierto} onOpenChange={(v) => !pendiente && onCambio(v)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form
          className="flex flex-col gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!habilitado || pendiente) return;
            if (await ejecutar(motivo.trim())) onCambio(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            {descripcion ? <DialogDescription className="leading-relaxed">{descripcion}</DialogDescription> : null}
          </DialogHeader>
          {advertencia ? (
            <div role="note" className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm leading-relaxed text-warning">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>{advertencia}</div>
            </div>
          ) : null}
          <fieldset className="flex min-w-0 flex-col gap-4" disabled={pendiente}>
            {children}
            {conMotivo ? <CampoMotivo id={`${idBase}-motivo`} valor={motivo} onCambio={setMotivo} /> : null}
          </fieldset>
          <MensajeError mensaje={error} />
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pendiente}>
                Cancelar
              </Button>
            </DialogClose>
            <BotonAccion
              type="submit"
              variant={destructivo ? "destructive" : "default"}
              className="w-auto"
              pendiente={pendiente}
              textoPendiente={textoPendiente}
              disabled={!habilitado}
            >
              {textoBoton}
            </BotonAccion>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
