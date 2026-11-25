"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, type JobSummary } from "@capabase/core/client";
import { ChevronLeft, ChevronRight, ClipboardCheck, FileText, Loader2, Plus, Search, Trash2, X } from "lucide-react";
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
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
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
  const { canEdit } = useSession();
  const initialStatus = params.get("estado") ?? "todos";
  const [q, setQ] = useState(params.get("q") ?? "");
  const [debounced, setDebounced] = useState(q);
  const [status, setStatus] = useState(STATUS_FILTERS.some((s) => s.value === initialStatus) ? initialStatus : "todos");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);
  useEffect(() => setPage(1), [debounced, status, from, to]);

  const list = useResource(
    () => api.listJobs({ q: debounced, status: status === "todos" ? undefined : status, from: from || undefined, to: to || undefined, page, pageSize: PAGE_SIZE }),
    [debounced, status, from, to, page],
  );
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!debounced || status !== "todos" || !!from || !!to;

  function clearFilters() {
    setQ("");
    setStatus("todos");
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
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Operaciones"
        description="Todas las operaciones del estudio, de la más reciente a la más antigua."
        actions={
          canEdit ? (
            <Button asChild variant="brand">
              <Link href="/operaciones/nueva">
                <Plus aria-hidden /> Nueva operación
              </Link>
            </Button>
          ) : null
        }
      />

      <Card size="sm" className="px-3">
        <div className="grid gap-3 sm:grid-cols-2 sm:items-end lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto_auto_auto]">
          <div className="space-y-1">
            <Label htmlFor="f-q" className="text-xs">
              Buscar por comprador
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="f-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre del comprador" className="h-9 pl-8" />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-status" className="text-xs">
              Estado
            </Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="f-status" className="h-9 w-full data-[size=default]:h-9">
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
          <div className="space-y-1">
            <Label htmlFor="f-from" className="text-xs">
              Desde
            </Label>
            <Input id="f-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-9" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-to" className="text-xs">
              Hasta
            </Label>
            <Input id="f-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-9" />
          </div>
          <Button variant="ghost" onClick={clearFilters} disabled={!filtered} className="h-9">
            <X aria-hidden /> Limpiar
          </Button>
        </div>
      </Card>

      {list.error ? (
        <ErrorState title="No pudimos cargar el historial" error={list.error} onRetry={() => void list.reload()} />
      ) : list.loading && !list.data ? (
        <div className="space-y-2" role="status" aria-label="Cargando operaciones">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !list.data?.items.length ? (
        filtered ? (
          <EmptyState icon={Search} title="Ninguna operación coincide" description="Prueba con otro nombre, estado o rango de fechas." action={<Button variant="outline" onClick={clearFilters}>Limpiar filtros</Button>} />
        ) : (
          <EmptyState
            icon={FileText}
            title="Aún no hay operaciones registradas"
            description="Crea la primera operación para empezar."
            action={
              canEdit ? (
                <Button asChild variant="brand">
                  <Link href="/operaciones/nueva">Nueva operación</Link>
                </Button>
              ) : null
            }
          />
        )
      ) : (
        <>
          <Card className="hidden py-0 lg:flex">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Comprador</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="hidden xl:table-cell">Creada</TableHead>
                  <TableHead>Actualizada</TableHead>
                  <TableHead className="text-right">Por confirmar</TableHead>
                  <TableHead className="pr-4 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data.items.map((j) => {
                  const a = primaryAction(j.id, j.status);
                  return (
                    <TableRow key={j.id}>
                      <TableCell className="max-w-[18rem] pl-4">
                        <Link href={a.href} className="block truncate font-medium hover:underline">
                          {j.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={j.status} />
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground xl:table-cell">{formatDate(j.createdAt)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDateTime(j.updatedAt)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {j.pendingConfirmations > 0 ? <span className="font-medium text-warning">{j.pendingConfirmations}</span> : <span className="text-muted-foreground">0</span>}
                      </TableCell>
                      <TableCell className="pr-4">
                        <RowActions job={j} canEdit={canEdit} onDelete={() => void remove(j)} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          <ul className="space-y-3 lg:hidden">
            {list.data.items.map((j) => {
              const a = primaryAction(j.id, j.status);
              return (
                <li key={j.id}>
                  <Card size="sm" className="px-3">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={a.href} className="min-w-0 font-medium break-words hover:underline">
                          {j.name}
                        </Link>
                        <StatusBadge status={j.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Creada {formatDate(j.createdAt)} · actualizada {formatDateTime(j.updatedAt)}
                        {j.pendingConfirmations > 0 ? <span className="text-warning"> · {j.pendingConfirmations} por confirmar</span> : null}
                      </p>
                      <RowActions job={j} canEdit={canEdit} onDelete={() => void remove(j)} align="start" />
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground">
              {total} {total === 1 ? "operación" : "operaciones"} · página {page} de {pages}
              {list.loading ? <Loader2 className="ml-2 inline size-3.5 animate-spin" aria-label="Actualizando" /> : null}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft aria-hidden /> Anterior
              </Button>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                Siguiente <ChevronRight aria-hidden />
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

function RowActions({ job, canEdit, onDelete, align = "end" }: { job: JobSummary; canEdit: boolean; onDelete: () => void; align?: "start" | "end" }) {
  const a = primaryAction(job.id, job.status);
  const isDone = job.status === "generada";
  return (
    <div className={align === "end" ? "flex justify-end gap-1" : "flex flex-wrap gap-1"}>
      <Button asChild size="sm" variant={job.status === "pendiente_revision" ? "brand" : "outline"}>
        <Link href={a.href}>{isDone ? "Ver" : "Continuar"}</Link>
      </Button>
      {isDone ? (
        <Button asChild size="sm" variant="ghost">
          <Link href={`/operaciones/${job.id}/visto-bueno`}>
            <ClipboardCheck aria-hidden /> Visto bueno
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
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
