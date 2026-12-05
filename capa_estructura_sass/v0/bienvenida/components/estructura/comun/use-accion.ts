"use client"

import { useCallback, useState } from "react"

export const mensajeErrorGenerico =
  "No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo."

export function mensajeDeError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : mensajeErrorGenerico
}

/** Ejecuta una acción async y expone su estado pendiente y su error, tal como lo entrega la promesa. */
export function useAccion<A extends unknown[]>(accion: (...args: A) => Promise<void>) {
  const [pendiente, setPendiente] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ejecutar = useCallback(
    async (...args: A): Promise<boolean> => {
      setPendiente(true)
      setError(null)
      try {
        await accion(...args)
        return true
      } catch (e) {
        setError(mensajeDeError(e))
        return false
      } finally {
        setPendiente(false)
      }
    },
    [accion],
  )

  const limpiarError = useCallback(() => setError(null), [])

  return { ejecutar, pendiente, error, limpiarError }
}
