"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarCheckIcon, FileCheck2Icon, FilePlus2Icon, LoaderIcon, type LucideIcon } from "lucide-react";
import { api, type JobSummary, type PackInfo, type Stats } from "@capabase/core/client";
import { EmptyState } from "@/components/app/empty-state";
import { ErrorState } from "@/components/app/error-state";
import { JobActions } from "@/components/app/job-actions";
import { LoadingNote, PageHeader } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { StatusBadge } from "@/components/app/status-badge";
import { TemplateIcon } from "@/components/app/template-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { relativeTime } from "@/lib/format";
import { jobHref, statusGroup } from "@/lib/jobs";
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
  const { user, canEdit } = useSession();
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

  const newButton = canEdit && (
    <Button asChild variant="accent" className="h-10 px-4 text-base">
      <Link href="/nuevo">
        <FilePlus2Icon aria-hidden />
        Nuevo documento
      </Link>
    </Button>
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 p-4 md:p-8">
      <PageHeader title={`Hola, ${firstName}`} description="Aquí tienes un resumen de tus documentos." actions={newButton} />

      {forcedError || (error && !loading) ? (
        <ErrorState
          title="No pudimos cargar tus documentos"
          description={forcedError ? "Revisa tu conexión e inténtalo de nuevo." : (error ?? undefined)}
          onRetry={retry}
          preserved
        />
      ) : loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={FileCheck2Icon} label="Generados" value={forcedEmpty ? 0 : data.stats.generated} />
            <StatCard icon={LoaderIcon} label="En proceso" value={forcedEmpty ? 0 : data.stats.inProgress} />
            <StatCard icon={CalendarCheckIcon} label="Este mes" value={forcedEmpty ? 0 : data.stats.thisMonth} />
          </section>

          <section aria-labelledby="recientes" className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="recientes" className="text-lg text-foreground">
                Documentos recientes
              </h2>
              {!forcedEmpty && data.jobs.length > 0 && (
                <Link href="/historial" className="text-sm font-medium text-link underline-offset-4 hover:underline">
                  Ver historial
                </Link>
              )}
            </div>
            {forcedEmpty || data.jobs.length === 0 ? (
              <EmptyState
                icon={FilePlus2Icon}
                title="Aún no has generado documentos"
                description="Sube uno o varios archivos, elige qué documento quieres obtener y lo preparamos por ti."
                action={
                  canEdit && (
                    <Button asChild variant="accent" className="h-10 px-4">
                      <Link href="/nuevo">Crear mi primer documento</Link>
                    </Button>
                  )
                }
              />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.jobs.map((job) => (
                  <li key={job.id}>
                    <JobCard job={job} pack={pack} onDeleted={() => void load()} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return (
    <Card className="flex-row items-center gap-4 px-5 py-5">
      <span className="flex size-11 items-center justify-center rounded-lg bg-muted text-primary dark:text-foreground" aria-hidden>
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-extrabold text-foreground">{value}</p>
      </div>
    </Card>
  );
}

function JobCard({ job, pack, onDeleted }: { job: JobSummary; pack: PackInfo | null; onDeleted: () => void }) {
  const icon = pack?.templates.find((t) => t.id === job.templateId)?.icon;
  return (
    <Card className="relative h-full gap-3 p-4 transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary dark:text-foreground">
          <TemplateIcon name={icon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <Link href={jobHref(job)} className="line-clamp-2 font-semibold text-foreground outline-none after:absolute after:inset-0 after:content-[''] hover:text-link">
            {job.name}
          </Link>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{job.templateName}</p>
        </div>
        <div className="relative z-10 -mt-1 -mr-1">
          <JobActions job={job} onDeleted={onDeleted} />
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2">
        <StatusBadge status={job.status} />
        <span className="text-xs text-muted-foreground">{relativeTime(job.updatedAt)}</span>
      </div>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingNote>Cargando tus documentos…</LoadingNote>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[86px] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-[120px] rounded-xl" />
        ))}
      </div>
    </div>
  );
}
