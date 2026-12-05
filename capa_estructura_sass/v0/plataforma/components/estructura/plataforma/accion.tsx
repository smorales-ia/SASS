"use client"

import * as React from "react"
import { AlertCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Ejecuta una acción async de las props y expone su estado.
 * Devuelve true si la promesa se cumplió y false si falló.
 */
export function useAccion<A extends unknown[]>(fn?: (...args: A) => Promise<void>) {
  const [pendiente, setPendiente] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const ejecutar = React.useCallback(
    async (...args: A) => {
      if (!fn) return false
      setPendiente(true)
      setError(null)
      try {
        await fn(...args)
        return true
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
        return false
      } finally {
        setPendiente(false)
      }
    },
    [fn],
  )

  const limpiarError = React.useCallback(() => setError(null), [])

  return { ejecutar, pendiente, error, limpiarError }
}

type PropsBoton = React.ComponentProps<typeof Button> & {
  pendiente?: boolean
  /** Texto en gerundio que se muestra mientras la acción está pendiente, por ejemplo "Enviando…". */
  textoPendiente: string
}

export function BotonAccion({ pendiente, textoPendiente, disabled, children, ...props }: PropsBoton) {
  return (
    <Button disabled={disabled || pendiente} aria-busy={pendiente || undefined} {...props}>
      {pendiente ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          {textoPendiente}
        </>
      ) : (
        children
      )}
    </Button>
  )
}

export function MensajeError({ mensaje, className }: { mensaje?: string | null; className?: string }) {
  if (!mensaje) return null
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm leading-relaxed text-destructive",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="text-pretty">{mensaje}</p>
    </div>
  )
}
