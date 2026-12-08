"use client";

import { useState } from "react";

import { mensajeDeError } from "../comun/use-accion";
import type { Aviso } from "./aviso-de-api";

/**
 * Abrir un aviso lo marca leído si no lo estaba (respuesta RF-40 · P2: sin navegar; el enlace por aviso es un pendiente
 * del núcleo). Expone cuál está en vuelo y el error de cada aviso, tal como viene del núcleo.
 */
export function useAbrirAviso(onLeer?: (id: string) => Promise<void>) {
  const [pendienteId, setPendienteId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; mensaje: string } | null>(null);

  async function abrir(aviso: Aviso) {
    if (pendienteId || aviso.leido || !onLeer) return;
    setError(null);
    setPendienteId(aviso.id);
    try {
      await onLeer(aviso.id);
    } catch (e) {
      setError({ id: aviso.id, mensaje: mensajeDeError(e) });
    } finally {
      setPendienteId(null);
    }
  }

  function esAccionable(aviso: Aviso) {
    return !aviso.leido && Boolean(onLeer);
  }

  return { abrir, pendienteId, error, esAccionable };
}
