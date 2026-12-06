"use client"

import * as React from "react"
import { TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BotonAccion, MensajeError, useAccion } from "./accion"
import { CampoMotivo } from "./comunes"

export interface DialogoAccionProps {
  abierto: boolean
  onCambio: (abierto: boolean) => void
  titulo: string
  descripcion?: React.ReactNode
  advertencia?: React.ReactNode
  textoBoton: string
  textoPendiente: string
  destructivo?: boolean
  /** Si se define, se agrega el campo Motivo obligatorio y se entrega al enviar. */
  conMotivo?: boolean
  /** El formulario es válido sin contar el motivo. */
  valido?: boolean
  onEnviar: (motivo: string) => Promise<void>
  children?: React.ReactNode
  idBase: string
}

/**
 * Diálogo con formulario, campo Motivo obligatorio y botón con estado pendiente.
 * Se cierra solo cuando la promesa se cumple; si falla, muestra el mensaje del error.
 */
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
  const [motivo, setMotivo] = React.useState("")
  const accion = useAccion(onEnviar)
  const { limpiarError } = accion

  React.useEffect(() => {
    if (abierto) {
      setMotivo("")
      limpiarError()
    }
  }, [abierto, limpiarError])

  const habilitado = valido && (!conMotivo || motivo.trim().length > 0)

  return (
    <Dialog open={abierto} onOpenChange={(v) => !accion.pendiente && onCambio(v)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form
          className="flex flex-col gap-5"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!habilitado) return
            if (await accion.ejecutar(motivo.trim())) onCambio(false)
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
          <fieldset className="flex flex-col gap-4" disabled={accion.pendiente}>
            <legend className="sr-only">{titulo}</legend>
            {children}
            {conMotivo ? <CampoMotivo id={`${idBase}-motivo`} valor={motivo} onCambio={setMotivo} /> : null}
          </fieldset>
          <MensajeError mensaje={accion.error} />
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={accion.pendiente}>
                Cancelar
              </Button>
            </DialogClose>
            <BotonAccion type="submit" variant={destructivo ? "destructive" : "default"} pendiente={accion.pendiente} textoPendiente={textoPendiente} disabled={!habilitado}>
              {textoBoton}
            </BotonAccion>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
