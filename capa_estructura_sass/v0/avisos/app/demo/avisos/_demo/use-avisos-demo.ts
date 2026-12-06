"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { Aviso } from "@/lib/tipos-estructura";
import { esperar } from "@/lib/mock";

export const ERROR_CARGA_DEMO = "No pudimos cargar tus avisos. Revisa tu conexión e inténtalo de nuevo.";

export function useAvisosDemo(inicial: Aviso[], simularError: boolean) {
  const [avisos, setAvisos] = useState(inicial);

  async function onLeer(id: string) {
    await esperar();
    if (simularError) throw new Error("No pudimos marcar este aviso como leído. Revisa tu conexión e inténtalo de nuevo.");
    setAvisos((lista) => lista.map((a) => (a.id === id ? { ...a, leido: true } : a)));
  }

  async function onMarcarTodo() {
    await esperar();
    if (simularError) throw new Error("No pudimos marcar los avisos como leídos. Revisa tu conexión e inténtalo de nuevo.");
    setAvisos((lista) => lista.map((a) => ({ ...a, leido: true })));
    toast.success("Marcaste todos los avisos como leídos");
  }

  return { avisos, onLeer, onMarcarTodo };
}
