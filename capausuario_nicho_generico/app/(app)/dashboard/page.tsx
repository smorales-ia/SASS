"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarCheckIcon, FileCheck2Icon, FilePlus2Icon, LightbulbIcon, LoaderIcon, LockIcon, PencilLineIcon, type LucideIcon } from "lucide-react";
import { api, type JobSummary, type PackInfo, type Stats } from "@capabase/core/client";
import { ListaBienvenida } from "@capabase/estructura/marco";
import { ErrorState } from "@/components/app/error-state";
import { JobRow } from "@/components/app/job-row";
import { LoadingNote, PageHeader } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { statusGroup } from "@/lib/jobs";
import { usePack } from "@/lib/use-pack";

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <Dashboard />
    </Suspense>
  );
}

type Data = { stats: Stats; jobs: JobSummary[] };

function Dashboard() {
  const { user, org, canEdit } = useSession();
  const { pack } = usePack();
  const router = useRouter();
  const pathname = usePathname();
  const demo = useSearchParams().get("estado");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const [stats, list] = await Promise.all([api.stats(), api.listJobs({ pageSize: 6 })]);
      setData({ stats, jobs: list.items });
      setError(null);
    } catch (e) {
      if (!silent) setError((e as Error).message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Si hay documentos en proceso, se actualiza solo
  const hasProcessing = data?.jobs.some((j) => statusGroup(j.status) === "procesando");
  useEffect(() => {
    if (!hasProcessing) return;
    const t = setInterval(() => void load(true), 3000);
    return () => clearInterval(t);
  }, [hasProcessing, load]);

  const retry = () => {
    if (demo) router.replace(pathname);
    void load();
  };

  const forcedError = demo === "error";
  const forcedEmpty = demo === "vacio";
  const firstName = user.name.split(/\s+/)[0];
  const jobNoun = pack?.branding.jobNoun ?? { singular: "documento", plural: "documentos" };

  const newButton = canEdit && (
    <Button asChild size="lg">
      <Link href="/plantillas">
        <FilePlus2Icon data-icon="inline-start" aria-hidden />
        Nuevo {jobNoun.singular}
      </Link>
    </Button>
  );

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <PageHeader
        title={`Hola, ${firstName}`}
        description={
          <span className="flex items-center gap-1.5">
            <LockIcon className="size-3.5 text-success" aria-hidden />
            Espacio privado de {org.name}
          </span>
        }
        actions={newButton}
      />

      <ListaBienvenida hrefNuevoTrabajo="/nuevo" />

      {forcedError || (error && !loading) ? (
        <ErrorState title={`No pudimos cargar tus ${jobNoun.plural}`} description={forcedError ? "Revisa tu conexión e inténtalo de nuevo." : (error ?? undefined)} onRetry={retry} preserved />
      ) : loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <Card>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-3" aria-label="Resumen">
                <StatTile icon={FileCheck2Icon} label="Generados" value={forcedEmpty ? 0 : data.stats.generated} />
                <StatTile icon={LoaderIcon} label="En proceso" value={forcedEmpty ? 0 : data.stats.inProgress} />
                <StatTile icon={CalendarCheckIcon} label="Este mes" value={forcedEmpty ? 0 : data.stats.thisMonth} />
              </dl>
              {!forcedEmpty && data.stats.pendingReview > 0 && (
                <p className="mt-4 flex items-center gap-1.5 border-t border-border pt-3 text-sm text-warning-foreground">
                  <PencilLineIcon className="size-4 text-warning" aria-hidden />
                  {data.stats.pendingReview === 1 ? "Hay 1 documento esperando tu revisión." : `Hay ${data.stats.pendingReview} documentos esperando tu revisión.`}
                </p>
              )}
            </CardContent>
          </Card>

          <section aria-labelledby="recientes" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 id="recientes" className="font-heading text-lg font-semibold tracking-tight text-foreground">
                Recientes
              </h2>
              {!forcedEmpty && data.jobs.length > 0 && (
                <Link href="/historial" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Ver todo el historial
                </Link>
              )}
            </div>
            {forcedEmpty || data.jobs.length === 0 ? (
              <Empty className="rounded-xl border border-dashed border-border bg-card/60 py-12">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <FilePlus2Icon />
                  </EmptyMedia>
                  <EmptyTitle>Aún no has generado {jobNoun.plural}</EmptyTitle>
                  <EmptyDescription>Elige una plantilla, sube uno o varios archivos y prepararemos un borrador para que lo revises.</EmptyDescription>
                </EmptyHeader>
                {canEdit && (
                  <EmptyContent>
                    <Button asChild>
                      <Link href="/plantillas">Elegir una plantilla</Link>
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.jobs.map((job) => (
                  <li key={job.id}>
                    <JobRow job={job} icon={iconFor(pack, job.templateId)} onDeleted={() => void load()} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Card className="border-primary/20 bg-accent/40 shadow-none ring-0">
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10" aria-hidden>
                  <LightbulbIcon className="size-4 text-primary" />
                </span>
                <div>
                  <CardTitle className="text-sm font-semibold">Sugerencia</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground text-pretty">
                    Cuanto más completos sean los archivos que subes, mejor saldrá el borrador. Lo que no aparece en ellos queda en blanco para que lo completes tú.
                  </p>
                </div>
              </div>
            </CardHeader>
          </Card>
        </>
      )}
    </div>
  );
}

function iconFor(pack: PackInfo | null, templateId: string) {
  return pack?.templates.find((t) => t.id === templateId)?.icon;
}

function StatTile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground" aria-hidden>
        <Icon className="size-5" />
      </span>
      <div>
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">{value}</dd>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingNote>Cargando tus documentos…</LoadingNote>
      <Skeleton className="h-24 rounded-xl" />
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
