"use client";

import { CheckIcon } from "lucide-react";
import type { ParamsValue } from "@/components/app/params-fields";
import type { Template } from "@/components/app/template-grid";
import { WarningAlert } from "@/components/app/warning-alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FORMAT_OPTIONS, LANGUAGES, LENGTH_OPTIONS, LEVEL_LABELS } from "@/lib/jobs";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";

interface StepDeliveryProps {
  name: string;
  onNameChange: (v: string) => void;
  format: string;
  onFormatChange: (v: string) => void;
  confirmed: boolean;
  onConfirmedChange: (v: boolean) => void;
  template: Template | undefined;
  filesCount: number;
  params: ParamsValue;
}

export function StepDelivery({ name, onNameChange, format, onFormatChange, confirmed, onConfirmedChange, template, filesCount, params }: StepDeliveryProps) {
  const languageLabel = LANGUAGES.find((l) => l.name === params.language)?.label ?? params.language;
  const lengthLabel = LENGTH_OPTIONS.find((o) => o.value === params.length)?.label ?? params.length;
  const formatLabel = FORMAT_OPTIONS.find((o) => o.value === format)?.label ?? format;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-lg font-semibold">Cómo debe entregar</h2>
        <p className="mt-1 text-sm text-muted-foreground">Ponle nombre al documento, elige el formato de descarga y revisa el resumen antes de generarlo.</p>
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="doc-name">Nombre del documento</FieldLabel>
          <Input id="doc-name" value={name} onChange={(e) => onNameChange(e.target.value)} maxLength={160} />
          <FieldDescription>Así aparecerá en el historial y en el archivo descargado.</FieldDescription>
        </Field>

        <FieldSet>
          <FieldLegend variant="label">Formato de descarga</FieldLegend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Formato de descarga">
            {FORMAT_OPTIONS.map((o) => {
              const active = format === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onFormatChange(o.value)}
                  className={cn(
                    "rounded-lg border px-4 py-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  {o.short}
                </button>
              );
            })}
          </div>
          <FieldDescription>Después podrás descargarlo también en los otros formatos.</FieldDescription>
        </FieldSet>
      </FieldGroup>

      <Card className="bg-muted/40 shadow-none ring-0">
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Resumen de configuración</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <ConfigRow label="Plantilla" value={template?.name ?? "Sin elegir"} />
            <ConfigRow label="Archivos" value={plural(filesCount, "archivo", "archivos")} />
            <ConfigRow label="Nivel" value={LEVEL_LABELS[params.level]} />
            <ConfigRow label="Idioma" value={languageLabel} />
            <ConfigRow label="Extensión" value={lengthLabel} />
            <ConfigRow label="Formato" value={formatLabel} />
          </dl>
        </CardContent>
      </Card>

      <WarningAlert title="El resultado será un borrador">
        Se redacta solo con lo que aparece en tus archivos; lo que falte queda en blanco. Revísalo antes de usarlo o compartirlo.
      </WarningAlert>

      <FieldLabel className="flex items-start gap-3 rounded-lg border border-border bg-card p-3.5">
        <Checkbox checked={confirmed} onCheckedChange={(v) => onConfirmedChange(v === true)} aria-describedby="confirm-hint" />
        <span>
          <span className="block text-sm font-medium">Entiendo que debo revisar el borrador antes de usarlo</span>
          <span id="confirm-hint" className="mt-0.5 block text-sm font-normal text-muted-foreground">
            Nada se aprueba ni se envía sin una persona que lo revise.
          </span>
        </span>
      </FieldLabel>
    </div>
  );
}

function ConfigRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <CheckIcon className="size-3.5 shrink-0 text-success" aria-hidden />
      <dt className="shrink-0 text-muted-foreground">{label}:</dt>
      <dd className="truncate font-medium">{value}</dd>
    </div>
  );
}
