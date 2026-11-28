"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, type JobSummary } from "@capabase/core/client";
import { ChevronLeft, ChevronRight, ClipboardCheck, Eye, FileText, Loader2, Plus, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDate, formatDateTime } from "@/lib/format";
import { primaryAction, STATUS_FILTERS } from "@/lib/status";
import { useResource } from "@/lib/use-resource";

const PAGE_SIZE = 15;

export default function OperacionesPage() {
  useTrail([{ label: "Operaciones" }]);
  return (
    <Suspense fallback={<LoadingState label="Cargando el historial…" />}>
      <Historial />
    </Suspense>
  );
}

function Historial() {
  const router = useRouter();
  const params = useSearchParams();
  const { pack, canEdit } = useSession();
  const initialStatus = params.get("estado") ?? "todos";
  const [q, setQ] = useState(params.get("q") ?? "");
  const [debounced, setDebounced] = useState(q);
  const [status, setStatus] = useState(STATUS_FILTERS.some((s) => s.value === initialStatus) ? initialStatus : "todos");
  const [template, setTemplate] = useState("todas");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const templates = pack.templates.filter((t) => !t.hidden);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);
  useEffect(() => setPage(1), [debounced, status, template, from, to]);

  const list = useResource(
    () =>
      api.listJobs({
        q: debounced,
        status: status === "todos" ? undefined : status,
        template: template === "todas" ? undefined : template,
        from: from || undefined,
        to: to || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    [debounced, status, template, from, to, page],
  );
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!debounced || status !== "todos" || template !== "todas" || !!from || !!to;
  const first = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const last = Math.min(page * PAGE_SIZE, total);

  function clearFilters() {
    setQ("");
    setStatus("todos");
    setTemplate("todas");
    setFrom("");
    setTo("");
    router.replace("/operaciones");
  }

  async function remove(j: JobSummary) {
    try {
      await api.deleteJob(j.id);
      toast.success(`Se eliminó la operación de ${j.name}.`);
      void list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operaciones"
        description="Encuentra, revisa y administra las operaciones del estudio, de la más reciente a la más antigua."
        actions={
          canEdit ? (
            <Button asChild variant="brand" className="h-11">
              <Link href="/operaciones/nueva">
                <Plus data-icon="inline-start" aria-hidden /> Nueva operación
              </Link>
            </Button>
          ) : null
        }
      />

      <Card className="py-0">
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-52 flex-1">
              <Label htmlFor="f-q" className="sr-only">
                Buscar por comprador
              </Label>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="f-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por comprador" className="h-10 pl-9" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:w-[720px] lg:grid-cols-4">
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-template" className="text-xs">
                  Tipo
                </Label>
                <Select value={template} onValueChange={setTemplate}>
                  <SelectTrigger id="f-template" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="todas">Todos los tipos</SelectItem>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-status" className="text-xs">
                  Estado
                </Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="f-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {STATUS_FILTERS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-from" className="text-xs">
                  Desde
                </Label>
                <Input id="f-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-to" className="text-xs">
                  Hasta
                </Label>
                <Input id="f-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <SlidersHorizontal className="size-3.5" aria-hidden />
              {total} {total === 1 ? "operación" : "operaciones"}
              {list.loading && list.data ? <Loader2 className="size-3.5 animate-spin" aria-label="Actualizando" /> : null}
            </span>
            <Button variant="ghost" size="sm" onClick={clearFilters} disabled={!filtered}>
              <X data-icon="inline-start" aria-hidden /> Limpiar
            </Button>
          </div>
        </CardContent>
      </Card>

      {list.error ? (
        <ErrorState title="No pudimos cargar el historial" error={list.error} onRetry={() => void list.reload()} safe />
      ) : list.loading && !list.data ? (
        <Card className="py-0">
          <CardContent className="p-8 text-center" role="status">
            <p className="font-semibold text-primary">Estamos organizando tu historial…</p>
            <p className="mt-1 text-sm text-muted-foreground">Esto solo tomará un momento.</p>
            <div className="mt-5 flex flex-col gap-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : !list.data?.items.length ? (
        filtered ? (
          <EmptyState icon={Search} title="No hay resultados con estos filtros" description="Prueba a cambiar los filtros o limpia la búsqueda para ver todas tus operaciones." action={<Button variant="outline" onClick={clearFilters}>Limpiar filtros</Button>} />
        ) : (
          <EmptyState
            icon={FileText}
            title="Tu historial está vacío"
            description="Las operaciones que crees aparecerán aquí para que puedas encontrarlas fácilmente."
            action={
              canEdit ? (
                <Button asChild variant="brand">
                  <Link href="/operaciones/nueva">Crear mi primera operación</Link>
                </Button>
              ) : null
            }
          />
        )
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Comprador</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="hidden xl:table-cell">Creada</TableHead>
                  <TableHead>Actualizada</TableHead>
                  <TableHead className="text-right">Por confirmar</TableHead>
                  <TableHead className="pr-4 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data.items.map((j) => {
                  const a = primaryAction(j.id, j.status, j.templateId);
                  return (
                    <TableRow key={j.id}>
                      <TableCell className="max-w-[18rem] pl-4 font-semibold text-primary">
                        <Link href={a.href} className="block truncate hover:text-link">
                          {j.name}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-[14rem] truncate text-muted-foreground">{j.templateName}</TableCell>
                      <TableCell>
                        <StatusBadge status={j.status} />
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground xl:table-cell">{formatDate(j.createdAt)}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(j.updatedAt)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {j.pendingConfirmations > 0 ? <span className="font-semibold text-warning">{j.pendingConfirmations}</span> : <span className="text-muted-foreground">0</span>}
                      </TableCell>
                      <TableCell className="pr-4">
                        <RowActions job={j} canEdit={canEdit} onDelete={() => void remove(j)} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <ul className="flex flex-col gap-3 md:hidden">
            {list.data.items.map((j) => {
              const a = primaryAction(j.id, j.status, j.templateId);
              return (
                <li key={j.id}>
                  <Card className="py-0">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link href={a.href} className="block text-sm font-semibold break-words text-primary">
                            {j.name}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {j.templateName} · {formatDateTime(j.updatedAt)}
                            {j.pendingConfirmations > 0 ? <span className="font-medium text-warning"> · {j.pendingConfirmations} por confirmar</span> : null}
                          </p>
                        </div>
                        <StatusBadge status={j.status} />
                      </div>
                      <div className="mt-3 flex flex-wrap justify-end gap-1">
                        <RowActions job={j} canEdit={canEdit} onDelete={() => void remove(j)} />
                      </div>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>

          <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Mostrando {first}–{last} de {total}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft data-icon="inline-start" aria-hidden /> Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                {page} / {pages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                Siguiente <ChevronRight data-icon="inline-end" aria-hidden />
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

function RowActions({ job, canEdit, onDelete }: { job: JobSummary; canEdit: boolean; onDelete: () => void }) {
  const a = primaryAction(job.id, job.status, job.templateId);
  const isDone = job.status === "generada";
  return (
    <div className="flex justify-end gap-1">
      {job.status === "pendiente_revision" && canEdit ? (
        <Button asChild size="sm" variant="brand">
          <Link href={a.href}>Revisar</Link>
        </Button>
      ) : null}
      <Button asChild variant="ghost" size="icon-sm" aria-label={`${a.label}: ${job.name}`}>
        <Link href={a.href}>
          <Eye aria-hidden />
        </Link>
      </Button>
      {isDone ? (
        <Button asChild variant="ghost" size="icon-sm" aria-label={`Cotejo de ${job.name}`}>
          <Link href={`/operaciones/${job.id}/visto-bueno`}>
            <ClipboardCheck aria-hidden />
          </Link>
        </Button>
      ) : null}
      {canEdit ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Eliminar la operación de ${job.name}`}>
              <Trash2 aria-hidden />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar la operación de {job.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Se borran de la app sus insumos, datos revisados, versiones y cotejos. Esta acción no se puede deshacer. Los archivos que ya están en tu carpeta se mantienen.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="bg-danger text-white hover:bg-danger/90">
                Eliminar operación
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
