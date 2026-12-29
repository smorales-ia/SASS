"use client";

import { BotonAccion, MensajeError } from "../../comun/piezas";
import { useAccion } from "../../comun/use-accion";
import { formatoFechaLarga } from "../../lib/formato";
import { Button } from "../../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../ui/dialog";

export interface DialogoCancelarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fecha ISO de fin del período actual. */
  periodoFin?: string;
  /** El medio de pago no deshace la cancelación (RF-43 · P0): se avisa antes de confirmar. */
  sinReanudar?: boolean;
  onCancelar: () => Promise<void>;
}

/** Confirmar la cancelación del plan al final del período. */
export function DialogoCancelar({ open, onOpenChange, periodoFin, sinReanudar = false, onCancelar }: DialogoCancelarProps) {
  const cancelar = useAccion<void>(onCancelar);

  function cambiarApertura(abierto: boolean) {
    if (!abierto && cancelar.pendiente) return;
    if (!abierto) cancelar.setError(null);
    onOpenChange(abierto);
  }

  async function confirmar() {
    if (await cancelar.ejecutar()) onOpenChange(false);
  }

  const hasta = periodoFin ? `hasta el ${formatoFechaLarga(periodoFin)}` : "hasta el fin del período actual";

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!cancelar.pendiente}>
        <DialogHeader>
          <DialogTitle>Cancelar tu plan</DialogTitle>
          {/* el aviso va dentro de la descripción: entra en su `aria-describedby` y se anuncia antes de confirmar */}
          <DialogDescription asChild>
            <div className="flex flex-col gap-2">
              <p>Tu plan seguirá activo {hasta}. Después tu cuenta queda en solo lectura: podrás ver y exportar tus datos.</p>
              {sinReanudar ? (
                <p className="text-pretty">
                  Con este medio de pago no podrás reanudar el plan. Podrás contratar de nuevo cuando termine el período pagado.
                </p>
              ) : null}
            </div>
          </DialogDescription>
        </DialogHeader>
        <MensajeError mensaje={cancelar.error} />
        <DialogFooter>
          <Button variant="outline" className="h-10" onClick={() => cambiarApertura(false)} disabled={cancelar.pendiente}>
            Mantener plan
          </Button>
          <BotonAccion
            variant="destructive"
            className="w-full sm:w-auto"
            pendiente={cancelar.pendiente}
            textoPendiente="Cancelando…"
            onClick={confirmar}
          >
            Cancelar plan
          </BotonAccion>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
