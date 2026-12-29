"use client";

import type { FieldState, Issue } from "@capabase/core/client";
import { AlertCircle, AlertTriangle, BookOpenCheck, ChevronDown, FileSearch, Gavel, History, PenLine, Quote, Repeat2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToneBadge } from "@/components/app/status-badge";
import { formatDateTime } from "@/lib/format";
import { isDoubtful, rutProblem, shownValue, toEditable, type PackField } from "@/lib/field-values";
import { TEXTOS_NIVEL, TONO_NIVEL, nivelDe } from "@/lib/nivel-lectura";
import { cn } from "@/lib/utils";

export interface FieldRowProps {
  field: PackField;
  state: FieldState | undefined;
  draft: string;
  issues: Issue[];
  readOnly: boolean;
  active: boolean;
  onDraft: (value: string) => void;
  /** Guarda el texto editado (al salir del campo) */
  onCommit: () => void;
  /** Guarda de inmediato un valor elegido (listas y sí/no) */
  onPick: (value: string) => void;
  onConfirm: (confirmed: boolean) => void;
  onFocus: () => void;
  onShowSource: () => void;
  /** El error del último guardado de este dato (#93): se ve en la fila y el borrador queda en el campo */
  saveError?: string;
}

/** Una copia del registro sin esas claves (borradores y errores de guardado de las filas, #93) */
export function sinClaves<T>(registro: Record<string, T>, claves: string[]): Record<string, T> {
  const n = { ...registro };
  for (const k of claves) delete n[k];
  return n;
}

/**
 * #67 RF-82: un dato con la equivalencia de la empresa sigue siendo leído (el núcleo conserva su confianza y su nivel):
 * para el aviso de lectura dudosa, el nivel y el orden de la revisión cuenta como una lectura
 */
export function comoLeido<T extends FieldState | undefined>(state: T): T {
  return (state?.origin === "equivalence" ? { ...state, origin: "heuristic" } : state) as T;
}

function OriginBadge({ state, onShowSource }: { state: FieldState | undefined; onShowSource: () => void }) {
  if (!state || (state.value === null && state.origin !== "user")) {
    return (
      <Badge variant="outline" className="border-dashed text-muted-foreground">
        Sin dato
      </Badge>
    );
  }
  switch (state.origin) {
    case "ai":
    case "heuristic":
      return (
        <button
          type="button"
          onClick={onShowSource}
          className="inline-flex max-w-full items-center gap-1 rounded-4xl border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          title="Ver en el documento"
        >
          {state.origin === "ai" ? <Sparkles className="size-3 shrink-0" aria-hidden /> : <FileSearch className="size-3 shrink-0" aria-hidden />}
          <span className="truncate">Leído de {state.sourceName ?? "los insumos"}</span>
        </button>
      );
    case "catalog":
      return (
        <Badge variant="outline" className="bg-secondary text-secondary-foreground">
          <BookOpenCheck aria-hidden /> {state.sourceName?.replace(/^Mantenedor:\s*/, "Mantenedor · ") ?? "Mantenedor"}
        </Badge>
      );
    case "user":
      return (
        <Badge variant="outline" className="border-ink/30 bg-ink/5 text-foreground dark:border-primary/40">
          <PenLine aria-hidden /> Corregido por ti
        </Badge>
      );
    case "default":
      return (
        <Badge variant="outline" className="text-muted-foreground">
          Valor por defecto
        </Badge>
      );
    // #67 RF-82: lo leído se reemplazó por una equivalencia aceptada de la empresa; la cita sigue a la vista
    case "equivalence":
      return (
        <button
          type="button"
          onClick={onShowSource}
          className="inline-flex max-w-full items-center gap-1 rounded-4xl border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          title="Ver en el documento"
        >
          <Repeat2 className="size-3 shrink-0" aria-hidden />
          <span className="truncate">Equivalencia de la empresa</span>
        </button>
      );
  }
}

export function FieldRow({ field, state, draft, issues, readOnly, active, onDraft, onCommit, onPick, onConfirm, onFocus, onShowSource, saveError }: FieldRowProps) {
  const id = `field-${field.key}`;
  const descId = `${id}-desc`;
  const needsConfirm = !!state?.requiresConfirmation;
  const confirmed = !!state?.confirmed;
  const pending = needsConfirm && !confirmed;
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level !== "error");
  const rutError = rutProblem(field, draft);
  const leido = comoLeido(state);
  const doubtful = isDoubtful(leido);
  const history = state?.history ?? [];
  const level = nivelDe(leido);
  const invalid = errors.length > 0 || !!rutError || !!saveError || (field.required && !draft.trim() && !!state);

  const control = (() => {
    const common = { id, onFocus, disabled: readOnly, "aria-describedby": descId, "aria-invalid": invalid || undefined } as const;
    switch (field.type) {
      case "longtext":
        return <Textarea {...common} value={draft} rows={4} onChange={(e) => onDraft(e.target.value)} onBlur={onCommit} className="min-h-24 bg-card font-serif text-[0.9rem] leading-relaxed" />;
      case "boolean":
        return (
          <div className="flex h-9 items-center gap-2">
            <Switch {...common} checked={draft === "true"} onCheckedChange={(v) => onPick(v ? "true" : "false")} />
            <span className="text-sm">{draft === "true" ? "Sí" : "No"}</span>
          </div>
        );
      case "enum": {
        const options = field.options ?? [];
        const extra = draft && !options.includes(draft) ? draft : null;
        return (
          <Select value={draft || undefined} onValueChange={onPick} disabled={readOnly}>
            <SelectTrigger {...common} className="h-9 w-full bg-card data-[size=default]:h-9">
              <SelectValue placeholder="Elige una opción" />
            </SelectTrigger>
            <SelectContent position="popper">
              {extra ? (
                <SelectItem value={extra}>
                  {extra} <span className="text-muted-foreground">(tal como se leyó)</span>
                </SelectItem>
              ) : null}
              {options.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
      case "money":
      case "number":
      case "percent": {
        const unit = field.type === "percent" ? "%" : field.unit;
        return (
          <div className="relative">
            <Input
              {...common}
              inputMode="decimal"
              value={draft}
              onChange={(e) => onDraft(e.target.value)}
              onBlur={onCommit}
              className={cn("h-9 bg-card text-right tabular-nums", unit && "pr-14")}
            />
            {unit ? <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-muted-foreground">{unit}</span> : null}
          </div>
        );
      }
      default:
        return (
          <Input
            {...common}
            value={draft}
            placeholder={field.type === "date" ? "dd-mm-aaaa o texto" : field.type === "rut" ? "12.345.678-5" : undefined}
            onChange={(e) => onDraft(e.target.value)}
            onBlur={onCommit}
            className={cn("h-9 bg-card", field.type === "rut" && "tabular-nums")}
          />
        );
    }
  })();

  return (
    <div
      id={`row-${field.key}`}
      className={cn(
        "scroll-mt-24 rounded-lg border bg-card p-3 transition-shadow",
        field.humanReview && "border-l-4 border-l-gold",
        pending && !field.humanReview && "border-l-4 border-l-warning",
        errors.length > 0 && "border-danger/50",
        active && "ring-2 ring-ring/40",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <Label htmlFor={id} className="text-sm font-medium">
          {field.label}
          {field.required ? (
            <span className="text-danger" aria-label="obligatorio">
              *
            </span>
          ) : null}
        </Label>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {field.humanReview ? (
            <Badge variant="outline" className="border-gold/50 bg-gold-soft text-gold-ink">
              <Gavel aria-hidden /> Criterio profesional
            </Badge>
          ) : null}
          {level ? <ToneBadge tone={TONO_NIVEL[level]}>{TEXTOS_NIVEL[level]}</ToneBadge> : null}
          <OriginBadge state={state} onShowSource={onShowSource} />
        </div>
      </div>

      <div className="mt-2">{control}</div>

      <div id={descId} className="mt-1.5 space-y-1 text-xs">
        {saveError ? (
          <p role="alert" className="flex items-start gap-1 text-danger">
            <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden /> {saveError}
          </p>
        ) : null}
        {rutError ? (
          <p className="flex items-center gap-1 text-danger">
            <AlertCircle className="size-3.5" aria-hidden /> {rutError}
          </p>
        ) : null}
        {errors.map((i, n) => (
          <p key={`e${n}`} className="flex items-start gap-1 text-danger">
            <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden /> {i.message}
          </p>
        ))}
        {warnings.map((i, n) => (
          <p key={`w${n}`} className="flex items-start gap-1 text-warning">
            <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden /> {i.message}
          </p>
        ))}
        {doubtful ? (
          <p className="flex items-start gap-1 text-warning">
            <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden /> Lectura dudosa ({Math.round((state?.confidence ?? 0) * 100)}% de seguridad): compárala con el documento.
          </p>
        ) : null}
        {state?.origin === "equivalence" && state.equivalence ? (
          <p className="break-words text-muted-foreground">Se leyó «{shownValue(field, state.equivalence.from)}» y se aplicó la equivalencia de la empresa.</p>
        ) : null}
        {state?.note ? (
          <p className="flex items-start gap-1 text-warning">
            <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden /> {state.note}
          </p>
        ) : null}
        {field.required && !draft.trim() && state ? <p className="text-muted-foreground">Dato obligatorio: si el documento no lo trae, complétalo tú. En la escritura un dato ausente sale como ______.</p> : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {state?.quote ? (
            <Collapsible>
              <CollapsibleTrigger className="group inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                <Quote className="size-3.5" aria-hidden /> Ver cita
                <ChevronDown className="size-3 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-1 max-w-prose rounded-md border-l-2 border-gold bg-muted/60 px-2.5 py-1.5 font-serif text-xs break-words italic">
                {state.quote}
              </CollapsibleContent>
            </Collapsible>
          ) : null}
          {history.length ? (
            <Popover>
              <PopoverTrigger className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                <History className="size-3.5" aria-hidden /> Historial ({history.length})
              </PopoverTrigger>
              <PopoverContent align="start" className="w-80">
                <p className="text-sm font-medium">Cambios de {field.label.toLowerCase()}</p>
                <ol className="max-h-60 space-y-2 overflow-y-auto text-xs">
                  {[...history].reverse().map((h, i) => (
                    <li key={i} className="rounded-md bg-muted/60 p-2">
                      <p className="break-words">
                        <span className="text-muted-foreground line-through">{shownValue(field, h.from)}</span> → <span className="font-medium">{shownValue(field, h.to)}</span>
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        {h.by} · {formatDateTime(h.at)}
                      </p>
                    </li>
                  ))}
                </ol>
              </PopoverContent>
            </Popover>
          ) : null}
        </div>
        {needsConfirm ? (
          <div className={cn("flex items-center gap-2 rounded-md px-2 py-1", pending ? "bg-warning-soft" : "bg-success-soft")}>
            <Checkbox id={`${id}-ok`} checked={confirmed} disabled={readOnly || (!!saveError && draft !== toEditable(field, state?.value))} onCheckedChange={(v) => onConfirm(v === true)} />
            <Label htmlFor={`${id}-ok`} className={cn("text-xs font-medium", pending ? "text-warning" : "text-success")}>
              {confirmed ? "Confirmado" : field.humanReview ? "Confirmar (criterio profesional)" : "Confirmar"}
            </Label>
          </div>
        ) : null}
      </div>
    </div>
  );
}
