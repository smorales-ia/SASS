"use client";

import type { Length, ProcessingLevel } from "@capabase/core/client";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LANGUAGES, LENGTH_OPTIONS, LEVEL_OPTIONS } from "@/lib/jobs";
import { cn } from "@/lib/utils";

export interface ParamsValue {
  language: string;
  length: Length;
  level: ProcessingLevel;
  instructions: string;
}

/** Parámetros del documento: nivel, instrucciones, idioma y extensión (asistente y panel Regenerar) */
export function ParamsFields({ value, onChange, idPrefix = "p", compact = false }: { value: ParamsValue; onChange: (v: ParamsValue) => void; idPrefix?: string; compact?: boolean }) {
  const set = <K extends keyof ParamsValue>(k: K, v: ParamsValue[K]) => onChange({ ...value, [k]: v });
  const languageKnown = LANGUAGES.some((l) => l.name === value.language);
  const level = LEVEL_OPTIONS.find((o) => o.value === value.level);

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-level`}>Nivel de procesamiento</FieldLabel>
        <Select value={value.level} onValueChange={(v) => set("level", v as ProcessingLevel)}>
          <SelectTrigger id={`${idPrefix}-level`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LEVEL_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {level && <FieldDescription>{level.description}</FieldDescription>}
      </Field>

      <Field>
        <FieldLabel htmlFor={`${idPrefix}-instructions`}>Instrucciones adicionales (opcional)</FieldLabel>
        <Textarea
          id={`${idPrefix}-instructions`}
          value={value.instructions}
          onChange={(e) => set("instructions", e.target.value)}
          rows={compact ? 4 : 6}
          maxLength={2000}
          placeholder="Por ejemplo: destaca las cifras principales, usa un tono formal y cita de qué archivo sale cada dato."
        />
        <FieldDescription>Sé concreto sobre qué información extraer y cómo ordenarla. Lo que no esté en tus archivos quedará en blanco.</FieldDescription>
      </Field>

      <div className={cn("grid gap-5", !compact && "sm:grid-cols-2")}>
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-language`}>Idioma del resultado</FieldLabel>
          <Select value={value.language} onValueChange={(v) => set("language", v)}>
            <SelectTrigger id={`${idPrefix}-language`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.code} value={l.name}>
                  {l.label}
                </SelectItem>
              ))}
              {!languageKnown && <SelectItem value={value.language}>{value.language}</SelectItem>}
            </SelectContent>
          </Select>
        </Field>

        <FieldSet>
          <FieldLegend variant="label">Extensión</FieldLegend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Extensión del resultado">
            {LENGTH_OPTIONS.map((o) => {
              const active = value.length === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => set("length", o.value)}
                  className={cn(
                    "flex flex-col items-center rounded-lg border px-2 py-2 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  <span className="text-sm font-semibold">{o.label}</span>
                  <span className="text-xs">{o.description}</span>
                </button>
              );
            })}
          </div>
        </FieldSet>
      </div>
    </FieldGroup>
  );
}
