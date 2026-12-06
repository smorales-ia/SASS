"use client";

import { useCallback, useState } from "react";

const ERROR_GENERICO = "No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.";

/** Envuelve una acción async: expone si está pendiente y el mensaje de error tal cual llegó. */
export function useAccion<A extends unknown[]>(accion: (...args: A) => Promise<void>) {
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ejecutar = useCallback(
    async (...args: A): Promise<boolean> => {
      setPendiente(true);
      setError(null);
      try {
        await accion(...args);
        return true;
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : ERROR_GENERICO);
        return false;
      } finally {
        setPendiente(false);
      }
    },
    [accion],
  );

  return { ejecutar, pendiente, error, limpiarError: () => setError(null) };
}

export function mensajeDeError(e: unknown) {
  return e instanceof Error && e.message ? e.message : ERROR_GENERICO;
}
