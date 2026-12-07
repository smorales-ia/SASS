"use client";

import { useState } from "react";

const ERROR_GENERICO = "No pudimos completar la acción. Revisa tu conexión y vuelve a intentar.";

/** El mensaje de un error tal como viene (`ApiError.message` del núcleo); si no trae texto, uno genérico. */
export function mensajeDeError(e: unknown): string {
  return e instanceof Error && e.message ? e.message : ERROR_GENERICO;
}

/** Ejecuta una acción async, expone si está pendiente y guarda error.message tal cual. */
export function useAccion<T>(accion: (datos: T) => Promise<void>) {
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ejecutar(datos: T): Promise<boolean> {
    setPendiente(true);
    setError(null);
    try {
      await accion(datos);
      return true;
    } catch (e) {
      setError(mensajeDeError(e));
      return false;
    } finally {
      setPendiente(false);
    }
  }

  return { pendiente, error, setError, ejecutar };
}

export function correoValido(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Lleva el foco al primer campo marcado como inválido dentro del formulario. */
export function enfocarPrimerError(form: HTMLFormElement | null) {
  requestAnimationFrame(() => {
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}
