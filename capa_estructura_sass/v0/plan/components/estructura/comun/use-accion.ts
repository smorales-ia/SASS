"use client"

import { useCallback, useState } from "react"

export type ResultadoAccion<R> = { ok: true; valor: R } | { ok: false }

/**
 * Envuelve una acción async recibida por props: expone si está pendiente y el
 * error.message tal cual lo entregó la promesa rechazada.
 */
export function useAccion<A extends unknown[], R>(accion: (...args: A) => Promise<R>) {
  const [pendiente, setPendiente] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ejecutar = useCallback(
    async (...args: A): Promise<ResultadoAccion<R>> => {
      setPendiente(true)
      setError(null)
      try {
        const valor = await accion(...args)
        return { ok: true, valor }
      } catch (e) {
        setError(
          e instanceof Error && e.message
            ? e.message
            : "No pudimos completar la acción. Revisa tu conexión e intenta de nuevo.",
        )
        return { ok: false }
      } finally {
        setPendiente(false)
      }
    },
    [accion],
  )

  const limpiarError = useCallback(() => setError(null), [])

  return { ejecutar, pendiente, error, limpiarError }
}
