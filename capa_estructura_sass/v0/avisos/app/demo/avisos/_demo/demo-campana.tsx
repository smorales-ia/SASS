"use client";

import { useState } from "react";

import type { Aviso } from "@/lib/tipos-estructura";
import { esperar } from "@/lib/mock";
import { CampanaAvisos } from "@/components/estructura/avisos/campana-avisos";
import { BarraDemo, CasoDemo, InterruptorError } from "@/app/demo/_componentes/demo-ui";
import { ERROR_CARGA_DEMO, useAvisosDemo } from "./use-avisos-demo";

export interface CasoCampana {
  id: string;
  titulo: string;
  avisos: Aviso[];
  estado?: "listo" | "cargando" | "error";
}

export function DemoCampana({ casos, ahora, productName }: { casos: CasoCampana[]; ahora: string; productName: string }) {
  const [simularError, setSimularError] = useState(false);
  return (
    <div className="flex flex-col gap-8">
      <InterruptorError activo={simularError} onCambiar={setSimularError} />
      {casos.map((caso) => (
        <CasoDemo key={caso.id} id={caso.id} titulo={caso.titulo}>
          <CasoCampanaDemo caso={caso} ahora={ahora} productName={productName} simularError={simularError} />
          <div className="px-4 py-6 text-sm text-muted-foreground">Abre la campana de la barra para ver el panel.</div>
        </CasoDemo>
      ))}
    </div>
  );
}

function CasoCampanaDemo({ caso, ahora, productName, simularError }: { caso: CasoCampana; ahora: string; productName: string; simularError: boolean }) {
  const { avisos, onLeer, onMarcarTodo } = useAvisosDemo(caso.avisos, simularError);
  const [estado, setEstado] = useState(caso.estado ?? "listo");

  async function onReintentar() {
    await esperar();
    if (simularError) throw new Error(ERROR_CARGA_DEMO);
    setEstado("listo");
  }

  return (
    <BarraDemo productName={productName}>
      <CampanaAvisos
        avisos={avisos}
        hrefTodos="/demo/avisos/pagina"
        onLeer={onLeer}
        onMarcarTodo={onMarcarTodo}
        cargando={estado === "cargando"}
        error={estado === "error" ? ERROR_CARGA_DEMO : null}
        onReintentar={onReintentar}
        ahora={ahora}
      />
    </BarraDemo>
  );
}
