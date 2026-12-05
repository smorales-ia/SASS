"use client"

import { formatoFecha } from "@/lib/formato"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MensajeError } from "@/components/estructura/comun/alerta"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { useAccion } from "@/components/estructura/comun/use-accion"

export interface DialogoCancelarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Fecha ISO de fin del período actual. */
  periodoFin?: string
  onCancelar: () => Promise<void>
}

export function DialogoCancelar({ open, onOpenChange, periodoFin, onCancelar }: DialogoCancelarProps) {
  const cancelar = useAccion(onCancelar)

  function cambiarApertura(abierto: boolean) {
    if (!abierto && cancelar.pendiente) return
    if (!abierto) cancelar.limpiarError()
    onOpenChange(abierto)
  }

  async function confirmar() {
    const r = await cancelar.ejecutar()
    if (r.ok) onOpenChange(false)
  }

  const hasta = periodoFin ? `hasta el ${formatoFecha(periodoFin)}` : "hasta el fin del período actual"

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent role="alertdialog" cerrable={!cancelar.pendiente}>
        <DialogHeader>
          <DialogTitle>Cancelar tu plan</DialogTitle>
          <DialogDescription>
            Tu plan seguirá activo {hasta}. Después tu cuenta queda en solo lectura: podrás ver y exportar tus datos.
          </DialogDescription>
        </DialogHeader>
        <MensajeError mensaje={cancelar.error} />
        <DialogFooter>
          <Button variant="outline" onClick={() => cambiarApertura(false)} disabled={cancelar.pendiente}>
            Mantener plan
          </Button>
          <BotonAccion
            variant="destructive"
            pendiente={cancelar.pendiente}
            textoPendiente="Cancelando…"
            onClick={confirmar}
          >
            Cancelar plan
          </BotonAccion>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
