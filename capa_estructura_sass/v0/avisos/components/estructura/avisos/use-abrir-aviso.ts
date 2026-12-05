"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Aviso } from "@/lib/tipos-estructura";
import { mensajeDeError } from "@/components/estructura/compartido/use-accion";

/** Marca el aviso como leído (si hace falta) y luego navega a su href. */
export function useAbrirAviso(onLeer?: (id: string) => Promise<void>, alNavegar?: () => void) {
  const router = useRouter();
  const [pendienteId, setPendienteId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; mensaje: string } | null>(null);

  async function abrir(aviso: Aviso) {
    if (pendienteId) return;
    setError(null);
    if (!aviso.leido && onLeer) {
      setPendienteId(aviso.id);
      try {
        await onLeer(aviso.id);
      } catch (e) {
        setError({ id: aviso.id, mensaje: mensajeDeError(e) });
        setPendienteId(null);
        return;
      }
      setPendienteId(null);
    }
    if (aviso.href) {
      alNavegar?.();
      router.push(aviso.href);
    }
  }

  function esAccionable(aviso: Aviso) {
    return Boolean(aviso.href) || (!aviso.leido && Boolean(onLeer));
  }

  return { abrir, pendienteId, error, esAccionable };
}
