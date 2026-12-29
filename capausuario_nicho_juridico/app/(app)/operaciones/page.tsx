"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, type JobSummary } from "@capabase/core/client";
import { Archive, ArchiveRestore, ChevronLeft, ChevronRight, ClipboardCheck, Eye, FileSpreadsheet, FileText, Loader2, Plus, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { BotonParaLaNoche, ParaLaNoche, guardarArchivo } from "@capabase/estructura/marco";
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
import { descripcionBorrarOperacion } from "@/lib/borrar-operacion";
import { errorMessage, formatDate, formatDateTime } from "@/lib/format";
import { opcionesEtapa } from "@/lib/etapas";
import { accionArchivo, consultaOperaciones, filaOperacion, PAGE_SIZE } from "@/lib/lista-operaciones";
import { consultaExportacion, enCursoExportar, nombreExportacion, textoExportar } from "@/lib/reportes";
import { primaryAction, STATUS_FILTERS } from "@/lib/status";
import { useResource } from "@/lib/use-resource";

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
  const [mutuaria, setMutuaria] = useState("todas");
  const [proyecto, setProyecto] = useState("todos");
  const [ver, setVer] = useState<"activas" | "archivadas">("activas");
  // #66 RF-67: filtro por etapa, también desde `?etapa=`; un valor que no está en las opciones deja «Todas las etapas»
  const etapas = pack.stages ?? [];
  const opcionesDeEtapa = opcionesEtapa(etapas);
  const initialEtapa = params.get("etapa") ?? "todas";
  const [etapa, setEtapa] = useState(opcionesDeEtapa.some((o) => o.value === initialEtapa) ? initialEtapa : "todas");
  const [page, setPage] = useState(1);
  const templates = pack.templates.filter((t) => !t.hidden);
  const titulo = (catalogo: string) => pack.catalogs.find((c) => c.id === catalogo)?.titleField ?? "nombre";

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);
  useEffect(() => setPage(1), [debounced, status, template, mutuaria, proyecto, from, to, ver, etapa]);

  // los ítems de cada mantenedor para filtrar; si fallan, la lista se carga igual
  const opciones = useResource(async () => {
    const [mutuarias, proyectos] = await Promise.all([api.listCatalog("mutuarias"), api.listCatalog("proyectos")]);
    return { mutuarias, proyectos };
  });
  const list = useResource(
    () =>
      api
        .listJobs(consultaOperaciones({ q: debounced, status, template, mutuaria, proyecto, from, to, page, ver, etapa }))
        .then((r) => ({ ...r, pagina: page })),
    [debounced, status, template, mutuaria, proyecto, from, to, page, ver, etapa],
  );
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // archivar, recuperar o borrar la única fila de la última página la deja vacía con `total > 0`: se vuelve a la última
  // página con filas y, mientras tanto, no se muestra el estado vacío (tampoco en el render entre `setPage` y el inicio
  // de la recarga: los datos aún son de otra página)
  const desfasada = !!list.data && !list.data.items.length && total > 0;
  const corrigiendo = desfasada && (page > pages || list.loading || list.data?.pagina !== page);
  useEffect(() => {
    if (desfasada && page > 1 && page > pages) setPage(Math.max(1, Math.ceil(total / PAGE_SIZE)));
  }, [desfasada, page, pages, total]);
  const filtered = !!debounced || status !== "todos" || template !== "todas" || mutuaria !== "todas" || proyecto !== "todos" || !!from || !!to || etapa !== "todas";
  const first = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const last = Math.min(page * PAGE_SIZE, total);
  const sinOpciones = !!opciones.error;

  function clearFilters() {
    setQ("");
    setStatus("todos");
    setTemplate("todas");
    setMutuaria("todas");
    setProyecto("todos");
    setFrom("");
    setTo("");
    setEtapa("todas");
    router.replace("/operaciones");
  }

  async function toggleArchive(j: JobSummary) {
    const accion = accionArchivo(j);
    try {
      await api.updateJob(j.id, { archived: accion.archived });
      toast.success(accion.aviso);
      await list.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  // #66 RF-74: lo filtrado a Excel (editor o admin); en vuelo el botón queda deshabilitado y el error va junto a él
  const [exportando, setExportando] = useState(false);
  const [errorExportar, setErrorExportar] = useState<string | null>(null);
  async function exportar() {
    setExportando(true);
    setErrorExportar(null);
    try {
      const blob = await api.exportJobs(consultaExportacion({ q: debounced, status, template, mutuaria, proyecto, from, to, page, ver, etapa }));
      guardarArchivo(blob, nombreExportacion(new Date()));
    } catch (e) {
      setErrorExportar(errorMessage(e));
    } finally {
      setExportando(false);
    }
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
            <>
              <Button type="button" variant="outline" className="h-11" disabled={exportando} aria-busy={exportando || undefined} onClick={() => void exportar()}>
                {exportando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : <FileSpreadsheet data-icon="inline-start" aria-hidden />}
                {exportando ? enCursoExportar : textoExportar}
              </Button>
              <Button asChild variant="brand" className="h-11">
                <Link href="/operaciones/nueva">
                  <Plus data-icon="inline-start" aria-hidden /> Nueva operación
                </Link>
              </Button>
              {errorExportar ? (
                <p role="alert" className="w-full text-sm text-destructive sm:text-right">
                  {errorExportar}
                </p>
              ) : null}
            </>
          ) : null
        }
      />

      {/* #67 RF-80: la lista «Para la noche» (solo con el trabajo nocturno habilitado y algo en la lista) */}
      {canEdit ? <ParaLaNoche onProcesado={() => void list.reload()} /> : null}

      <Card className="py-0">
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="min-w-52 flex-1">
              <Label htmlFor="f-q" className="sr-only">
                Buscar por identificador, nombre, RUT, proyecto, mutuaria, rol o fojas
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="f-q"
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar operaciones"
                  aria-describedby="f-q-ayuda"
                  className="h-10 pl-9"
                />
              </div>
              <p id="f-q-ayuda" className="mt-1 text-xs text-muted-foreground">
                Busca por identificador, nombre, RUT, proyecto, mutuaria, rol o fojas.
              </p>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {etapas.length ? (
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-etapa" className="text-xs">
                  Etapa
                </Label>
                <Select value={etapa} onValueChange={setEtapa}>
                  <SelectTrigger id="f-etapa" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {opcionesDeEtapa.map((o) => (
                      <SelectItem key={o.value} value={o.value} className="min-h-11 sm:min-h-0">
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="flex flex-col gap-1">
              <Label htmlFor="f-mutuaria" className="text-xs">
                Mutuaria
              </Label>
              <Select value={mutuaria} onValueChange={setMutuaria} disabled={sinOpciones}>
                <SelectTrigger id="f-mutuaria" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="todas">Todas las mutuarias</SelectItem>
                  {(opciones.data?.mutuarias ?? []).map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.data[titulo("mutuarias")] || m.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="f-proyecto" className="text-xs">
                Proyecto
              </Label>
              <Select value={proyecto} onValueChange={setProyecto} disabled={sinOpciones}>
                <SelectTrigger id="f-proyecto" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="todos">Todos los proyectos</SelectItem>
                  {(opciones.data?.proyectos ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.data[titulo("proyectos")] || p.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="f-ver" className="text-xs">
                Mostrar
              </Label>
              <Select value={ver} onValueChange={(v) => setVer(v === "archivadas" ? "archivadas" : "activas")}>
                <SelectTrigger id="f-ver" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="activas">Activas</SelectItem>
                  <SelectItem value="archivadas">Archivadas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {sinOpciones ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              <span>No pudimos cargar las mutuarias y los proyectos para filtrar.</span>
              <Button variant="outline" size="sm" className="h-11 sm:h-7" onClick={() => void opciones.reload()} disabled={opciones.loading}>
                Reintentar
              </Button>
            </div>
          ) : null}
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
      ) : (list.loading && !list.data) || corrigiendo ? (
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
        ) : ver === "archivadas" ? (
          <EmptyState icon={Archive} title="No hay operaciones archivadas" description="Las operaciones que archives quedan aquí y puedes recuperarlas cuando quieras." />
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
                  <TableHead className="pl-4">Identificador</TableHead>
                  <TableHead>Comprador</TableHead>
                  <TableHead>Mutuaria</TableHead>
                  <TableHead>Proyecto</TableHead>
                  <TableHead>Etapa</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Tipo</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Creada</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Actualizada</TableHead>
                  <TableHead className="hidden text-right xl:table-cell">Por confirmar</TableHead>
                  <TableHead className="pr-4 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data.items.map((j) => {
                  const a = primaryAction(j.id, j.status, j.templateId);
                  const fila = filaOperacion(j, etapas);
                  return (
                    <TableRow key={j.id}>
                      <TableCell className="pl-4 font-mono text-xs whitespace-nowrap text-muted-foreground">{fila.identificador}</TableCell>
                      <TableCell className="max-w-[18rem] whitespace-normal break-words font-semibold text-primary">
                        <Link href={a.href} className="block hover:text-link">
                          {fila.comprador}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-[12rem] whitespace-normal break-words text-muted-foreground">{fila.mutuaria}</TableCell>
                      <TableCell className="max-w-[12rem] whitespace-normal break-words text-muted-foreground">{fila.proyecto}</TableCell>
                      <TableCell className="max-w-[10rem] whitespace-normal break-words">{fila.etapa}</TableCell>
                      <TableCell>
                        <StatusBadge status={j.status} />
                      </TableCell>
                      <TableCell className="hidden max-w-[14rem] truncate text-muted-foreground 2xl:table-cell">{j.templateName}</TableCell>
                      <TableCell className="hidden text-muted-foreground 2xl:table-cell">{formatDate(j.createdAt)}</TableCell>
                      <TableCell className="hidden whitespace-nowrap text-muted-foreground 2xl:table-cell">{formatDateTime(j.updatedAt)}</TableCell>
                      <TableCell className="hidden text-right tabular-nums xl:table-cell">
                        {j.pendingConfirmations > 0 ? <span className="font-semibold text-warning">{j.pendingConfirmations}</span> : <span className="text-muted-foreground">0</span>}
                      </TableCell>
                      <TableCell className="pr-4">
                        <RowActions job={j} canEdit={canEdit} onDelete={() => void remove(j)} onArchive={() => toggleArchive(j)} />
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
              const fila = filaOperacion(j, etapas);
              return (
                <li key={j.id}>
                  <Card className="py-0">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-xs text-muted-foreground">{fila.identificador}</p>
                          <Link href={a.href} className="block text-sm font-semibold break-words text-primary">
                            {fila.comprador}
                          </Link>
                          <p className="mt-1 text-xs break-words text-muted-foreground">
                            {fila.mutuaria} · {fila.proyecto}
                          </p>
                          {etapas.length ? <p className="mt-1 text-xs break-words">Etapa: {fila.etapa}</p> : null}
                          <p className="mt-1 text-xs text-muted-foreground">
                            {j.templateName} · {formatDateTime(j.updatedAt)}
                            {j.pendingConfirmations > 0 ? <span className="font-medium text-warning"> · {j.pendingConfirmations} por confirmar</span> : null}
                          </p>
                        </div>
                        <StatusBadge status={j.status} />
                      </div>
                      <div className="mt-3 flex flex-wrap justify-end gap-1">
                        <RowActions job={j} canEdit={canEdit} onDelete={() => void remove(j)} onArchive={() => toggleArchive(j)} />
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

function RowActions({ job, canEdit, onDelete, onArchive }: { job: JobSummary; canEdit: boolean; onDelete: () => void; onArchive: () => Promise<void> }) {
  const a = primaryAction(job.id, job.status, job.templateId);
  const isDone = job.status === "generada";
  const archivo = accionArchivo(job);
  const [archiving, setArchiving] = useState(false);

  // Regla D: deshabilitado con su texto en curso mientras espera; con error vuelve a su etiqueta
  async function archive() {
    setArchiving(true);
    try {
      await onArchive();
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div className="flex flex-wrap justify-end gap-1">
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
      {/* #67 RF-80: dejarla para la noche (solo con el trabajo nocturno habilitado); una que se está leyendo o generando, no */}
      {canEdit && job.status !== "extrayendo" && job.status !== "generando" ? <BotonParaLaNoche jobId={job.id} /> : null}
      {canEdit ? (
        <Button size="sm" variant="ghost" className="h-11 sm:h-7" onClick={() => void archive()} disabled={archiving} aria-label={archiving ? archivo.enCurso : archivo.aria}>
          {archiving ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : archivo.archived ? <Archive data-icon="inline-start" aria-hidden /> : <ArchiveRestore data-icon="inline-start" aria-hidden />}
          {archiving ? archivo.enCurso : archivo.etiqueta}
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
              <AlertDialogDescription>{descripcionBorrarOperacion(job)}</AlertDialogDescription>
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
