"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon, FilePlus2Icon, FilterXIcon, HistoryIcon, SearchIcon } from "lucide-react";
import { api, type JobSummary } from "@capabase/core/client";
import { ErrorState } from "@/components/app/error-state";
import { JobRow } from "@/components/app/job-row";
import { LoadingNote, PageHeader } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_GROUPS, type StatusGroup } from "@/lib/jobs";
import { usePack } from "@/lib/use-pack";

const PAGE_SIZE = 10;
const ALL = "todos";

interface Filters {
  q: string;
  status: StatusGroup | typeof ALL;
  template: string;
  from: string;
  to: string;
}

const EMPTY_FILTERS: Filters = { q: "", status: ALL, template: ALL, from: "", to: "" };

export default function HistoryPage() {
  return (
    <Suspense fallback={null}>
      <History />
    </Suspense>
  );
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function History() {
  const router = useRouter();
  const pathname = usePathname();
  const demo = useSearchParams().get("estado");
  const { canEdit } = useSession();
  const { pack } = usePack();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: JobSummary[]; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = useDebounced(filters.q.trim(), 300);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listJobs({
        q: q || undefined,
        status: filters.status === ALL ? undefined : STATUS_GROUPS[filters.status].statuses.join(","),
        template: filters.template === ALL ? undefined : filters.template,
        from: filters.from || undefined,
        to: filters.to || undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setData({ items: res.items, total: res.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [q, filters.status, filters.template, filters.from, filters.to, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const clear = () => {
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };
  const filtered = filters.q.trim() !== "" || filters.status !== ALL || filters.template !== ALL || !!filters.from || !!filters.to;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const onDeleted = () => {
    if (data && data.items.length === 1 && page > 1) setPage(page - 1);
    else void load();
  };

  const forcedError = demo === "error";
  const forcedEmpty = demo === "vacio";
  const templates = (pack?.templates ?? []).filter((t) => !t.hidden);
  const templateIcon = (id: string) => pack?.templates.find((t) => t.id === id)?.icon;
  const jobNoun = pack?.branding.jobNoun ?? { singular: "documento", plural: "documentos" };

  let content: React.ReactNode;
  if (forcedError || (error && !loading)) {
    content = (
      <ErrorState
        title="No pudimos cargar tu historial"
        description={forcedError ? "Revisa tu conexión e inténtalo de nuevo." : (error ?? undefined)}
        onRetry={() => {
          if (demo) router.replace(pathname);
          void load();
        }}
        preserved
      />
    );
  } else if (loading && !data) {
    content = <ListSkeleton />;
  } else if (forcedEmpty || (data && data.total === 0 && !filtered)) {
    content = (
      <Empty className="rounded-xl border border-dashed border-border bg-card/60 py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HistoryIcon />
          </EmptyMedia>
          <EmptyTitle>Tu historial está vacío</EmptyTitle>
          <EmptyDescription>Aquí aparecerán todos los {jobNoun.plural} de tu organización.</EmptyDescription>
        </EmptyHeader>
        {canEdit && (
          <EmptyContent>
            <Button asChild>
              <Link href="/plantillas">
                <FilePlus2Icon data-icon="inline-start" aria-hidden />
                Nuevo {jobNoun.singular}
              </Link>
            </Button>
          </EmptyContent>
        )}
      </Empty>
    );
  } else if (data && data.total === 0) {
    content = (
      <Empty className="rounded-xl border border-dashed border-border bg-card/60 py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FilterXIcon />
          </EmptyMedia>
          <EmptyTitle>Sin resultados</EmptyTitle>
          <EmptyDescription>No encontramos {jobNoun.plural} que coincidan con tu búsqueda. Ajusta los filtros o límpialos para ver todo.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={clear}>
            Limpiar filtros
          </Button>
        </EmptyContent>
      </Empty>
    );
  } else if (data) {
    content = (
      <div className="flex flex-col gap-4" aria-busy={loading}>
        <ul className="flex flex-col gap-3">
          {data.items.map((job) => (
            <li key={job.id}>
              <JobRow job={job} icon={templateIcon(job.templateId)} onDeleted={onDeleted} showRegenerate />
            </li>
          ))}
        </ul>

        <nav className="flex items-center justify-between gap-2" aria-label="Paginación">
          <p className="text-sm text-muted-foreground">
            {data.total === 1 ? `1 ${jobNoun.singular}` : `${data.total} ${jobNoun.plural}`} · Página {page} de {totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setPage(page - 1)} disabled={page <= 1 || loading} aria-label="Página anterior">
              <ChevronLeftIcon aria-hidden />
              <span className="hidden sm:inline">Anterior</span>
            </Button>
            <Button variant="outline" onClick={() => setPage(page + 1)} disabled={page >= totalPages || loading} aria-label="Página siguiente">
              <span className="hidden sm:inline">Siguiente</span>
              <ChevronRightIcon aria-hidden />
            </Button>
          </div>
        </nav>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <PageHeader
        title="Historial"
        description={`Todos los ${jobNoun.plural} de tu organización.`}
        actions={
          canEdit && (
            <Button asChild size="lg">
              <Link href="/plantillas">
                <FilePlus2Icon data-icon="inline-start" aria-hidden />
                Nuevo {jobNoun.singular}
              </Link>
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" value={filters.q} onChange={(e) => update({ q: e.target.value })} placeholder="Buscar por nombre" aria-label="Buscar por nombre" className="h-9 bg-card pl-9" />
          </div>
          <Select value={filters.template} onValueChange={(v) => update({ template: v })}>
            <SelectTrigger className="h-9 bg-card sm:w-56" aria-label="Filtrar por plantilla">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas las plantillas</SelectItem>
              {templates.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.status} onValueChange={(v) => update({ status: v as Filters["status"] })}>
            <SelectTrigger className="h-9 bg-card sm:w-48" aria-label="Filtrar por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos los estados</SelectItem>
              {(Object.keys(STATUS_GROUPS) as StatusGroup[]).map((g) => (
                <SelectItem key={g} value={g}>
                  {STATUS_GROUPS[g].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="h-from" className="text-xs text-muted-foreground">
              Desde
            </Label>
            <Input id="h-from" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => update({ from: e.target.value })} className="h-9 w-40 bg-card" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="h-to" className="text-xs text-muted-foreground">
              Hasta
            </Label>
            <Input id="h-to" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => update({ to: e.target.value })} className="h-9 w-40 bg-card" />
          </div>
          {filtered && (
            <Button variant="ghost" onClick={clear} className="ml-auto">
              <FilterXIcon data-icon="inline-start" aria-hidden />
              Limpiar filtros
            </Button>
          )}
        </div>
      </div>

      {content}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <LoadingNote>Cargando tu historial…</LoadingNote>
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-24 rounded-xl" />
      ))}
    </div>
  );
}
