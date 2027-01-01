"use client";

import * as React from "react";
import { Download } from "lucide-react";

import { BotonAccion, Campo, MensajeError } from "../../comun/piezas";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { useAccion } from "../../comun/use-accion";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../../ui/alert-dialog";
import { Button } from "../../ui/button";

export interface SeccionTusDatosProps {
  /** Nombre exacto de la cuenta: se muestra en el diálogo y es lo que hay que escribir para confirmar la baja. */
  nombreCuenta: string;
  /** Enlace de descarga del .zip con todos los datos (`api.exportOrgUrl()`). */
  urlExportar: string;
  /** Da de baja la cuenta con lo escrito; al terminar cambia de pantalla, así que el botón sigue en vuelo. */
  onDarDeBaja: (confirmacion: string) => Promise<void>;
}

/** «Tus datos» de Privacidad (#90): descargar todos los datos y dar de baja la cuenta, solo para el administrador. */
export function SeccionTusDatos({ nombreCuenta, urlExportar, onDarDeBaja }: SeccionTusDatosProps) {
  return (
    <TarjetaSeccion titulo="Tus datos">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="text-sm font-medium">Descargar todos los datos</h3>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Un archivo .zip con las personas, las operaciones, los documentos y la bitácora de tu cuenta.
            </p>
          </div>
          <Button asChild variant="outline" className="h-11 w-full shrink-0 sm:h-10 sm:w-auto">
            <a href={urlExportar}>
              <Download aria-hidden="true" />
              Descargar datos
            </a>
          </Button>
        </div>
        <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="text-sm font-medium">Dar de baja la cuenta</h3>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Borra las personas, las operaciones y los documentos de tu cuenta. No se puede deshacer.
            </p>
          </div>
          <DialogoBaja nombreCuenta={nombreCuenta} onDarDeBaja={onDarDeBaja} />
        </div>
      </div>
    </TarjetaSeccion>
  );
}

/**
 * Confirmación de la baja (ADR-010): explica qué pasa y pide escribir el nombre exacto, como lo compara el núcleo. Mientras
 * está en vuelo no se cierra ni se repite; con error, el mensaje del núcleo queda en el diálogo y lo escrito se conserva.
 */
function DialogoBaja({ nombreCuenta, onDarDeBaja }: Omit<SeccionTusDatosProps, "urlExportar">) {
  const [abierto, setAbierto] = React.useState(false);
  const [escrito, setEscrito] = React.useState("");
  const campoId = React.useId();
  const baja = useAccion<string>(onDarDeBaja, { mantenerTrasExito: true });
  const coincide = escrito.trim() === nombreCuenta;

  function cambiarApertura(siguiente: boolean) {
    if (baja.pendiente) return;
    if (!siguiente) {
      baja.setError(null);
      setEscrito("");
    }
    setAbierto(siguiente);
  }

  async function confirmar(e?: React.FormEvent) {
    e?.preventDefault();
    if (!coincide || baja.pendiente) return;
    await baja.ejecutar(escrito.trim());
  }

  return (
    <AlertDialog open={abierto} onOpenChange={cambiarApertura}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="h-11 w-full shrink-0 sm:h-10 sm:w-auto">
          Dar de baja
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto data-[size=default]:sm:max-w-lg">
        <form onSubmit={confirmar} noValidate className="grid min-w-0 grid-cols-1 gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>Dar de baja la cuenta</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2 text-left leading-relaxed">
                <p>Se cancela tu plan de inmediato y no se hacen más cobros. El período ya pagado no se devuelve.</p>
                <p>Los archivos que quedaron en tu carpeta de OneDrive o Google Drive no se borran: los administras tú.</p>
                <p>Los cobros y sus facturas se conservan por ley, y los respaldos se reemplazan en unas 8 semanas.</p>
                <p>Descarga antes los datos que necesites.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Campo
            id={campoId}
            etiqueta="Escribe el nombre de tu cuenta para confirmar"
            ayuda={<span className="break-words font-medium text-foreground">{nombreCuenta}</span>}
            value={escrito}
            onChange={(e) => setEscrito(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            disabled={baja.pendiente}
          />
          <MensajeError mensaje={baja.error} />
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 sm:h-10" disabled={baja.pendiente}>
              Cancelar
            </AlertDialogCancel>
            <BotonAccion
              type="submit"
              variant="destructive"
              className="h-11 w-full sm:h-10 sm:w-auto"
              pendiente={baja.pendiente}
              textoPendiente="Dando de baja…"
              disabled={!coincide}
            >
              Dar de baja la cuenta
            </BotonAccion>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
