"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { CheckIcon, CircleIcon, HouseIcon, LoaderIcon, PencilIcon, RefreshCwIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { api, type Job, type JobStep } from "@capabase/core/client";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { ErrorState } from "@/components/app/error-state";
import { LoadingNote, PageHeader } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { isDownloadFormat, statusGroup } from "@/lib/jobs";
import { cn } from "@/lib/utils";

const POLL_MS = 1500;

export default function ProcessPage() {
  return (
    <Suspense fallback={null}>
      <Process />
    </Suspense>
  );
}

/** Estimación simple a partir del avance observado desde que se abrió la pantalla */
function useRemaining(progress: number | undefined, running: boolean) {
  const samples = useRef<{ t: number; p: number } | null>(null);
  const [text, setText] = useState("Calculando el tiempo restante…");
  useEffect(() => {
    if (progress === undefined || !running) return;
    const now = Date.now();
    if (!samples.current) {
      samples.current = { t: now, p: progress };
      return;
    }
    const { t, p } = samples.current;
    const dp = progress - p;
    if (dp <= 0) return;
    const msLeft = ((now - t) / dp) * (100 - progress);
    const min = Math.round(msLeft / 60000);
    setText(msLeft < 45000 ? "Queda menos de un minuto" : min <= 1 ? "Queda aproximadamente 1 minuto" : `Quedan aproximadamente ${min} minutos`);
  }, [progress, running]);
  return text;
}

function Process() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const formato = useSearchParams().get("formato");
  const { org, canEdit } = useSession();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const leaving = useRef(false);

  const resultHref = `/trabajos/${id}${isDownloadFormat(formato) ? `?formato=${formato}` : ""}`;

  const poll = useCallback(async () => {
    try {
      const j = await api.getJob(id);
      setJob(j);
      setError(null);
      if (leaving.current) return;
      if (j.status === "generada") {
        leaving.current = true;
        router.replace(resultHref);
      } else if (statusGroup(j.status) === "borrador") {
        leaving.current = true;
        router.replace(`/nuevo?paso=4&id=${j.id}`);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, router, resultHref]);

  const group = job ? statusGroup(job.status) : null;
  const running = group === "procesando" || !job;

  useEffect(() => {
    void poll();
  }, [poll]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => void poll(), POLL_MS);
    return () => clearInterval(t);
  }, [running, poll]);

  const remaining = useRemaining(job?.progress, group === "procesando");

  const retry = async () => {
    if (!job) return;
    setRetrying(true);
    try {
      const j = job.status === "error_extraccion" ? await api.process(job.id) : await api.regenerate(job.id);
      setJob(j);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRetrying(false);
    }
  };

  const cancel = async () => {
    try {
      leaving.current = true;
      await api.cancel(id);
      toast.success("Cancelamos la generación. Tus archivos quedaron guardados.");
      router.push("/dashboard");
    } catch (e) {
      leaving.current = false;
      toast.error((e as Error).message);
      throw e;
    }
  };

  if (error && !job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
        <ErrorState title="No pudimos consultar el avance" description={error} onRetry={() => void poll()} preserved />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8 md:px-6">
        <LoadingNote>Consultando el avance de tu documento…</LoadingNote>
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const failed = group === "error";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 md:px-6">
      <PageHeader eyebrow={failed ? "No se completó" : "Preparando tu documento"} title={job.name} />

      <Card>
        <CardContent className="flex flex-col gap-6 py-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">{failed ? "Proceso detenido" : "Procesando…"}</span>
              <span className="text-muted-foreground tabular-nums" aria-hidden>
                {job.progress}%
              </span>
            </div>
            <Progress value={job.progress} aria-label={`Avance: ${job.progress}%`} className={cn("h-1.5", failed && "[&>*]:bg-destructive")} />
          </div>

          <ol className="flex flex-col gap-3" aria-label="Pasos del proceso">
            {job.steps.map((s) => (
              <StepRow key={s.id} step={s} />
            ))}
          </ol>

          {!failed && (
            <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
              <p className="font-medium text-foreground" aria-live="polite">
                {remaining}
              </p>
              <p className="mt-0.5">
                Puedes volver al inicio mientras trabajamos.
                {org.settings.notifyByEmail ? " Te avisaremos por correo cuando el borrador esté listo." : " El documento aparecerá en el inicio cuando el borrador esté listo."}
              </p>
            </div>
          )}

          {!failed && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href="/dashboard">
                    <HouseIcon data-icon="inline-start" aria-hidden />
                    Volver al inicio
                  </Link>
                </Button>
                {canEdit && (
                  <Button variant="ghost" onClick={() => setCancelOpen(true)}>
                    <XIcon data-icon="inline-start" aria-hidden />
                    Cancelar
                  </Button>
                )}
              </div>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="size-2 animate-pulse rounded-full bg-success" aria-hidden />
                Procesando en el espacio privado de {org.name}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {failed && (
        <div role="alert" className="flex flex-col gap-4 rounded-xl border border-destructive/30 bg-card p-5">
          <div className="flex items-start gap-3">
            <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
            <div>
              <p className="font-semibold text-foreground">Algo no salió bien. Tus archivos están a salvo</p>
              {job.error && <p className="mt-1 text-sm text-muted-foreground">{job.error}</p>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canEdit && (
              <Button onClick={() => void retry()} disabled={retrying} size="lg">
                {retrying ? <LoaderIcon className="animate-spin" aria-hidden /> : <RefreshCwIcon aria-hidden />}
                {retrying ? "Reintentando…" : "Reintentar"}
              </Button>
            )}
            {canEdit && (
              <Button asChild variant="outline" size="lg">
                <Link href={`/nuevo?paso=3&id=${job.id}`}>
                  <PencilIcon aria-hidden />
                  Editar y volver a intentar
                </Link>
              </Button>
            )}
            <Button asChild variant="ghost" size="lg">
              <Link href="/dashboard">Volver al inicio</Link>
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="¿Cancelar la generación?"
        description="Detendremos el proceso. Tus archivos quedan guardados y podrás volver a generar el documento cuando quieras."
        confirmLabel="Sí, cancelar"
        busyLabel="Cancelando…"
        cancelLabel="Seguir esperando"
        destructive
        onConfirm={cancel}
      />
    </div>
  );
}

function StepRow({ step }: { step: JobStep }) {
  const STATUS_TEXT: Record<JobStep["status"], string> = { hecho: "hecho", en_curso: "en curso", pendiente: "pendiente", error: "con error" };
  const done = step.status === "hecho";
  const inProgress = step.status === "en_curso";
  const failed = step.status === "error";
  return (
    <li className="flex items-start gap-3" aria-current={inProgress ? "step" : undefined}>
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center" aria-hidden>
        {done ? (
          <CheckIcon className="size-4 text-success" />
        ) : inProgress ? (
          <LoaderIcon className="size-4 animate-spin text-primary" />
        ) : failed ? (
          <XIcon className="size-4 text-destructive" />
        ) : (
          <CircleIcon className="size-3.5 text-muted-foreground/40" />
        )}
      </span>
      <span className={cn("text-sm", done && "text-muted-foreground", inProgress && "font-medium text-foreground", failed && "font-medium text-destructive", step.status === "pendiente" && "text-muted-foreground/60")}>
        {step.label}
        {inProgress && <span className="animate-pulse">…</span>}
      </span>
      <span className="sr-only">Estado: {STATUS_TEXT[step.status]}</span>
    </li>
  );
}
