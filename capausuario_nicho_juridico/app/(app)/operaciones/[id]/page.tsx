"use client";

import { useState } from "react";
import Link from "next/link";
import { displayValue } from "@capabase/core";
import { api, type FieldDef, type GeneratedOutput, type Job } from "@capabase/core/client";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Download,
  FileCheck2,
  FileText,
  FolderOpen,
  History,
  Loader2,
  PenLine,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { DocumentPreview } from "@/components/app/document-preview";
import { OperationHeader } from "@/components/app/operation-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { formatDateTime, splitPath } from "@/lib/format";
import { primaryAction } from "@/lib/status";
import { useJob } from "@/lib/use-job";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

const SUMMARY_KEYS = ["comprador.nombre", "comprador.rut", "comprador.estadoCivil", "inmueble.direccion", "inmueble.rol", "precio", "credito.monto", "subsidio.total", "credito.plazo", "credito.tasa", "resolucion.numero"];

export default function OperacionPage() {
  const { id, job, error, loading, reload } = useJob();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación" }]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Abriendo la operación…" />;
  if (!job) return null;

  const escrituras = job.outputs.filter((o) => o.templateId === job.templateId);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <OperationHeader
        job={job}
        current="escritura"
        actions={
          escrituras.length && job.status !== "generando" ? (
            <>
              <Button asChild variant="outline">
                <Link href={`/operaciones/${id}/revision`}>
                  <PenLine aria-hidden /> Corregir datos y volver a generar
                </Link>
              </Button>
              <Button asChild variant="brand">
                <Link href={`/operaciones/${id}/visto-bueno`}>
                  <ClipboardCheck aria-hidden /> Visto bueno
                </Link>
              </Button>
            </>
          ) : null
        }
      />
      {job.status === "generando" ? (
        <GeneratingProgress job={job} />
      ) : escrituras.length ? (
        <Result job={job} />
      ) : (
        <NotGenerated job={job} />
      )}
    </div>
  );
}

function NotGenerated({ job }: { job: Job }) {
  const action = primaryAction(job.id, job.status);
  const description: Partial<Record<Job["status"], string>> = {
    borrador: "Esta operación todavía no tiene insumos. Entrega la ODE y los demás documentos para leer los datos.",
    documentos_cargados: "Los insumos están cargados. Lee los datos para revisarlos.",
    extrayendo: "Estamos leyendo los datos de los insumos.",
    pendiente_revision: "Los datos están listos para tu revisión. La escritura se genera solo cuando apruebes.",
    aprobada: "Los datos están aprobados.",
    error_extraccion: "No pudimos leer los datos de los insumos. Tus archivos están a salvo.",
    error_generacion: job.error ?? "No pudimos generar la escritura. Tus datos están a salvo.",
    cancelada: "El proceso se detuvo. Puedes retomarlo desde los insumos.",
  };
  return (
    <EmptyState
      icon={job.status.startsWith("error") ? AlertCircle : FileText}
      title="Aún no hay escritura"
      description={description[job.status]}
      action={
        <Button asChild variant="brand">
          <Link href={action.href}>{action.label}</Link>
        </Button>
      }
    />
  );
}

function GeneratingProgress({ job }: { job: Job }) {
  const steps = job.steps.filter((s) => s.id === "redactar" || s.id === "formato");
  const labels: Record<string, string> = { redactar: "Rellenando tu plantilla fija con los datos aprobados", formato: "Armando el borrador del informe final y dejando todo en la carpeta" };
  const pct = Math.max(0, Math.min(100, Math.round(((job.progress - 50) / 50) * 100)));
  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Loader2 className="size-5 animate-spin text-brand" aria-hidden /> Generando la escritura
        </CardTitle>
        <CardDescription>Con la plantilla fija y los datos que aprobaste. No se redacta nada con IA.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={pct} aria-label="Avance de la generación" />
        <ol className="space-y-2" aria-live="polite">
          {steps.map((s) => (
            <li key={s.id} className="flex items-center gap-2 text-sm">
              {s.status === "hecho" ? (
                <CheckCircle2 className="size-4 text-success" aria-hidden />
              ) : s.status === "en_curso" ? (
                <Loader2 className="size-4 animate-spin text-brand" aria-hidden />
              ) : s.status === "error" ? (
                <XCircle className="size-4 text-danger" aria-hidden />
              ) : (
                <Circle className="size-4 text-muted-foreground" aria-hidden />
              )}
              <span className={cn(s.status === "pendiente" && "text-muted-foreground")}>{labels[s.id] ?? s.label}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function DownloadButtons({ job, out, size = "default" }: { job: Job; out: GeneratedOutput; size?: "default" | "sm" }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size={size} variant="default">
        <a href={api.outputUrl(job.id, out.id, "docx")} download>
          <Download aria-hidden /> Word
        </a>
      </Button>
      <Button asChild size={size} variant="outline">
        <a href={api.outputUrl(job.id, out.id, "pdf")} download>
          <Download aria-hidden /> PDF
        </a>
      </Button>
    </div>
  );
}

function FolderLink({ path }: { path: string }) {
  const { dir, file } = splitPath(path);
  return (
    <div className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
      <FolderOpen className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <p className="font-medium">Quedó en la carpeta del comprador</p>
        <p className="font-mono text-xs break-all text-muted-foreground">
          {dir} / <span className="text-foreground">{file}</span>
        </p>
        <Link href={`/carpeta?ruta=${encodeURIComponent(dir)}`} className="mt-1 inline-block text-xs font-medium underline underline-offset-4 hover:text-brand">
          Ver en Mi carpeta
        </Link>
      </div>
    </div>
  );
}

function Result({ job }: { job: Job }) {
  const { pack } = useSession();
  const escrituras = job.outputs.filter((o) => o.templateId === job.templateId);
  const informes = job.outputs.filter((o) => o.templateId === "informe-final");
  const latest = escrituras[escrituras.length - 1];
  const informe = informes[informes.length - 1];
  const [selectedId, setSelectedId] = useState(latest.id);
  const selected = escrituras.find((o) => o.id === selectedId) ?? latest;
  const blocks = useResource(() => api.outputBlocks(job.id, selected.id), [job.id, selected.id]);
  const defs = new Map(pack.fields.map((f) => [f.key, f]));
  const outdated = job.status === "pendiente_revision" || job.status === "error_generacion";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
        {outdated ? (
          <Alert className="border-warning/40 bg-warning-soft">
            <AlertCircle className="text-warning" aria-hidden />
            <AlertTitle>Hay correcciones sin aprobar</AlertTitle>
            <AlertDescription>
              Esta es la última versión generada. Corregiste datos después; apruébalos para generar una nueva versión.
              <Button asChild size="sm" variant="outline" className="mt-2">
                <Link href={`/operaciones/${job.id}/revision`}>Ir a la revisión</Link>
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-success/30 bg-success-soft">
            <ShieldCheck className="text-success" aria-hidden />
            <AlertTitle className="text-success">Escritura generada con tu plantilla fija</AlertTitle>
            <AlertDescription>Solo cambian los datos que aprobaste. Revísala antes de enviarla a la notaría.</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">{selected.name}</h2>
            <p className="text-xs text-muted-foreground">
              Versión {selected.version} · generada {formatDateTime(selected.createdAt)}
              {selected.id !== latest.id ? " · versión anterior" : ""}
            </p>
          </div>
          <DownloadButtons job={job} out={selected} />
        </div>
        <div className="rounded-xl bg-muted/60 p-3 sm:p-6">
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
            <DocumentPreview blocks={blocks.data ?? []} label="Vista previa de la escritura" />
          )}
        </div>
      </div>

      <aside className="grid gap-4 self-start md:grid-cols-2 xl:grid-cols-1">
        {latest.deliveredTo ? <FolderLink path={latest.deliveredTo} /> : null}

        {informe ? (
          <Card size="sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
                <FileCheck2 className="size-4 text-muted-foreground" aria-hidden /> Borrador del informe final
              </CardTitle>
              <CardDescription>Con el deudor, el título de la operación y el inmueble. Faltan los datos de inscripción del Conservador de Bienes Raíces.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Badge variant="outline" className="border-warning/40 bg-warning-soft text-warning">
                Borrador · pendiente del Conservador
              </Badge>
              <DownloadButtons job={job} out={informe} size="sm" />
              {informe.deliveredTo ? <p className="font-mono text-[0.7rem] break-all text-muted-foreground">{informe.deliveredTo}</p> : null}
            </CardContent>
          </Card>
        ) : null}

        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
              <History className="size-4 text-muted-foreground" aria-hidden /> Versiones de la escritura
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {[...escrituras].reverse().map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(o.id)}
                    aria-pressed={o.id === selected.id}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                      o.id === selected.id && "bg-muted font-medium",
                    )}
                  >
                    <span>Versión {o.version}{o.id === latest.id ? " (vigente)" : ""}</span>
                    <span className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {escrituras.length === 1 ? <p className="mt-2 text-xs text-muted-foreground">Cada vez que corrijas y apruebes se agrega una versión; las anteriores se conservan.</p> : null}
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">Datos de la operación</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              {SUMMARY_KEYS.map((k) => {
                const def = defs.get(k);
                const v = job.fields[k]?.value;
                if (!def) return null;
                const shown = v ? displayValue(def as FieldDef, v) : "";
                return (
                  <div key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-2">
                    <dt className="text-muted-foreground">{def.label}</dt>
                    <dd className={cn("break-words", !shown && "text-muted-foreground")}>{shown ? `${shown}${def.unit && def.type !== "percent" ? ` ${def.unit}` : ""}` : "______"}</dd>
                  </div>
                );
              })}
            </dl>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">Bitácora</CardTitle>
            <CardDescription>Todo lo que pasó con esta operación.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="max-h-80 space-y-2 overflow-y-auto text-xs">
              {[...job.audit].reverse().map((a, i) => (
                <li key={i} className="border-l-2 pl-2">
                  <p className="font-medium text-foreground first-letter:uppercase">{a.action}</p>
                  {a.detail ? <p className="break-words text-muted-foreground">{a.detail}</p> : null}
                  <p className="text-muted-foreground">
                    {a.by} · {formatDateTime(a.at)}
                  </p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
