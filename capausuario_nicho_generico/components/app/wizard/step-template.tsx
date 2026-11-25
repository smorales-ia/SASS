"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, CheckIcon, LoaderIcon, SearchIcon, SearchXIcon } from "lucide-react";
import type { PackInfo } from "@capabase/core/client";
import { EmptyState } from "@/components/app/empty-state";
import { TemplateIcon } from "@/components/app/template-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FROM_SCRATCH_TEMPLATE_ID } from "@/lib/jobs";
import { cn } from "@/lib/utils";

type Template = PackInfo["templates"][number];

interface StepTemplateProps {
  templates: Template[];
  selectedId: string | undefined;
  pendingId: string | null;
  onSelect: (id: string) => void;
}

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export function StepTemplate({ templates, selectedId, pendingId, onSelect }: StepTemplateProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const visible = templates.filter((t) => !t.hidden);
  const scratch = visible.find((t) => t.id === FROM_SCRATCH_TEMPLATE_ID);
  const gallery = visible.filter((t) => t.id !== FROM_SCRATCH_TEMPLATE_ID);
  const categories = useMemo(() => Array.from(new Set(gallery.map((t) => t.category))), [gallery]);

  const q = normalize(query.trim());
  const filtered = gallery.filter((t) => (!category || t.category === category) && (!q || normalize(`${t.name} ${t.description}`).includes(q)));
  const showScratch = scratch && !category && (!q || normalize(`${scratch.name} ${scratch.description}`).includes(q));
  const nothing = filtered.length === 0 && !showScratch;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl text-foreground md:text-3xl">Elige qué quieres generar</h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">Selecciona una plantilla. Podrás ajustar los detalles en el siguiente paso.</p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar plantillas"
            aria-label="Buscar plantillas"
            className="h-10 bg-card pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
          <Chip active={!category} onClick={() => setCategory(null)}>
            Todas
          </Chip>
          {categories.map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(category === c ? null : c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>

      {nothing ? (
        <EmptyState
          icon={SearchXIcon}
          title="No encontramos plantillas con ese nombre"
          description="Prueba con otra palabra o revisa todas las plantillas."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory(null);
              }}
            >
              Ver todas las plantillas
            </Button>
          }
        />
      ) : (
        <div role="radiogroup" aria-label="Plantillas" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((t) => (
            <TemplateCard key={t.id} template={t} selected={selectedId === t.id} pending={pendingId === t.id} onSelect={() => onSelect(t.id)} />
          ))}
          {showScratch && scratch && (
            <TemplateCard template={scratch} selected={selectedId === scratch.id} pending={pendingId === scratch.id} onSelect={() => onSelect(scratch.id)} dashed />
          )}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

function TemplateCard({ template, selected, pending, onSelect, dashed }: { template: Template; selected: boolean; pending: boolean; onSelect: () => void; dashed?: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "relative flex h-full flex-col gap-3 rounded-xl border-2 bg-card p-4 text-left transition-all outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
        dashed && "border-dashed bg-transparent",
        selected ? "border-accent shadow-md" : dashed ? "border-input" : "border-transparent ring-1 ring-border",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={cn("flex size-11 items-center justify-center rounded-lg", selected ? "bg-accent text-accent-foreground" : "bg-muted text-primary dark:text-foreground")}>
          <TemplateIcon name={template.icon} className="size-5" />
        </span>
        {pending ? (
          <LoaderIcon className="size-5 animate-spin text-muted-foreground" aria-label="Guardando selección" />
        ) : (
          selected && (
            <span className="flex size-6 items-center justify-center rounded-full bg-accent text-accent-foreground" aria-hidden>
              <CheckIcon className="size-4" />
            </span>
          )
        )}
      </div>
      <div>
        <p className="font-semibold text-foreground">{template.name}</p>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{template.description}</p>
      </div>
      {(template.inputHint || template.outputHint) && (
        <p className="mt-auto flex items-center gap-1.5 rounded-md bg-muted px-2 py-1.5 text-xs text-foreground">
          <span className="truncate">{template.inputHint}</span>
          <ArrowRightIcon className="size-3.5 shrink-0 text-accent" aria-label="se convierte en" />
          <span className="truncate font-medium">{template.outputHint}</span>
        </p>
      )}
    </button>
  );
}
