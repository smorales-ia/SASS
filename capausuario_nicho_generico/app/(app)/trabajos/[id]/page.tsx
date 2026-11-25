"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDownIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileWarningIcon,
  InfoIcon,
  LoaderIcon,
  MailIcon,
  PencilIcon,
  RefreshCwIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "lucide-react";
import { toast } from "sonner";
import { api, type DocBlock, type GeneratedOutput, type Job } from "@capabase/core/client";
import { DocPreview, DRAFT_NOTICE } from "@/components/app/doc-preview";
import { ErrorState } from "@/components/app/error-state";
import { FileKindIcon } from "@/components/app/file-kind-icon";
import { LoadingNote } from "@/components/app/page-header";
import { ParamsFields, type ParamsValue } from "@/components/app/params-fields";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { dateTime, duration, fileSize } from "@/lib/format";
import { DEFAULT_PARAMS, FORMAT_OPTIONS, isDownloadFormat, LEVEL_LABELS, statusGroup } from "@/lib/jobs";
import { cn } from "@/lib/utils";

export default function ResultPage() {
  return (
    <Suspense fallback={null}>
      <Result />
    </Suspense>
  );
}

function Result() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const formatParam = useSearchParams().get("formato");
  const { org, canEdit } = useSession();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputId, setOutputId] = useState<string | null>(null);
  const [showPrevious, setShowPrevious] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const j = await api.getJob(id);
      const group = statusGroup(j.status);
      if (group === "procesando") return router.replace(`/trabajos/${j.id}/proceso`);
      if (group === "borrador") return router.replace(`/nuevo?paso=3&id=${j.id}`);
      setJob(j);
      const outs = j.outputs.filter((o) => o.templateId === j.templateId);
      setOutputId((cur) => (cur && outs.some((o) => o.id === cur) ? cur : (outs.at(-1)?.id ?? null)));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, router]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl p-4 md:p-8">
        <ErrorState title="No pudimos abrir este documento" description={error} onRetry={() => void load()} preserved />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto grid max-w-7xl gap-6 p-4 md:p-8 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-3">
          <LoadingNote>Abriendo tu documento…</LoadingNote>
          <Skeleton className="h-[60vh] rounded-xl" />
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const outputs = job.outputs.filter((o) => o.templateId === job.templateId);
  const output = outputs.find((o) => o.id === outputId) ?? outputs.at(-1);
  const failed = statusGroup(job.status) === "error";

  if ((failed && !showPrevious) || !output) {
    return (
      <div className="mx-auto max-w-3xl p-4 md:p-8">
        <FailedVariant job={job} canEdit={canEdit} onShowPrevious={output ? () => setShowPrevious(true) : undefined} onRetried={() => router.push(`/trabajos/${job.id}/proceso`)} />
      </div>
    );
  }

  const defaultFormat = isDownloadFormat(formatParam) ? formatParam : isDownloadFormat(org.settings.defaultFormat) ? org.settings.defaultFormat : "docx";

  return (
    <div className="mx-auto grid max-w-7xl gap-6 p-4 md:p-8 lg:grid-cols-[3fr_2fr]">
      <PreviewColumn job={job} output={output} />
      <aside className="flex flex-col gap-4" aria-label="Acciones del documento">
        <div>
          <p className="text-sm text-muted-foreground">Documento generado</p>
          <h1 className="mt-1 text-2xl break-words text-foreground">{job.name}</h1>
          {failed && (
            <p className="mt-2 flex items-start gap-1.5 text-sm text-destructive">
              <FileWarningIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              La última generación no se completó. Estás viendo la versión anterior.
            </p>
          )}
        </div>

        {outputs.length > 1 && (
          <div className="grid gap-1.5">
            <Label htmlFor="version">Versión</Label>
            <Select value={output.id} onValueChange={setOutputId}>
              <SelectTrigger id="version" className="w-full bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[...outputs].reverse().map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    Versión {o.version} · {dateTime(o.createdAt)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <DownloadButton jobId={job.id} outputId={output.id} defaultFormat={defaultFormat} />
        <div className="grid grid-cols-2 gap-2">
          <EmailButton job={job} outputId={output.id} format={defaultFormat} />
          {canEdit && <RegenerateButton job={job} />}
        </div>

        <DataCard job={job} output={output} />
        <FeedbackCard job={job} onChange={setJob} />
        <SourcesCard job={job} />
      </aside>
    </div>
  );
}

function PreviewColumn({ job, output }: { job: Job; output: GeneratedOutput }) {
  const [blocks, setBlocks] = useState<DocBlock[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pages = Math.max(1, output.pages ?? 1);

  const load = useCallback(async () => {
    setBlocks(null);
    setError(null);
    try {
      setBlocks(await api.outputBlocks(job.id, output.id));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [job.id, output.id]);

  useEffect(() => {
    void load();
    setPage(1);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [load]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    const ratio = max > 0 ? el.scrollTop / max : 0;
    setPage(Math.min(pages, Math.max(1, Math.ceil(ratio * pages) || 1)));
  };

  return (
    <section className="flex min-w-0 flex-col gap-3" aria-label="Vista previa del documento">
      <div className="flex items-start gap-2 rounded-lg border border-accent/50 bg-card px-3 py-2 text-sm text-foreground" role="note">
        <InfoIcon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
        {DRAFT_NOTICE}
      </div>
      <div className="overflow-hidden rounded-xl bg-muted ring-1 ring-border dark:bg-card">
        <div className="flex items-center justify-between border-b bg-card px-4 py-2 text-xs text-muted-foreground">
          <span className="truncate">{output.name}</span>
          <span className="shrink-0 tabular-nums" aria-live="polite">
            Página {page} de {pages}
          </span>
        </div>
        <div ref={scrollRef} onScroll={onScroll} className="max-h-[70vh] overflow-y-auto p-3 md:p-6 lg:max-h-[calc(100svh-14rem)]" tabIndex={0} aria-label="Contenido del documento">
          <article className="mx-auto min-h-[60vh] max-w-[720px] rounded-sm bg-paper px-6 py-8 shadow-md md:px-12 md:py-12">
            {error ? (
              <ErrorState title="No pudimos mostrar la vista previa" description={error} onRetry={() => void load()} className="border-0 font-sans" />
            ) : blocks ? (
              <DocPreview blocks={blocks} hideNotice={DRAFT_NOTICE} />
            ) : (
              <div className="flex flex-col gap-3 font-sans">
                <LoadingNote>Preparando la vista previa…</LoadingNote>
                <Skeleton className="h-6 w-1/2 bg-[#E8F0FF]" />
                <Skeleton className="h-4 w-full bg-[#E8F0FF]" />
                <Skeleton className="h-4 w-5/6 bg-[#E8F0FF]" />
                <Skeleton className="h-4 w-4/6 bg-[#E8F0FF]" />
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

function DownloadButton({ jobId, outputId, defaultFormat }: { jobId: string; outputId: string; defaultFormat: "docx" | "pdf" | "md" }) {
  const def = FORMAT_OPTIONS.find((f) => f.value === defaultFormat)!;
  return (
    <div className="flex">
      <Button asChild variant="accent" className="h-11 flex-1 rounded-r-none text-base">
        <a href={api.outputUrl(jobId, outputId, defaultFormat)} download>
          <DownloadIcon aria-hidden />
          Descargar
          <span className="font-normal opacity-90">· {def.short}</span>
        </a>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="accent" className="h-11 rounded-l-none border-l border-white/30 px-3" aria-label="Elegir formato de descarga">
            <ChevronDownIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>Descargar como</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {FORMAT_OPTIONS.map((f) => (
            <DropdownMenuItem key={f.value} asChild>
              <a href={api.outputUrl(jobId, outputId, f.value)} download>
                <FileKindIcon name={`x.${f.value}`} />
                {f.label}
              </a>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function EmailButton({ job, outputId, format }: { job: Job; outputId: string; format: "docx" | "pdf" | "md" }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const ext = format === "md" ? "md" : format;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const subject = job.name;
    const body = `Hola:\n\nTe comparto el documento «${job.name}». Lo encontrarás adjunto en formato .${ext}.\n\nEs un borrador generado automáticamente; revísalo antes de usarlo.\n\nSaludos.`;
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpen(false);
    toast.success("Abrimos tu programa de correo. Recuerda adjuntar el archivo descargado.");
  };

  return (
    <>
      <Button variant="outline" size="lg" onClick={() => setOpen(true)}>
        <MailIcon aria-hidden />
        Enviar por correo
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={send} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Enviar por correo</DialogTitle>
              <DialogDescription>
                Abriremos tu programa de correo con el asunto y el mensaje listos. Descarga el archivo y adjúntalo antes de enviar.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-1.5">
              <Label htmlFor="mail-to">Correo de destino</Label>
              <Input id="mail-to" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@organizacion.com" required autoComplete="email" />
            </div>
            <Button asChild variant="outline" className="justify-start">
              <a href={api.outputUrl(job.id, outputId, format)} download>
                <DownloadIcon aria-hidden />
                Descargar el archivo para adjuntarlo (.{ext})
              </a>
            </Button>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={!valid}>
                <MailIcon aria-hidden />
                Abrir mi correo
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function RegenerateButton({ job }: { job: Job }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const initial = (): ParamsValue => ({
    language: job.params.language ?? DEFAULT_PARAMS.language,
    length: job.params.length ?? DEFAULT_PARAMS.length,
    level: job.params.level ?? DEFAULT_PARAMS.level,
    instructions: job.params.instructions ?? "",
  });
  const [params, setParams] = useState<ParamsValue>(initial);

  const submit = async () => {
    setBusy(true);
    try {
      await api.regenerate(job.id, { ...params });
      router.push(`/trabajos/${job.id}/proceso`);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        onClick={() => {
          setParams(initial());
          setOpen(true);
        }}
      >
        <RefreshCwIcon aria-hidden />
        Regenerar
      </Button>
      <Sheet open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Regenerar el documento</SheetTitle>
            <SheetDescription>Ajusta los parámetros y crearemos una nueva versión. La versión actual se conserva.</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <ParamsFields value={params} onChange={setParams} idPrefix="regen" compact />
          </div>
          <SheetFooter className="border-t">
            <Button variant="accent" size="lg" className="h-10" onClick={() => void submit()} disabled={busy}>
              {busy ? <LoaderIcon className="animate-spin" aria-hidden /> : <RefreshCwIcon aria-hidden />}
              Generar nueva versión
            </Button>
          </SheetFooter>
          {busy && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-navy/85 text-white" role="status" aria-live="assertive">
              <LoaderIcon className="size-8 animate-spin" aria-hidden />
              <p className="font-semibold">Generando una nueva versión</p>
              <p className="text-sm text-white/80">Te llevaremos al avance en un momento.</p>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function DataCard({ job, output }: { job: Job; output: GeneratedOutput }) {
  const ms = job.startedAt && job.finishedAt ? new Date(job.finishedAt).getTime() - new Date(job.startedAt).getTime() : NaN;
  const rows: Array<[string, string]> = [
    ["Archivos fuente", String(job.files.length)],
    ["Páginas", String(output.pages ?? 1)],
    ["Tiempo", duration(ms)],
    ["Nivel", job.params.level ? LEVEL_LABELS[job.params.level] : "Equilibrado"],
    ["Plantilla", output.templateName],
    ["Versión", `${output.version} · ${dateTime(output.createdAt)}`],
  ];
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="font-semibold">Datos del documento</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className={cn("min-w-0", k === "Versión" || k === "Plantilla" ? "col-span-2 sm:col-span-1" : undefined)}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="truncate font-medium text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function FeedbackCard({ job, onChange }: { job: Job; onChange: (j: Job) => void }) {
  const [busy, setBusy] = useState(false);
  const rating = job.feedback?.rating;
  const rate = async (r: "up" | "down") => {
    setBusy(true);
    try {
      onChange(await api.feedback(job.id, r));
      toast.success("Gracias por tu opinión");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card size="sm">
      <CardContent className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-foreground">¿Te sirvió este documento?</p>
        <div className="flex gap-1" role="group" aria-label="Valorar el documento">
          <Button variant={rating === "up" ? "default" : "outline"} size="icon" aria-label="Me sirvió" aria-pressed={rating === "up"} disabled={busy} onClick={() => void rate("up")}>
            <ThumbsUpIcon aria-hidden />
          </Button>
          <Button variant={rating === "down" ? "default" : "outline"} size="icon" aria-label="No me sirvió" aria-pressed={rating === "down"} disabled={busy} onClick={() => void rate("down")}>
            <ThumbsDownIcon aria-hidden />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SourcesCard({ job }: { job: Job }) {
  return (
    <Collapsible className="rounded-xl bg-card ring-1 ring-foreground/10">
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Ver archivos fuente ({job.files.length})
        <ChevronDownIcon className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="flex flex-col gap-1 px-3 pb-3">
          {job.files.map((f) => (
            <li key={f.id}>
              <a
                href={api.fileUrl(job.id, f.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <FileKindIcon name={f.name} className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-link">{f.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{fileSize(f.size)}</span>
                <ExternalLinkIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="sr-only">(se abre en una pestaña nueva)</span>
              </a>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

function FailedVariant({ job, canEdit, onShowPrevious, onRetried }: { job: Job; canEdit: boolean; onShowPrevious?: () => void; onRetried: () => void }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    try {
      if (job.status === "error_extraccion") await api.process(job.id);
      else await api.regenerate(job.id);
      onRetried();
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl break-words text-foreground">{job.name}</h1>
      <ErrorState
        title="No pudimos generar este documento"
        description={job.error ?? "El proceso se detuvo antes de terminar."}
        preserved
        action={
          <>
            {canEdit && (
              <Button size="lg" onClick={() => void retry()} disabled={busy}>
                {busy ? <LoaderIcon className="animate-spin" aria-hidden /> : <RefreshCwIcon aria-hidden />}
                Reintentar
              </Button>
            )}
            {canEdit && (
              <Button asChild size="lg" variant="outline">
                <Link href={`/nuevo?paso=3&id=${job.id}`}>
                  <PencilIcon aria-hidden />
                  Editar y volver a intentar
                </Link>
              </Button>
            )}
            {onShowPrevious && (
              <Button size="lg" variant="ghost" onClick={onShowPrevious}>
                Ver la versión anterior
              </Button>
            )}
          </>
        }
      />
    </div>
  );
}
