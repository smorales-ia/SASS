"use client";

import { ParamsFields, type ParamsValue } from "@/components/app/params-fields";

export function StepProcessing({ params, onParamsChange }: { params: ParamsValue; onParamsChange: (v: ParamsValue) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-lg font-semibold">Cómo debe procesar</h2>
        <p className="mt-1 text-sm text-muted-foreground">Todo es opcional. Si no cambias nada, usamos los valores recomendados por tu organización.</p>
      </div>
      <ParamsFields value={params} onChange={onParamsChange} idPrefix="wizard" />
    </div>
  );
}
