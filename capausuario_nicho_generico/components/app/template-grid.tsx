"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, CheckIcon, FileInputIcon, FileOutputIcon, InfoIcon, LoaderIcon, PlusIcon, SearchIcon, SearchXIcon } from "lucide-react";
import type { PackInfo } from "@capabase/core/client";
import { TemplateIcon } from "@/components/app/template-icon";
import { WarningAlert } from "@/components/app/warning-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { FROM_SCRATCH_TEMPLATE_ID } from "@/lib/jobs";
import { cn } from "@/lib/utils";

export type Template = PackInfo["templates"][number];

const ALL = "Todas";

interface TemplateGridProps {
  templates: Template[];
  /** `browse`: catálogo con botón «Usar»; `select`: cada tarjeta es una opción (asistente) */
  mode: "browse" | "select";
  selectedId?: string;
  pendingId?: string | null;
  /** Elegir o usar una plantilla; ausente cuando el rol no puede crear documentos */
  onChoose?: (id: string) => void;
  chooseLabel?: string;
}

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Catálogo de plantillas del pack con filtros por categoría y búsqueda */
export function TemplateGrid({ templates, mode, selectedId, pendingId, onChoose, chooseLabel = "Usar esta plantilla" }: TemplateGridProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(ALL);
  const [detail, setDetail] = useState<Template | null>(null);

  const visible = templates.filter((t) => !t.hidden);
  const scratch = visible.find((t) => t.id === FROM_SCRATCH_TEMPLATE_ID);
  const gallery = visible.filter((t) => t.id !== FROM_SCRATCH_TEMPLATE_ID);
  const categories = useMemo(() => Array.from(new Set(gallery.map((t) => t.category))), [gallery]);

  const q = normalize(query.trim());
  const filtered = gallery.filter((t) => (category === ALL || t.category === category) && (!q || normalize(`${t.name} ${t.description} ${t.category}`).includes(q)));
  const showScratch = !!scratch && category === ALL && (!q || normalize(`${scratch.name} ${scratch.description}`).includes(q));
  const nothing = filtered.length === 0 && !showScratch;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="relative max-w-md">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar una plantilla" aria-label="Buscar una plantilla" className="h-9 bg-card pl-9" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
          {[ALL, ...categories].map((c) => {
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(c)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {nothing ? (
        <Empty className="rounded-xl border border-dashed border-border bg-card/60 py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No encontramos plantillas con ese nombre</EmptyTitle>
            <EmptyDescription>Prueba con otra palabra o revisa todas las plantillas.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory(ALL);
              }}
            >
              Ver todas las plantillas
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div role={mode === "select" ? "radiogroup" : undefined} aria-label={mode === "select" ? "Plantillas" : undefined} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <TemplateCard key={t.id} template={t} mode={mode} selected={selectedId === t.id} pending={pendingId === t.id} onChoose={onChoose} chooseLabel={chooseLabel} onDetail={() => setDetail(t)} />
          ))}
          {showScratch && scratch && <ScratchCard template={scratch} mode={mode} selected={selectedId === scratch.id} pending={pendingId === scratch.id} onChoose={onChoose} />}
        </div>
      )}

      <TemplateDetailDialog template={detail} onClose={() => setDetail(null)} onChoose={onChoose} chooseLabel={chooseLabel} />
    </div>
  );
}

function TemplateCard({
  template,
  mode,
  selected,
  pending,
  onChoose,
  chooseLabel,
  onDetail,
}: {
  template: Template;
  mode: "browse" | "select";
  selected: boolean;
  pending: boolean;
  onChoose?: (id: string) => void;
  chooseLabel: string;
  onDetail: () => void;
}) {
  const selectable = mode === "select" && !!onChoose;
  return (
    <Card className={cn("relative flex flex-col transition-shadow", selectable && "hover:shadow-md", selected && "ring-2 ring-primary")}>
      {selectable && (
        <button
          type="button"
          role="radio"
          aria-checked={selected}
          aria-label={`Elegir ${template.name}`}
          onClick={() => onChoose(template.id)}
          className="absolute inset-0 z-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      )}
      <CardHeader className="pointer-events-none relative">
        <div className="flex items-start justify-between gap-3">
          <span className={cn("flex size-11 items-center justify-center rounded-lg", selected ? "bg-primary text-primary-foreground" : "bg-primary text-primary-foreground")} aria-hidden>
            <TemplateIcon name={template.icon} className="size-5" />
          </span>
          <div className="flex items-center gap-2">
            {template.mode === "dynamic" && <Badge className="border-warning/30 bg-warning-surface text-warning-foreground">Borrador revisable</Badge>}
            {pending ? (
              <LoaderIcon className="size-5 animate-spin text-muted-foreground" aria-label="Guardando la selección" />
            ) : (
              selected && (
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
                  <CheckIcon className="size-4" />
                </span>
              )
            )}
          </div>
        </div>
        <CardTitle className="mt-3 text-base leading-snug font-semibold text-pretty">{template.name}</CardTitle>
        <CardDescription className="line-clamp-2">{template.description}</CardDescription>
      </CardHeader>
      <CardContent className="pointer-events-none relative mt-auto">
        <TemplateMeta template={template} />
      </CardContent>
      <CardFooter className="relative z-10 flex-col items-stretch gap-2 border-0 bg-transparent pt-0">
        {mode === "browse" && onChoose && (
          <Button className="w-full" onClick={() => onChoose(template.id)}>
            {chooseLabel}
          </Button>
        )}
        <Button variant="ghost" className="w-full text-muted-foreground" onClick={onDetail}>
          <InfoIcon aria-hidden />
          Ver detalle
        </Button>
      </CardFooter>
    </Card>
  );
}

function ScratchCard({ template, mode, selected, pending, onChoose }: { template: Template; mode: "browse" | "select"; selected: boolean; pending: boolean; onChoose?: (id: string) => void }) {
  const Inner = (
    <>
      <span className="flex size-11 items-center justify-center rounded-full border border-border bg-card" aria-hidden>
        {pending ? <LoaderIcon className="size-5 animate-spin text-muted-foreground" /> : selected ? <CheckIcon className="size-5 text-primary" /> : <PlusIcon className="size-5 text-primary" />}
      </span>
      <span className="text-sm font-medium text-foreground text-balance">¿No encuentras lo que buscas? {template.description}</span>
      <span className="text-xs font-medium text-primary">{template.name}</span>
    </>
  );
  const cls = "flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl px-6 py-10 text-center outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50";
  return (
    <Card className={cn("border-2 border-dashed border-border bg-transparent py-0 shadow-none ring-0", selected && "border-primary bg-accent/40")}>
      {onChoose ? (
        <button type="button" role={mode === "select" ? "radio" : undefined} aria-checked={mode === "select" ? selected : undefined} onClick={() => onChoose(template.id)} className={cls}>
          {Inner}
        </button>
      ) : (
        <div className={cls}>{Inner}</div>
      )}
    </Card>
  );
}

function TemplateMeta({ template }: { template: Template }) {
  if (!template.inputHint && !template.outputHint) return null;
  return (
    <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
      <FileInputIcon className="size-4 shrink-0 text-foreground/60" aria-hidden />
      <span className="truncate font-medium text-foreground/80">{template.inputHint}</span>
      <ArrowRightIcon className="size-3.5 shrink-0" aria-label="se convierte en" />
      <FileOutputIcon className="size-4 shrink-0 text-foreground/60" aria-hidden />
      <span className="truncate font-medium text-foreground/80">{template.outputHint}</span>
    </div>
  );
}

function TemplateDetailDialog({ template, onClose, onChoose, chooseLabel }: { template: Template | null; onClose: () => void; onChoose?: (id: string) => void; chooseLabel: string }) {
  return (
    <Dialog open={!!template} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {template && (
          <>
            <DialogHeader>
              <DialogTitle>{template.name}</DialogTitle>
              <DialogDescription>{template.description}</DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
                <TemplateIcon name={template.icon} className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{template.category}</p>
                <p className="text-xs text-muted-foreground">
                  {template.inputHint} → {template.outputHint}
                </p>
              </div>
            </div>

            {template.sections && template.sections.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold tracking-wide text-primary uppercase">Qué incluye</p>
                <ul className="grid gap-1 text-sm sm:grid-cols-2">
                  {template.sections.map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <CheckIcon className="size-3.5 shrink-0 text-success" aria-hidden />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <WarningAlert>
              {template.mode === "dynamic"
                ? "El resultado es un borrador redactado a partir de tus archivos. Lo que no esté en ellos queda en blanco, y debes revisarlo antes de usarlo."
                : "El resultado se completa solo con lo que aparece en tus archivos. Lo que no esté en ellos queda en blanco."}
            </WarningAlert>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Cerrar
              </Button>
              {onChoose && (
                <Button
                  onClick={() => {
                    onChoose(template.id);
                    onClose();
                  }}
                >
                  {chooseLabel}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
