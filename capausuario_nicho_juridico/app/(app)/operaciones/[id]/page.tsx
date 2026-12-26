"use client";

import { useState } from "react";
import Link from "next/link";
import { displayValue } from "@capabase/core";
import { api, type FieldDef, type GeneratedOutput, type Job } from "@capabase/core/client";
import { CarpetaPendiente, PlazosOperacion } from "@capabase/estructura/marco";
import { AlertCircle, ArrowDownToLine, ChevronDown, ChevronUp, ClipboardCheck, Clock3, FileCheck2, FileText, FolderOpen, History, PenLine, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { DocumentPreview } from "@/components/app/document-preview";
import { EnviarDocumento } from "@/components/app/enviar-documento";
import { InformeDownloads } from "@/components/app/informe-downloads";
import { OperationHeader, outputNoun } from "@/components/app/operation-header";
import { ProcessTimeline } from "@/components/app/process-timeline";
import { SeguimientoEnlaces } from "@/components/app/seguimiento-enlaces";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { SIN_DATO, tiempoPorEtapa } from "@/lib/etapas";
import { errorMessage, formatDateTime, splitPath } from "@/lib/format";
import { estadoInformeFinal } from "@/lib/informe-final";
import { primaryAction } from "@/lib/status";
import { useJob } from "@/lib/use-job";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

const SUMMARY_KEYS = ["comprador.nombre", "comprador.rut", "comprador.estadoCivil", "inmueble.direccion", "inmueble.rol", "precio", "credito.monto", "subsidio.total", "credito.plazo", "credito.tasa", "resolucion.numero"];
const LEVEL_LABEL: Record<string, string> = { rapido: "Rápido", equilibrado: "Equilibrado", maxima: "Máxima precisión" };

export default function OperacionPage() {
  const { id, job, error, loading, reload, setData } = useJob();
  const { canEdit } = useSession();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación" }]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Abriendo la operación…" />;
  if (!job) return null;

  const outputs = job.outputs.filter((o) => o.templateId === job.templateId);
  const noun = outputNoun(job);
  return (
    <div className="space-y-8">
      <OperationHeader
        job={job}
        current="escritura"
        eyebrow="Resultado"
        onJobChange={setData}
        actions={
          outputs.length && job.status !== "generando" ? (
            <>
              <Button asChild variant="outline">
                <Link href={`/operaciones/${id}/revision`}>
                  <PenLine data-icon="inline-start" aria-hidden /> Corregir datos
                </Link>
              </Button>
              <Button asChild variant="brand">
                <Link href={`/operaciones/${id}/visto-bueno`}>
                  <ClipboardCheck data-icon="inline-start" aria-hidden /> {noun.singular === "escritura" ? "Visto bueno" : "Cotejar"}
                </Link>
              </Button>
            </>
          ) : null
        }
      />
      {job.status === "generando" ? <GeneratingProgress job={job} /> : outputs.length ? <Result job={job} onJob={setData} /> : <NotGenerated job={job} />}
      <TiempoEtapas job={job} />
      {/* #66 RF-72: fechas con vencimiento, en todo estado de la operación; las edita un editor o admin */}
      <PlazosOperacion jobId={job.id} puedeEditar={canEdit} />
      {/* #66 RF-73: enlace público de solo lectura con la etapa y sus fechas; lo crean y anulan un editor o admin */}
      <SeguimientoEnlaces jobId={job.id} />
    </div>
  );
}

function NotGenerated({ job }: { job: Job }) {
  const action = primaryAction(job.id, job.status, job.templateId);
  const noun = outputNoun(job);
  const description: Partial<Record<Job["status"], string>> = {
    borrador: "Esta operación todavía no tiene insumos. Entrega la ODE y los demás documentos para leer los datos.",
    documentos_cargados: "Los insumos están cargados. Lee los datos para revisarlos.",
    extrayendo: "Estamos leyendo los datos de los insumos.",
    pendiente_revision: `Los datos están listos para tu revisión. ${noun.article === "la" ? "La" : "El"} ${noun.singular} se genera solo cuando apruebes.`,
    aprobada: "Los datos están aprobados.",
    error_extraccion: "No pudimos leer los datos de los insumos. Tus archivos están a salvo.",
    error_generacion: job.error ?? `No pudimos generar ${noun.article} ${noun.singular}. Tus datos están a salvo.`,
    cancelada: "El proceso se detuvo. Puedes retomarlo desde los insumos.",
  };
  return (
    <EmptyState
      icon={job.status.startsWith("error") ? AlertCircle : FileText}
      title={`Aún no hay ${noun.singular}`}
      description={description[job.status]}
      action={
        <Button asChild variant="brand">
          <Link href={action.href}>{action.label}</Link>
        </Button>
      }
    />
  );
}

const GEN_LABELS = { redactar: "Rellenando tu plantilla fija con los datos aprobados", formato: "Armando los documentos y dejándolos en la carpeta del comprador" } as const;

function GeneratingProgress({ job }: { job: Job }) {
  const noun = outputNoun(job);
  const pct = Math.max(0, Math.min(100, Math.round(((job.progress - 50) / 50) * 100)));
  return (
    <ProcessTimeline job={job} title={`Generando ${noun.article} ${noun.singular}`} lead="Con la plantilla fija y los datos que aprobaste; nada se redacta con IA" stepIds={["redactar", "formato"]} labels={GEN_LABELS} pct={pct} hint="Suele tomar menos de un minuto. El resultado aparece aquí mismo.">
      <Button asChild variant="outline" className="shrink-0">
        <Link href="/inicio">Volver al inicio</Link>
      </Button>
    </ProcessTimeline>
  );
}

function DownloadMenu({ job, out, label, className }: { job: Job; out: GeneratedOutput; label: string; className?: string }) {
  const { session } = useSession();
  const preferred = session.org.settings.defaultFormat;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="brand" className={cn("h-11 w-full", className)}>
          <ArrowDownToLine data-icon="inline-start" aria-hidden /> {label} <ChevronDown data-icon="inline-end" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem asChild>
          <a href={api.outputUrl(job.id, out.id, "docx")} download>
            <FileText aria-hidden /> Word (.docx){preferred === "docx" ? " · Predeterminado" : ""}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={api.outputUrl(job.id, out.id, "pdf")} download>
            <FileText aria-hidden /> PDF{preferred === "pdf" ? " · Predeterminado" : ""}
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** #66 RF-67: tiempo en cada etapa, sumando las veces que la operación estuvo en ella */
function TiempoEtapas({ job }: { job: Job }) {
  const { pack } = useSession();
  const etapas = pack.stages ?? [];
  if (!etapas.length) return null;
  const filas = tiempoPorEtapa(etapas, job.stageHistory, new Date());
  return (
    <Card className="py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
          <Clock3 className="size-4 text-link" aria-hidden /> Tiempo en cada etapa
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 pt-2">
        {filas.length ? (
          <ul className="space-y-1 text-sm">
            {filas.map((f) => (
              <li key={f} className="break-words text-primary">
                {f}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{SIN_DATO}</p>
        )}
      </CardContent>
    </Card>
  );
}

function Result({ job, onJob }: { job: Job; onJob: (j: Job) => void }) {
  const { pack, canEdit } = useSession();
  const noun = outputNoun(job);
  const outputs = job.outputs.filter((o) => o.templateId === job.templateId);
  // #66 RF-71: el informe final se cierra en la misma operación; el definitivo reemplaza al borrador
  // (una operación aparte de informe final no tiene cierre: su propio documento ya es el informe)
  const informe = pack.templates.find((t) => t.id === job.templateId)?.closing ? estadoInformeFinal(job) : { definitivo: null, borrador: null };
  const latest = outputs[outputs.length - 1];
  const [selectedId, setSelectedId] = useState(latest.id);
  const selected = outputs.find((o) => o.id === selectedId) ?? latest;
  const blocks = useResource(() => api.outputBlocks(job.id, selected.id), [job.id, selected.id]);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const defs = new Map(pack.fields.map((f) => [f.key, f]));
  const outdated = job.status === "pendiente_revision" || job.status === "error_generacion";
  const folder = latest.deliveredTo ? splitPath(latest.deliveredTo) : null;
  const level = LEVEL_LABEL[job.params.level ?? ""] ?? LEVEL_LABEL.equilibrado;
  const Title = noun.singular === "escritura" ? "Escritura generada" : "Informe generado";

  async function sendFeedback(rating: "up" | "down") {
    setSendingFeedback(true);
    try {
      onJob(await api.feedback(job.id, rating));
      toast.success(rating === "up" ? "Gracias por compartir tu opinión." : "Gracias. Tendremos en cuenta tu comentario.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSendingFeedback(false);
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <section aria-label={`Vista previa de ${noun.article} ${noun.singular}`} className="min-w-0">
        {outdated ? (
          <Alert className="mb-4 border-warning/40 bg-warning-soft">
            <AlertCircle className="text-warning" aria-hidden />
            <AlertTitle>Hay correcciones sin aprobar</AlertTitle>
            <AlertDescription>
              Esta es la última versión generada. Corregiste datos después; apruébalos para generar una nueva versión.
              <Button asChild size="sm" variant="outline" className="mt-2">
                <Link href={`/operaciones/${job.id}/revision`}>Ir a la revisión</Link>
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-primary">Vista previa · {selected.name}</p>
          <span className="text-xs text-muted-foreground">
            Versión {selected.version} · {formatDateTime(selected.createdAt)}
            {selected.id !== latest.id ? " · versión anterior" : ""}
          </span>
        </div>
        <div className="max-h-[72vh] overflow-y-auto rounded-lg border border-border bg-muted/60 p-3 shadow-sm sm:p-6">
          {blocks.error ? (
            <ErrorState title="No pudimos mostrar la vista previa" error={blocks.error} onRetry={() => void blocks.reload()} />
          ) : blocks.loading && !blocks.data ? (
            <div className="mx-auto max-w-[52rem] space-y-3 rounded-sm bg-paper p-10" role="status" aria-label="Preparando la vista previa">
              <Skeleton className="mx-auto h-5 w-2/3" />
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-3 w-full" />
              ))}
              <p className="pt-2 text-center text-xs text-muted-foreground">Preparando la vista previa…</p>
            </div>
          ) : (
            <DocumentPreview blocks={blocks.data ?? []} label={`Vista previa de ${noun.article} ${noun.singular}`} />
          )}
        </div>
        <div className="mt-3 flex gap-2 rounded-md border border-brand/30 bg-brand/10 p-3 text-xs leading-5 text-primary">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <span>
            {noun.singular === "escritura" ? "Generada con tu plantilla fija: solo cambian los datos que aprobaste." : "Generado con la plantilla fija del informe: solo cambian los datos que aprobaste."} Es un borrador que requiere tu revisión antes de usarlo o enviarlo.
          </span>
        </div>
      </section>

      <aside className="flex flex-col gap-4">
        {/* #67 RF-76: lo que no llegó a la carpeta, con su motivo y «Volver a guardar» para un editor o admin */}
        <CarpetaPendiente job={job} puedeEditar={canEdit} onJob={onJob} />
        <Card className="py-0">
          <CardHeader className="p-5 pb-2">
            <CardTitle className="text-xl font-bold text-primary">{Title}</CardTitle>
            <p className="text-sm text-muted-foreground">Elige cómo quieres continuar.</p>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 p-5 pt-2">
            <DownloadMenu job={job} out={selected} label={selected.id === latest.id ? "Descargar" : `Descargar versión ${selected.version}`} />
            {/* #67 RF-81: enviar la escritura aprobada y generada a una notaría del mantenedor, y el último envío */}
            <EnviarDocumento job={job} onJob={onJob} />
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="outline">
                <Link href={`/operaciones/${job.id}/revision`}>
                  <PenLine data-icon="inline-start" aria-hidden /> Corregir
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/operaciones/${job.id}/visto-bueno`}>
                  <ClipboardCheck data-icon="inline-start" aria-hidden /> Cotejar
                </Link>
              </Button>
            </div>
            {folder ? (
              <div className="flex items-start gap-2 rounded-md bg-muted p-3 text-xs">
                <FolderOpen className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold text-primary">Quedó en la carpeta del comprador</p>
                  <p className="font-mono break-all text-muted-foreground">
                    {folder.dir} / <span className="text-foreground">{folder.file}</span>
                  </p>
                  {/* #67 RF-77: con un conector externo la salida no está en la carpeta interna que abre /carpeta */}
                  {!latest.deliveredIn ? (
                    <Link href={`/carpeta?ruta=${encodeURIComponent(folder.dir)}`} className="mt-1 inline-block font-medium text-link hover:underline">
                      Ver en Mi carpeta
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardHeader className="p-5 pb-2">
            <CardTitle className="text-base font-bold text-primary">Datos de generación</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 p-5 pt-2 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Insumos</p>
              <p className="mt-1 font-semibold text-primary">
                {job.files.length} {job.files.length === 1 ? "archivo" : "archivos"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Versiones</p>
              <p className="mt-1 font-semibold text-primary">{outputs.length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Generada</p>
              <p className="mt-1 flex items-center gap-1.5 font-semibold text-primary">
                <Clock3 className="size-4 text-link" aria-hidden />
                {formatDateTime(latest.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Nivel de lectura</p>
              <p className="mt-1 font-semibold text-primary">{level}</p>
            </div>
          </CardContent>
        </Card>

        {informe.definitivo ? (
          <Card className="py-0">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
                <FileCheck2 className="size-4 text-link" aria-hidden /> Informe final
              </CardTitle>
              {/* #67 RF-76: si el definitivo no llegó a la carpeta, no se afirma que reemplazó al borrador */}
              {!informe.definitivo.folderError ? (
                <p className="text-sm text-muted-foreground">Reemplazó al borrador en la carpeta. El borrador sigue en el historial.</p>
              ) : null}
            </CardHeader>
            <CardContent className="flex flex-col gap-3 p-5 pt-2">
              <span className="inline-flex w-fit items-center rounded-md bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">Definitivo</span>
              <InformeDownloads job={job} out={informe.definitivo} />
              <Button asChild size="sm" variant="ghost" className="h-11 w-fit text-link hover:text-link sm:h-8">
                <Link href={`/operaciones/${job.id}/informe-final`}>Ir al informe final</Link>
              </Button>
            </CardContent>
          </Card>
        ) : informe.borrador ? (
          <Card className="py-0">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
                <FileCheck2 className="size-4 text-link" aria-hidden /> Borrador del informe final
              </CardTitle>
              <p className="text-sm text-muted-foreground">Con el deudor, el título de la operación y el inmueble. Faltan las inscripciones del Conservador de Bienes Raíces.</p>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 p-5 pt-2">
              <span className="inline-flex w-fit items-center rounded-md bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">Borrador · pendiente del Conservador</span>
              <InformeDownloads job={job} out={informe.borrador} />
              <p className="text-xs leading-5 text-muted-foreground">Cuando vuelvan los papeles del Conservador, súbelos en Informe final: los datos de la escritura ya están aprobados.</p>
              <Button asChild size="sm" variant="ghost" className="h-11 w-fit text-link hover:text-link sm:h-8">
                <Link href={`/operaciones/${job.id}/informe-final`}>Ir al informe final</Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {outputs.length > 1 ? (
          <Card className="py-0">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
                <History className="size-4 text-link" aria-hidden /> Versiones
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2">
              <ul className="space-y-1">
                {[...outputs].reverse().map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(o.id)}
                      aria-pressed={o.id === selected.id}
                      className={cn("flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", o.id === selected.id && "bg-muted font-semibold text-primary")}
                    >
                      <span>
                        Versión {o.version}
                        {o.id === latest.id ? " (vigente)" : ""}
                      </span>
                      <span className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">Cada vez que corriges y apruebas se agrega una versión; las anteriores se conservan.</p>
            </CardContent>
          </Card>
        ) : null}

        <Card className="py-0">
          <CardHeader className="p-5 pb-2">
            <CardTitle className="text-base font-bold text-primary">Datos de la operación</CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-2">
            <dl className="space-y-2 text-sm">
              {SUMMARY_KEYS.map((k) => {
                const def = defs.get(k);
                const v = job.fields[k]?.value;
                if (!def) return null;
                const shown = v ? displayValue(def as FieldDef, v) : "";
                return (
                  <div key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-2">
                    <dt className="text-muted-foreground">{def.label}</dt>
                    <dd className={cn("font-medium break-words text-primary", !shown && "font-normal text-muted-foreground")}>{shown ? `${shown}${def.unit && def.type !== "percent" ? ` ${def.unit}` : ""}` : "______"}</dd>
                  </div>
                );
              })}
            </dl>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-primary">¿Te resultó útil?</p>
                <p className="mt-1 text-xs text-muted-foreground">{job.feedback ? "Gracias, tu opinión quedó registrada." : "Tu opinión ayuda a mejorar la lectura de los insumos."}</p>
              </div>
              <div className="flex gap-1">
                <Button variant={job.feedback?.rating === "up" ? "secondary" : "ghost"} size="icon" aria-label="Sí, es útil" disabled={sendingFeedback || !canEdit} onClick={() => void sendFeedback("up")}>
                  <ThumbsUp aria-hidden />
                </Button>
                <Button variant={job.feedback?.rating === "down" ? "secondary" : "ghost"} size="icon" aria-label="No es útil" disabled={sendingFeedback || !canEdit} onClick={() => void sendFeedback("down")}>
                  <ThumbsDown aria-hidden />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Collapsible open={sourcesOpen} onOpenChange={setSourcesOpen} className="rounded-xl border border-border bg-card">
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span>
              <span className="block text-sm font-semibold text-primary">Ver insumos</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {job.files.length} {job.files.length === 1 ? "documento incluido" : "documentos incluidos"}
              </span>
            </span>
            {sourcesOpen ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
          </CollapsibleTrigger>
          <CollapsibleContent className="border-t border-border px-4 py-3">
            {job.files.map((f) => (
              <a key={f.id} href={api.fileUrl(job.id, f.id)} target="_blank" rel="noreferrer" className="flex items-center gap-2 py-1.5 text-sm text-muted-foreground hover:text-link">
                <FileText className="size-4 shrink-0 text-link" aria-hidden />
                <span className="truncate">{f.name}</span>
              </a>
            ))}
          </CollapsibleContent>
        </Collapsible>

        <Collapsible open={logOpen} onOpenChange={setLogOpen} className="rounded-xl border border-border bg-card">
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span>
              <span className="block text-sm font-semibold text-primary">Bitácora</span>
              <span className="mt-1 block text-xs text-muted-foreground">Todo lo que pasó con esta operación, con quién y cuándo.</span>
            </span>
            {logOpen ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
          </CollapsibleTrigger>
          <CollapsibleContent className="border-t border-border px-4 py-3">
            <ol className="max-h-80 space-y-2 overflow-y-auto text-xs">
              {[...job.audit].reverse().map((a, i) => (
                <li key={i} className="border-l-2 border-border pl-2">
                  <p className="font-semibold text-primary first-letter:uppercase">{a.action}</p>
                  {a.detail ? <p className="break-words text-muted-foreground">{a.detail}</p> : null}
                  <p className="text-muted-foreground">
                    {a.by} · {formatDateTime(a.at)}
                  </p>
                </li>
              ))}
            </ol>
          </CollapsibleContent>
        </Collapsible>
      </aside>
    </div>
  );
}
