"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon, FilePlus2Icon, FilterXIcon, HistoryIcon, SearchIcon } from "lucide-react";
import { api, type JobSummary } from "@capabase/core/client";
import { EmptyState } from "@/components/app/empty-state";
import { ErrorState } from "@/components/app/error-state";
import { JobActions } from "@/components/app/job-actions";
import { LoadingNote, PageHeader } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { StatusBadge } from "@/components/app/status-badge";
import { TemplateIcon } from "@/components/app/template-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateTime, relativeTime } from "@/lib/format";
import { jobHref, STATUS_GROUPS, type StatusGroup } from "@/lib/jobs";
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
    content = <TableSkeleton />;
  } else if (forcedEmpty || (data && data.total === 0 && !filtered)) {
    content = (
      <EmptyState
        icon={HistoryIcon}
        title="Tu historial está vacío"
        description="Aquí aparecerán todos los documentos que generes."
        action={
          canEdit && (
            <Button asChild variant="accent" className="h-10 px-4">
              <Link href="/nuevo">
                <FilePlus2Icon aria-hidden />
                Nuevo documento
              </Link>
            </Button>
          )
        }
      />
    );
  } else if (data && data.total === 0) {
    content = (
      <EmptyState
        icon={FilterXIcon}
        title="No hay resultados con estos filtros"
        description="Prueba con otros filtros o límpialos para ver todo tu historial."
        action={
          <Button variant="outline" onClick={clear}>
            Limpiar
          </Button>
        }
      />
    );
  } else if (data) {
    content = (
      <div className="flex flex-col gap-4" aria-busy={loading}>
        {/* Escritorio: tabla */}
        <Card className="hidden py-0 md:flex">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Nombre</TableHead>
                <TableHead>Plantilla</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="w-12 pr-4 text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="max-w-72 pl-4">
                    <Link href={jobHref(job)} className="flex items-center gap-2 font-medium text-foreground hover:text-link focus-visible:underline focus-visible:outline-none">
                      <TemplateIcon name={templateIcon(job.templateId)} className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{job.name}</span>
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{job.templateName}</TableCell>
                  <TableCell>
                    <StatusBadge status={job.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground" title={dateTime(job.createdAt)}>
                    {relativeTime(job.createdAt)}
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <JobActions job={job} onDeleted={onDeleted} showRegenerate />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        {/* Móvil: tarjetas apiladas */}
        <ul className="flex flex-col gap-3 md:hidden">
          {data.items.map((job) => (
            <li key={job.id}>
              <Card className="relative gap-2 p-4">
                <div className="flex items-start gap-2">
                  <TemplateIcon name={templateIcon(job.templateId)} className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <Link href={jobHref(job)} className="line-clamp-2 font-semibold text-foreground after:absolute after:inset-0 after:content-['']">
                      {job.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{job.templateName}</p>
                  </div>
                  <div className="relative z-10 -mt-1 -mr-1">
                    <JobActions job={job} onDeleted={onDeleted} showRegenerate />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <StatusBadge status={job.status} />
                  <span className="text-xs text-muted-foreground">{relativeTime(job.createdAt)}</span>
                </div>
              </Card>
            </li>
          ))}
        </ul>

        <nav className="flex items-center justify-between gap-2" aria-label="Paginación">
          <p className="text-sm text-muted-foreground">
            {data.total === 1 ? "1 documento" : `${data.total} documentos`} · Página {page} de {totalPages}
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
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-8">
      <PageHeader title="Historial" description="Todos los documentos de tu organización." />

      <Card className="gap-3 p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
          <div className="grid gap-1.5">
            <Label htmlFor="h-search">Buscar por nombre</Label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="h-search" type="search" value={filters.q} onChange={(e) => update({ q: e.target.value })} placeholder="Nombre del documento" className="pl-9" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="h-type">Tipo</Label>
            <Select value={filters.template} onValueChange={(v) => update({ template: v })}>
              <SelectTrigger id="h-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos los tipos</SelectItem>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="h-status">Estado</Label>
            <Select value={filters.status} onValueChange={(v) => update({ status: v as Filters["status"] })}>
              <SelectTrigger id="h-status" className="w-full">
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
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="h-from">Desde</Label>
            <Input id="h-from" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => update({ from: e.target.value })} className="w-40" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="h-to">Hasta</Label>
            <Input id="h-to" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => update({ to: e.target.value })} className="w-40" />
          </div>
          <Button variant="ghost" onClick={clear} disabled={!filtered} className="ml-auto">
            <FilterXIcon aria-hidden />
            Limpiar filtros
          </Button>
        </div>
      </Card>

      {content}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <LoadingNote>Cargando tu historial…</LoadingNote>
      <Card className="gap-0 py-0">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b px-4 py-3 last:border-0">
            <Skeleton className="h-4 flex-[2]" />
            <Skeleton className="hidden h-4 flex-1 md:block" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="hidden h-4 w-20 md:block" />
          </div>
        ))}
      </Card>
    </div>
  );
}
