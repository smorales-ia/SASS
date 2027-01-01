"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type CatalogItem, type PackInfo } from "@capabase/core/client";
import { ArrowLeft, ArrowRight, BookOpenCheck, Check, FileCheck2, FileUp, FolderTree, Layers, Loader2, Scale, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BottomBar } from "@/components/app/bottom-bar";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { Stepper } from "@/components/app/stepper";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";
import { useResource } from "@/lib/use-resource";
import { proposedRef, rowChoices } from "@/lib/catalog-fields";
import {
  DESCRIPCION_SIN_MANTENEDORES,
  ETIQUETA_NOMBRE,
  TEXTO_CARGANDO_MANTENEDORES,
  TITULO_ERROR_MANTENEDORES,
  type PropuestaAplicada,
  aplicarPropuesta,
  mantenedoresFaltantes,
  pendientesPropuesta,
  reemplazarPropuesta,
  textoPendientesPropuesta,
  textoPrimeroAgrega,
  titleOf,
} from "@/lib/lote";
import { cn } from "@/lib/utils";

type Template = PackInfo["templates"][number];

const STEPS = [
  { id: "operacion", label: "Operación" },
  { id: "insumos", label: "Insumos" },
  { id: "revision", label: "Lectura y revisión" },
];

const ICONS: Record<string, typeof Scale> = { Scale, FileCheck: FileCheck2 };

/** Valor del selector de fila (RF-61) para no elegir ninguna: la fila es opcional */
const SIN_FILA = "__sin_fila__";
/** Valor del selector de un mantenedor opcional (#96) para no elegir ninguno */
const SIN_ITEM = "__sin_item__";

/** La descripción del pack cierra con una nota técnica; la interfaz ya lo dice con sus propias palabras */
const plainDescription = (d: string) => d.replace(/\s*Plantilla fija: la IA solo lee los datos\.?$/, "");

export default function NuevaOperacionPage() {
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: "Nueva operación" }]);
  const router = useRouter();
  const { pack, canEdit } = useSession();
  const templates = pack.templates.filter((t) => !t.hidden);
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const template = templates.find((t) => t.id === templateId);
  const requires = template?.requires ?? [];
  const requiredCatalogs = [...new Set(templates.flatMap((t) => (t.requires ?? []).map((r) => r.catalog)))];

  const catalogs = useResource(async () => {
    const entries = await Promise.all(requiredCatalogs.map(async (c) => [c, await api.listCatalog(c)] as const));
    return Object.fromEntries(entries) as Record<string, CatalogItem[]>;
  });

  const [name, setName] = useState("");
  const [selections, setSelections] = useState<Record<string, string>>({});
  // RF-61: la fila elegida de un ítem (la unidad del proyecto), `{ "<catálogo>.<campo>": "<unidad>" }`; opcional
  const [rows, setRows] = useState<Record<string, string>>({});
  const choicesOf = (catalogId: string) => {
    const def = pack.catalogs.find((c) => c.id === catalogId);
    const item = catalogs.data?.[catalogId]?.find((i) => i.id === selections[catalogId]);
    return def ? rowChoices(def, item) : null;
  };
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // RF-66: la ODE leída con el lector local propone el comprador, la mutuaria y el proyecto; se sube al crear
  const [ode, setOde] = useState<File | null>(null);
  const [readingOde, setReadingOde] = useState(false);
  const [odeError, setOdeError] = useState<string | null>(null);
  const [odePending, setOdePending] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // lo que puso la última ODE leída: al leer otra, eso se vacía si nadie lo cambió (no se mezclan dos compradores)
  const [lastApplied, setLastApplied] = useState<PropuestaAplicada | null>(null);
  // el formulario del último render, para no pisar lo que se escriba mientras se lee la ODE
  const formRef = useRef({ name, selections, rows });
  formRef.current = { name, selections, rows };

  async function readOde(file: File) {
    if (!template?.intake || readingOde) return;
    setReadingOde(true);
    setOdeError(null);
    setOdePending(null);
    try {
      const propuesta = await api.proposeFromFile(template.id, file);
      const loaded = catalogs.data ?? {};
      const applied = aplicarPropuesta(propuesta, requires, loaded);
      const next = reemplazarPropuesta(formRef.current, lastApplied, applied);
      setName(next.name);
      setSelections(next.selections);
      setRows(next.rows);
      setLastApplied(applied);
      setOdePending(textoPendientesPropuesta(pendientesPropuesta(propuesta, requires, loaded)));
      setOde(file);
    } catch (err) {
      setOdeError(errorMessage(err));
    } finally {
      setReadingOde(false);
    }
  }

  const missing = mantenedoresFaltantes(requires, catalogs.data);
  const selectedTitle = (catalogId: string) => {
    const item = catalogs.data?.[catalogId]?.find((i) => i.id === selections[catalogId]);
    return item ? titleOf(pack.catalogs, catalogId, item) : null;
  };
  // #96: lo opcional (banco alzante, apoderado) no hace falta para crear
  const ready = !!template && name.trim().length > 1 && requires.filter((r) => r.required !== false).every((r) => selections[r.catalog]);

  /** Elegir un ítem: limpia su fila y, si el ítem asocia opciones de un mantenedor opcional aún sin elegir, propone la primera que exista (#96) */
  function choose(catalogId: string, itemId: string) {
    const item = catalogs.data?.[catalogId]?.find((i) => i.id === itemId);
    const refs = pack.catalogs.find((c) => c.id === catalogId)?.fields.filter((f) => f.type === "refs" && f.ref) ?? [];
    setSelections((s) => {
      const next = { ...s, [catalogId]: itemId };
      for (const f of refs) {
        const destino = f.ref!.catalog;
        if (next[destino] || !requires.some((r) => r.catalog === destino && r.required === false)) continue;
        const propuesto = proposedRef(item, f.key, catalogs.data?.[destino] ?? []);
        if (propuesto) next[destino] = propuesto;
      }
      return next;
    });
    // cambiar el ítem limpia la fila elegida (RF-61)
    setRows((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(`${catalogId}.`))));
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || !template) return;
    setCreating(true);
    setError(null);
    try {
      const picked = Object.fromEntries(requires.filter((r) => selections[r.catalog]).map((r) => [r.catalog, selections[r.catalog]]));
      const selectionRows: Record<string, string> = {};
      for (const r of requires) {
        const choices = choicesOf(r.catalog);
        if (choices && rows[choices.key] && choices.options.includes(rows[choices.key])) selectionRows[choices.key] = rows[choices.key];
      }
      const job = await api.createJob({ templateId: template.id, name: name.trim(), selections: picked, ...(Object.keys(selectionRows).length ? { selectionRows } : {}) });
      // la ODE leída se sube a la operación nueva; si no se sube, la operación queda creada y se avisa (S9)
      let odeUploaded = true;
      if (ode && template.intake) {
        try {
          odeUploaded = !(await api.uploadFiles(job.id, [ode])).rejected.length;
        } catch {
          odeUploaded = false;
        }
      }
      if (odeUploaded) toast.success("Operación creada. Ahora entrega los insumos.");
      else toast.error("La operación se creó, pero la ODE no se subió. Súbela en Insumos.");
      router.push(`/operaciones/${job.id}/insumos`);
    } catch (err) {
      setError(errorMessage(err, "No se pudo crear la operación. Inténtalo de nuevo."));
      setCreating(false);
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Nueva operación" title="Crea tu operación" description="Sigue los pasos: primero la operación, después los insumos y al final la lectura y tu revisión dato por dato." />
      <Stepper steps={STEPS} current="operacion" className="mt-7 mb-8" />

      {!canEdit ? (
        <Alert>
          <AlertDescription>Tu rol es de solo lectura: puedes ver las operaciones, pero no crear nuevas. Pide a la persona administradora que cambie tu rol.</AlertDescription>
        </Alert>
      ) : catalogs.error ? (
        <ErrorState title={TITULO_ERROR_MANTENEDORES} error={catalogs.error} onRetry={() => void catalogs.reload()} />
      ) : catalogs.loading && !catalogs.data ? (
        <LoadingState label={TEXTO_CARGANDO_MANTENEDORES} />
      ) : (
        <form onSubmit={create} id="nueva-operacion" className="space-y-8">
          <section aria-labelledby="h-plantilla">
            <div className="mb-4">
              <h2 id="h-plantilla" className="text-xl font-bold text-primary">
                ¿Qué documento necesitas?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">Cada plantilla es fija: el sistema solo lee los datos de los insumos y tú los apruebas antes de generar.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="Plantilla">
              {templates.map((t) => (
                <TemplateCard key={t.id} template={t} active={t.id === templateId} onSelect={() => setTemplateId(t.id)} />
              ))}
            </div>
          </section>

          {missing.length ? (
            <EmptyState
              icon={BookOpenCheck}
              title={textoPrimeroAgrega(missing)}
              description={DESCRIPCION_SIN_MANTENEDORES}
              action={
                <Button asChild variant="brand">
                  <Link href="/mantenedores">Ir a Mantenedores</Link>
                </Button>
              }
            />
          ) : (
            <section aria-labelledby="h-datos" className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <Card className="py-0">
                <CardContent className="flex flex-col gap-5 p-5">
                  <div>
                    <h2 id="h-datos" className="font-bold text-primary">
                      Datos de la operación
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">Todo esto se puede corregir más adelante en la revisión de datos.</p>
                  </div>
                  {template?.intake ? (
                    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-primary">Crear desde la ODE</h3>
                        <Button asChild variant="link" className="h-auto min-h-11 px-0 sm:min-h-0">
                          <Link href="/operaciones/lote">
                            <Layers data-icon="inline-start" aria-hidden /> Crear varias en lote
                          </Link>
                        </Button>
                      </div>
                      <label
                        htmlFor="ode-file"
                        aria-disabled={readingOde}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (!readingOde) setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragging(false);
                          const f = e.dataTransfer.files[0];
                          if (f) void readOde(f);
                        }}
                        className={cn(
                          "flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                          dragging ? "border-brand bg-muted" : "border-primary/25 bg-card hover:border-primary/40",
                          readingOde && "cursor-wait opacity-70",
                        )}
                      >
                        {readingOde ? <Loader2 className="size-6 animate-spin text-brand" aria-hidden /> : <FileUp className="size-6 text-primary" aria-hidden />}
                        <span className="text-sm font-semibold text-primary" role={readingOde ? "status" : undefined}>
                          {readingOde ? "Leyendo la ODE…" : "Suelta aquí la ODE o elígela"}
                        </span>
                        {ode && !readingOde ? <span className="max-w-full truncate text-xs text-muted-foreground">{ode.name}</span> : null}
                        <input
                          id="ode-file"
                          type="file"
                          aria-label="Suelta aquí la ODE o elígela"
                          className="sr-only"
                          disabled={readingOde}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void readOde(f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {odePending ? (
                        <Alert>
                          <AlertDescription>{odePending}</AlertDescription>
                        </Alert>
                      ) : null}
                      {odeError ? (
                        <Alert variant="destructive">
                          <AlertDescription>{odeError}</AlertDescription>
                        </Alert>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="op-name">{ETIQUETA_NOMBRE}</Label>
                    <Input id="op-name" required autoFocus placeholder="Nombre y apellidos, como se usa en la carpeta" value={name} onChange={(e) => setName(e.target.value)} aria-describedby="op-name-hint" className="h-10" />
                    <p id="op-name-hint" className="text-xs text-muted-foreground">
                      Identifica la operación y da nombre a la carpeta del comprador.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {requires.map((r) => (
                      <div key={r.catalog} className="flex flex-col gap-2">
                        <Label htmlFor={`sel-${r.catalog}`}>{r.label}</Label>
                        <Select value={selections[r.catalog] ?? ""} onValueChange={(v) => choose(r.catalog, v === SIN_ITEM ? "" : v)}>
                          <SelectTrigger id={`sel-${r.catalog}`} className="h-10 w-full data-[size=default]:h-10">
                            <SelectValue placeholder={`Elige ${r.label.toLowerCase()}`} />
                          </SelectTrigger>
                          <SelectContent position="popper">
                            {r.required === false ? <SelectItem value={SIN_ITEM}>{`Sin ${r.label.toLowerCase()}`}</SelectItem> : null}
                            {(catalogs.data?.[r.catalog] ?? []).map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {titleOf(pack.catalogs, r.catalog, item)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                    {requires.map((r) => {
                      const choices = choicesOf(r.catalog);
                      if (!choices) return null;
                      const sin = `Sin ${choices.label.toLowerCase()}`;
                      return (
                        <div key={choices.key} className="flex flex-col gap-2">
                          <Label htmlFor={`row-${r.catalog}`}>{choices.label}</Label>
                          <Select
                            value={rows[choices.key] ?? ""}
                            onValueChange={(v) => setRows((x) => ({ ...x, [choices.key]: v === SIN_FILA ? "" : v }))}
                          >
                            <SelectTrigger id={`row-${r.catalog}`} className="h-10 w-full data-[size=default]:h-10">
                              <SelectValue placeholder={`Elige ${choices.label.toLowerCase()}`} />
                            </SelectTrigger>
                            <SelectContent position="popper">
                              <SelectItem value={SIN_FILA}>{sin}</SelectItem>
                              {choices.options.map((o) => (
                                <SelectItem key={o} value={o}>
                                  {o}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                  {error ? (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  ) : null}
                </CardContent>
              </Card>

              <div className="flex flex-col gap-4">
                <Card className="py-0">
                  <CardContent className="p-5">
                    <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      <FolderTree className="size-4" aria-hidden /> Carpeta del comprador
                    </p>
                    <p className="mt-2 text-sm font-medium break-words text-primary">
                      {[selectedTitle("mutuarias") ?? "Mutuaria", selectedTitle("proyectos") ?? "Proyecto", "Operaciones individuales", name.trim() || "Comprador"].join(" / ")}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">Si no existe se crea con esta estructura; nunca se duplican las carpetas de la mutuaria ni del proyecto. Los insumos y los documentos generados quedan ahí.</p>
                  </CardContent>
                </Card>
                {template ? (
                  <Card className="border-0 bg-ink py-0 text-ink-foreground ring-0">
                    <CardContent className="p-5">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <ShieldCheck className="size-4 text-gold" aria-hidden /> {template.name}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-ink-foreground/80">{plainDescription(template.description)}</p>
                      {template.inputHint ? (
                        <p className="mt-3 text-xs text-ink-foreground/70">
                          <span className="font-semibold text-ink-foreground">Entra:</span> {template.inputHint}
                        </p>
                      ) : null}
                      {template.outputHint ? (
                        <p className="mt-1 text-xs text-ink-foreground/70">
                          <span className="font-semibold text-ink-foreground">Sale:</span> {template.outputHint}
                        </p>
                      ) : null}
                    </CardContent>
                  </Card>
                ) : null}
              </div>
            </section>
          )}
        </form>
      )}

      {canEdit ? (
        <BottomBar note="Todavía no se genera nada: primero entregas los insumos y revisas los datos.">
          <Button asChild variant="ghost" className="self-start">
            <Link href="/inicio">
              <ArrowLeft data-icon="inline-start" aria-hidden /> Salir
            </Link>
          </Button>
          <Button type="submit" form="nueva-operacion" variant="brand" className="h-11 min-w-40" disabled={!ready || creating || readingOde || !!missing.length}>
            {creating ? (
              <>
                <Loader2 className="animate-spin" aria-hidden /> Creando la operación…
              </>
            ) : (
              <>
                Crear y entregar insumos <ArrowRight data-icon="inline-end" aria-hidden />
              </>
            )}
          </Button>
        </BottomBar>
      ) : null}
    </div>
  );
}

function TemplateCard({ template, active, onSelect }: { template: Template; active: boolean; onSelect: () => void }) {
  const Icon = ICONS[template.icon ?? ""] ?? Scale;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={cn(
        "w-full min-w-0 rounded-lg border bg-card p-4 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-brand ring-2 ring-brand/30" : "border-border hover:border-primary/30",
      )}
    >
      <div className="mb-3 flex items-start justify-between">
        <span className="grid size-10 place-items-center rounded-md bg-muted text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        {active ? (
          <span className="grid size-6 place-items-center rounded-full bg-brand text-brand-foreground" aria-hidden>
            <Check className="size-4" />
          </span>
        ) : null}
      </div>
      <span className="block font-bold text-primary">{template.name}</span>
      <span className="mt-1 block min-h-10 text-sm leading-5 text-muted-foreground">{plainDescription(template.description)}</span>
      {template.inputHint || template.outputHint ? (
        <span className="mt-4 flex min-w-0 items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">{template.inputHint}</span>
          <ArrowRight className="size-3 shrink-0 text-link" aria-hidden />
          <span className="min-w-0 truncate font-medium text-primary">{template.outputHint}</span>
        </span>
      ) : null}
    </button>
  );
}
