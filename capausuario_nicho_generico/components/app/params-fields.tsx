"use client";

import { GaugeIcon, ScaleIcon, ZapIcon } from "lucide-react";
import type { Length, ProcessingLevel } from "@capabase/core/client";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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

const LEVEL_ICONS = { rapido: ZapIcon, equilibrado: ScaleIcon, maxima: GaugeIcon } as const;

/** Parámetros opcionales del documento (paso 3 del asistente y panel Regenerar) */
export function ParamsFields({ value, onChange, idPrefix = "p", compact = false }: { value: ParamsValue; onChange: (v: ParamsValue) => void; idPrefix?: string; compact?: boolean }) {
  const set = <K extends keyof ParamsValue>(k: K, v: ParamsValue[K]) => onChange({ ...value, [k]: v });
  const languageKnown = LANGUAGES.some((l) => l.name === value.language);

  return (
    <div className="grid gap-6">
      <div className={cn("grid gap-6", !compact && "md:grid-cols-2")}>
        <div className="grid content-start gap-2">
          <Label htmlFor={`${idPrefix}-language`}>Idioma del resultado</Label>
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
        </div>
        <fieldset className="grid content-start gap-2">
          <legend className="mb-2 text-sm font-medium">Extensión</legend>
          <RadioGroup value={value.length} onValueChange={(v) => set("length", v as Length)} className="grid grid-cols-3 gap-2">
            {LENGTH_OPTIONS.map((o) => (
              <Label
                key={o.value}
                htmlFor={`${idPrefix}-length-${o.value}`}
                className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border bg-card px-2 py-2 text-center font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <RadioGroupItem id={`${idPrefix}-length-${o.value}`} value={o.value} className="sr-only" />
                <span className="text-sm font-semibold">{o.label}</span>
                <span className="text-xs text-muted-foreground">{o.description}</span>
              </Label>
            ))}
          </RadioGroup>
        </fieldset>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Nivel de procesamiento</legend>
        <RadioGroup value={value.level} onValueChange={(v) => set("level", v as ProcessingLevel)} className={cn("grid gap-3", !compact && "sm:grid-cols-3")}>
          {LEVEL_OPTIONS.map((o) => {
            const Icon = LEVEL_ICONS[o.value];
            return (
              <Label
                key={o.value}
                htmlFor={`${idPrefix}-level-${o.value}`}
                className="flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <RadioGroupItem id={`${idPrefix}-level-${o.value}`} value={o.value} className="mt-0.5" />
                <span className="grid gap-0.5">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <Icon className="size-4 text-accent" aria-hidden />
                    {o.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{o.description}</span>
                </span>
              </Label>
            );
          })}
        </RadioGroup>
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-instructions`}>Instrucciones adicionales (opcional)</Label>
        <Textarea
          id={`${idPrefix}-instructions`}
          value={value.instructions}
          onChange={(e) => set("instructions", e.target.value)}
          rows={compact ? 3 : 4}
          maxLength={2000}
          placeholder="Por ejemplo: destaca las cifras principales y usa un tono formal."
        />
      </div>
    </div>
  );
}
