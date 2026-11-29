"use client";

import { TemplateGrid, type Template } from "@/components/app/template-grid";

interface StepTemplateProps {
  templates: Template[];
  selectedId: string | undefined;
  pendingId: string | null;
  onSelect: (id: string) => void;
}

export function StepTemplate({ templates, selectedId, pendingId, onSelect }: StepTemplateProps) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-lg font-semibold">Elige qué quieres generar</h2>
        <p className="mt-1 text-sm text-muted-foreground">Selecciona una plantilla. Podrás ajustar los detalles en los pasos siguientes.</p>
      </div>
      <TemplateGrid templates={templates} mode="select" selectedId={selectedId} pendingId={pendingId} onChoose={onSelect} chooseLabel="Elegir esta plantilla" />
    </div>
  );
}
