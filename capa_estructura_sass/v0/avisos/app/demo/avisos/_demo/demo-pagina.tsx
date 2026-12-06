"use client";

import { useState } from "react";

import type { Aviso } from "@/lib/tipos-estructura";
import { esperar } from "@/lib/mock";
import { CampanaAvisos } from "@/components/estructura/avisos/campana-avisos";
import { PaginaAvisos } from "@/components/estructura/avisos/pagina-avisos";
import { BarraDemo, InterruptorError } from "@/app/demo/_componentes/demo-ui";
import { ERROR_CARGA_DEMO, useAvisosDemo } from "./use-avisos-demo";

export function DemoPagina({
  avisosIniciales,
  ahora,
  productName,
  estadoInicial,
  filtroInicial,
  children,
}: {
  avisosIniciales: Aviso[];
  ahora: string;
  productName: string;
  estadoInicial: "listo" | "cargando" | "error";
  filtroInicial: "todos" | "sin_leer";
  children?: React.ReactNode;
}) {
  const [simularError, setSimularError] = useState(false);
  const [estado, setEstado] = useState(estadoInicial);
  const { avisos, onLeer, onMarcarTodo } = useAvisosDemo(avisosIniciales, simularError);

  async function onReintentar() {
    await esperar();
    if (simularError) throw new Error(ERROR_CARGA_DEMO);
    setEstado("listo");
  }

  return (
    <>
      <BarraDemo productName={productName}>
        <CampanaAvisos avisos={avisos} hrefTodos="/demo/avisos/pagina" onLeer={onLeer} onMarcarTodo={onMarcarTodo} ahora={ahora} />
      </BarraDemo>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
        {children}
        <InterruptorError activo={simularError} onCambiar={setSimularError} />
        <PaginaAvisos
          avisos={avisos}
          onLeer={onLeer}
          onMarcarTodo={onMarcarTodo}
          cargando={estado === "cargando"}
          error={estado === "error" ? ERROR_CARGA_DEMO : null}
          onReintentar={onReintentar}
          filtroInicial={filtroInicial}
          ahora={ahora}
        />
      </main>
    </>
  );
}
