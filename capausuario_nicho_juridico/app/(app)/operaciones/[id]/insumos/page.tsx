"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NO_SE_PUDO_GUARDAR_EN_CARPETA, api, type DocumentTypeDef, type Job } from "@capabase/core/client";
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, Copy, File, FileImage, FileSpreadsheet, FileText, FileUp, FolderOpen, Loader2, Mail, RefreshCw, ScanText, ShieldCheck, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OperationHeader } from "@/components/app/operation-header";
import { ProcessTimeline } from "@/components/app/process-timeline";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { ToneBadge } from "@/components/app/status-badge";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { ACCEPTED_FILES, docTypeOf, READ_STATUS } from "@/lib/documents";
import { errorMessage, formatBytes } from "@/lib/format";
import { CAMPO_INSUMOS_EXIGIDOS, correoInsumosFaltantes, estadoInsumos, insumosExigidos, pasarSolaALaRevision, textoPaginasSinLeer } from "@/lib/insumos";
import { useJob } from "@/lib/use-job";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

export default function InsumosPage() {
  const router = useRouter();
  const { id, job, error, loading, reload, setData } = useJob();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación", href: `/operaciones/${id}` }, { label: "Insumos" }]);

  // Al terminar la lectura que se vio en curso, pasa sola a la revisión; con páginas sin leer se queda y avisa (RF-63 · c)
  const sawReading = useRef(false);
  useEffect(() => {
    if (!job) return;
    if (job.status === "extrayendo") sawReading.current = true;
    else if (sawReading.current && job.status === "pendiente_revision") {
      sawReading.current = false;
      if (pasarSolaALaRevision(job.files)) {
        toast.success("Datos leídos. Revisa y confirma cada uno.");
        router.replace(`/operaciones/${id}/revision`);
      }
    }
  }, [job, id, router]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Abriendo la operación…" />;
  if (!job) return null;

  return (
    <div className="space-y-8">
      <OperationHeader job={job} current="insumos" />
      {job.status === "extrayendo" ? <ReadingProgress job={job} onChange={setData} /> : <InsumosEditor job={job} onChange={setData} onReload={reload} />}
    </div>
  );
}

const READ_LABELS = { leer: "Leyendo tus insumos", analizar: "Buscando cada dato en los documentos" } as const;

function ReadingProgress({ job, onChange }: { job: Job; onChange: (j: Job) => void }) {
  const [stopping, setStopping] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const pct = Math.min(100, Math.round((job.progress / 50) * 100));
  return (
    <ProcessTimeline job={job} title="Leyendo los datos de tus documentos" lead="Suele tomar menos de un minuto" stepIds={["leer", "analizar"]} labels={READ_LABELS} pct={pct} hint="Cuando termine, la revisión dato por dato te espera: cada valor con su documento al lado.">
      <div className="flex shrink-0 gap-2">
        <Button asChild variant="outline">
          <Link href="/inicio">Volver al inicio</Link>
        </Button>
        <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" className="text-muted-foreground">
              <X data-icon="inline-start" aria-hidden /> Detener
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>¿Detener la lectura?</DialogTitle>
              <DialogDescription>Los datos no se terminarán de leer. Tus insumos siguen en la operación y puedes volver a leer cuando quieras.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCancelOpen(false)}>
                Seguir leyendo
              </Button>
              <Button
                variant="brand"
                disabled={stopping}
                onClick={async () => {
                  setStopping(true);
                  try {
                    onChange(await api.cancel(job.id));
                    toast("Lectura detenida. Tus archivos siguen aquí.");
                    setCancelOpen(false);
                  } catch (e) {
                    toast.error(errorMessage(e));
                  } finally {
                    setStopping(false);
                  }
                }}
              >
                {stopping ? "Deteniendo…" : "Detener la lectura"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ProcessTimeline>
  );
}

function iconFor(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "webp"].includes(ext)) return FileImage;
  if (["xls", "xlsx", "csv"].includes(ext)) return FileSpreadsheet;
  if (["pdf", "docx", "doc", "txt", "md"].includes(ext)) return FileText;
  return File;
}

function InsumosEditor({ job, onChange, onReload }: { job: Job; onChange: (j: Job) => void; onReload: () => Promise<void> }) {
  const { pack, canEdit } = useSession();
  const template = pack.templates.find((t) => t.id === job.templateId);
  const types = useMemo(
    () => pack.documentTypes.filter((d) => !template?.documentTypes?.length || template.documentTypes.includes(d.id)),
    [pack.documentTypes, template],
  );
  const [starting, setStarting] = useState(false);
  const [confirmNoOde, setConfirmNoOde] = useState(false);
  const [folderVersion, setFolderVersion] = useState(0);

  const present = new Set(job.files.map((f) => docTypeOf(f, types).type?.id).filter(Boolean));
  const missingRequired = types.filter((t) => t.required && !present.has(t.id));
  const hasFields = Object.keys(job.fields).length > 0;
  const conPaginasSinLeer = job.files.filter((f) => f.unreadablePages?.length);

  // Insumos exigidos por la mutuaria de la operación (RF-63 · d); sin mutuaria o sin marcar ninguno, la ODE
  const mutuarias = useResource(() => api.listCatalog("mutuarias"), []);
  const mutuaria = mutuarias.data?.find((m) => m.id === job.selections.mutuarias);
  const insumos = mutuarias.data ? estadoInsumos(job.files, types, insumosExigidos(mutuaria?.data[CAMPO_INSUMOS_EXIGIDOS], types)) : null;

  async function startReading() {
    setConfirmNoOde(false);
    setStarting(true);
    try {
      onChange(await api.process(job.id));
    } catch (e) {
      toast.error(errorMessage(e, "No pudimos iniciar la lectura."));
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">
        {job.status === "error_extraccion" ? (
          <Alert variant="destructive" className="border-danger/30 bg-danger-soft">
            <AlertTriangle aria-hidden />
            <AlertTitle>No pudimos leer los datos. Tus archivos están a salvo</AlertTitle>
            <AlertDescription>
              <p>{job.error ?? "Revisa que los archivos no estén dañados o protegidos con contraseña e inténtalo de nuevo."}</p>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => void startReading()} disabled={starting || !canEdit}>
                <RefreshCw data-icon="inline-start" aria-hidden /> Reintentar
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {!pasarSolaALaRevision(job.files) ? (
          <Alert className="border-warning/40 bg-warning-soft">
            <AlertTriangle className="text-warning" aria-hidden />
            <AlertTitle>Hay páginas que no pudimos leer</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-4">
                {conPaginasSinLeer.map((f) => (
                  <li key={f.id} className="break-words">
                    {f.name}: {textoPaginasSinLeer(f.unreadablePages ?? [])}
                  </li>
                ))}
              </ul>
              <p>Revisa esas páginas o sube una copia legible antes de seguir a la revisión.</p>
            </AlertDescription>
          </Alert>
        ) : null}

        {canEdit ? (
          <section aria-labelledby="h-entregar">
            <div className="mb-4">
              <h2 id="h-entregar" className="text-xl font-bold text-primary">
                Entrega los insumos
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {template?.inputHint ?? "ODE, hoja resumen, resolución del subsidio, certificados y anexos"}. Puedes combinar ambos caminos.
              </p>
            </div>
            <Tabs defaultValue="subir">
              <TabsList className="h-auto w-full sm:w-fit">
                <TabsTrigger value="subir">
                  <Upload data-icon="inline-start" aria-hidden /> Subir archivos
                </TabsTrigger>
                <TabsTrigger value="carpeta">
                  <FolderOpen data-icon="inline-start" aria-hidden /> Tomar de mi carpeta
                </TabsTrigger>
              </TabsList>
              <TabsContent value="subir" className="pt-3">
                <Uploader
                  job={job}
                  onUploaded={(j) => {
                    onChange(j);
                    setFolderVersion((v) => v + 1);
                  }}
                />
              </TabsContent>
              <TabsContent value="carpeta" className="pt-3">
                <FolderPicker job={job} version={folderVersion} onImported={onChange} />
              </TabsContent>
            </Tabs>
          </section>
        ) : null}

        <section aria-labelledby="h-archivos">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="h-archivos" className="font-bold text-primary">
              Insumos de la operación
            </h2>
            <span className="text-xs text-muted-foreground">
              {job.files.length ? `${job.files.length} ${job.files.length === 1 ? "archivo" : "archivos"}` : "Aún no hay archivos"}
            </span>
          </div>
          {job.files.length ? (
            <ul className="flex flex-col gap-3">
              {job.files.map((f) => {
                const { type, guessed } = docTypeOf(f, types);
                const rs = READ_STATUS[f.readStatus];
                const Icon = iconFor(f.name);
                return (
                  <li key={f.id}>
                    <Card className="py-0">
                      <CardContent className="flex items-center gap-3 p-3 sm:p-4">
                        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-primary">
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <a href={api.fileUrl(job.id, f.id)} target="_blank" rel="noreferrer" className="truncate text-sm font-semibold text-primary hover:text-link">
                              {f.name}
                            </a>
                            <span className="text-xs text-muted-foreground">{formatBytes(f.size)}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                            {canEdit ? <FileTypeSelect job={job} fileId={f.id} name={f.name} value={type?.id} types={types} onChange={onChange} /> : <span>{type ? type.name : "Tipo sin identificar"}</span>}
                            {type && guessed ? <span>(según el nombre)</span> : null}
                            <span aria-hidden>·</span>
                            <ToneBadge tone={rs.tone}>{rs.label}</ToneBadge>
                            <span aria-hidden>·</span>
                            <span>{f.via === "folder" ? "De tu carpeta" : "Subido"}</span>
                          </div>
                          {f.readError ? <p className="mt-1 text-xs text-danger">{f.readError}</p> : null}
                          {f.unreadablePages?.length ? <p className="mt-1 text-xs font-medium text-warning">{textoPaginasSinLeer(f.unreadablePages)}</p> : null}
                          {/* #67 RF-76: la copia a la carpeta falló; el insumo quedó guardado igual */}
                          {f.folderCopyError ? (
                            <p className="mt-1 text-xs font-medium text-warning">
                              {NO_SE_PUDO_GUARDAR_EN_CARPETA}: {f.folderCopyError}
                            </p>
                          ) : null}
                        </div>
                        {canEdit ? <RemoveFileButton job={job} fileId={f.id} name={f.name} onRemoved={onChange} /> : null}
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={FileText} title="Sin insumos todavía" description="Toma los archivos de la carpeta del comprador o súbelos aquí. Lo mínimo es la ODE." />
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        {mutuarias.error ? (
          <ErrorState title="No pudimos cargar los insumos exigidos" error={mutuarias.error} onRetry={() => void mutuarias.reload()} />
        ) : !insumos ? (
          <LoadingState label="Cargando los insumos exigidos…" />
        ) : (
          <Card className="py-0">
            <CardContent className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-bold text-primary">Insumos exigidos</h3>
                <span className="text-xs text-muted-foreground">{insumos.resumen}</span>
              </div>
              {insumos.recibidos.length ? (
                <>
                  <h4 className="mt-3 text-xs font-semibold text-muted-foreground">Recibidos</h4>
                  <ul className="mt-2 space-y-2 text-sm">
                    {insumos.recibidos.map((t) => (
                      <li key={t.id} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                        <span className="min-w-0 break-words">{t.name}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {insumos.faltantes.length ? (
                <>
                  <h4 className="mt-3 text-xs font-semibold text-muted-foreground">Faltan</h4>
                  <ul className="mt-2 space-y-2 text-sm">
                    {insumos.faltantes.map((t) => (
                      <li key={t.id} className="flex items-start gap-2">
                        <Circle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                        <span className="min-w-0 break-words">{t.name}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {canEdit && insumos.faltantes.length ? <PedirFaltantes operacion={job.name} faltantes={insumos.faltantes} /> : null}
            </CardContent>
          </Card>
        )}
        {canEdit ? (
          <div className="flex flex-col gap-2">
            <Button variant="brand" className="h-11 w-full" disabled={!job.files.length || starting} onClick={() => (missingRequired.length ? setConfirmNoOde(true) : void startReading())}>
              {starting ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden /> Iniciando la lectura…
                </>
              ) : (
                <>
                  <ScanText data-icon="inline-start" aria-hidden /> {hasFields ? "Volver a leer los datos" : "Leer los datos"}
                </>
              )}
            </Button>
            <p className="text-xs leading-5 text-muted-foreground">
              {hasFields ? "Tus correcciones ya hechas se conservan al volver a leer." : "El sistema lee los datos y te los muestra para revisar. Todavía no se genera nada."}
            </p>
            {hasFields ? (
              <Button asChild variant="outline" className="w-full">
                <Link href={`/operaciones/${job.id}/revision`}>
                  Ir a la revisión <ArrowRight data-icon="inline-end" aria-hidden />
                </Link>
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" className="w-full" onClick={() => void onReload()}>
              <RefreshCw data-icon="inline-start" aria-hidden /> Actualizar
            </Button>
          </div>
        ) : null}
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-link" aria-hidden /> Tus archivos quedan en el espacio privado de tu estudio.
        </p>
      </aside>

      <AlertDialog open={confirmNoOde} onOpenChange={setConfirmNoOde}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>No vemos la {missingRequired.map((m) => m.name).join(" ni la ")}</AlertDialogTitle>
            <AlertDialogDescription>
              Es el documento principal: sin él faltarán muchos datos y tendrás que completarlos a mano en la revisión. Si el archivo tiene otro nombre, puedes leer igual.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Agregar el documento</AlertDialogCancel>
            <AlertDialogAction onClick={() => void startReading()}>Leer igual</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RemoveFileButton({ job, fileId, name, onRemoved }: { job: Job; fileId: string; name: string; onRemoved: (j: Job) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Quitar ${name}`}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          onRemoved(await api.removeFile(job.id, fileId));
          toast(`Se quitó ${name} de la operación. El archivo sigue en tu carpeta si estaba allí.`);
        } catch (e) {
          toast.error(errorMessage(e));
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="animate-spin" aria-hidden /> : <X aria-hidden />}
    </Button>
  );
}

/** Tipo de un archivo, corregible por el editor (RF-63 · b); con error vuelve al tipo anterior */
function FileTypeSelect({ job, fileId, name, value, types, onChange }: { job: Job; fileId: string; name: string; value?: string; types: DocumentTypeDef[]; onChange: (j: Job) => void }) {
  const [pendiente, setPendiente] = useState<string | null>(null);

  async function elegir(documentType: string) {
    if (documentType === value) return;
    setPendiente(documentType);
    try {
      onChange(await api.setFileType(job.id, fileId, documentType));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setPendiente(null);
    }
  }

  return (
    <span className="flex min-w-0 max-w-full items-center gap-1.5">
      <Select value={pendiente ?? value ?? ""} onValueChange={(v) => void elegir(v)} disabled={pendiente !== null}>
        <SelectTrigger
          size="sm"
          aria-label={`Tipo de documento de ${name}`}
          className="data-[size=sm]:h-auto min-h-11 sm:min-h-7 max-w-full min-w-0 whitespace-normal text-left text-xs *:data-[slot=select-value]:line-clamp-none"
        >
          <SelectValue placeholder="Tipo sin identificar" />
        </SelectTrigger>
        <SelectContent position="popper">
          {types.map((t) => (
            <SelectItem key={t.id} value={t.id} className="min-h-11 sm:min-h-0">
              {t.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {pendiente !== null ? <span role="status">Guardando…</span> : null}
    </span>
  );
}

/** Correo para pedir los insumos que faltan (RF-63 · e): la app no lo envía; la persona lo copia o lo abre y lo envía ella */
function PedirFaltantes({ operacion, faltantes }: { operacion: string; faltantes: DocumentTypeDef[] }) {
  const correo = correoInsumosFaltantes(operacion, faltantes);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(`Asunto: ${correo.asunto}\n\n${correo.cuerpo}`);
      toast.success("Texto copiado.");
    } catch {
      toast.error("Algo no salió bien. Inténtalo de nuevo.");
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="mt-4 h-11 w-full sm:h-7">
          <Mail data-icon="inline-start" aria-hidden /> Pedir los que faltan
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Correo para pedir los insumos que faltan</DialogTitle>
          <DialogDescription>La app no envía este correo: cópialo o ábrelo en tu programa de correo y envíalo tú.</DialogDescription>
        </DialogHeader>
        <div className="min-w-0 space-y-3 text-sm">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Asunto</p>
            <p className="break-words">{correo.asunto}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Mensaje</p>
            <p className="rounded-md bg-muted p-3 whitespace-pre-wrap break-words">{correo.cuerpo}</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="h-11 sm:h-8" onClick={() => void copiar()}>
            <Copy data-icon="inline-start" aria-hidden /> Copiar el texto
          </Button>
          <Button asChild variant="brand" className="h-11 sm:h-8">
            <a href={correo.mailto}>
              <Mail data-icon="inline-start" aria-hidden /> Abrir en mi correo
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FolderPicker({ job, version, onImported }: { job: Job; version: number; onImported: (j: Job) => void }) {
  const listing = useResource(() => api.folderListing(job.id), [job.id, version, job.files.length]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const entries = listing.data?.entries ?? [];
  const selectable = entries.filter((e) => e.supported && !e.alreadyAdded);

  async function importSelected() {
    setImporting(true);
    try {
      const j = await api.importFromFolder(job.id, [...selected]);
      onImported(j);
      toast.success(`${selected.size} ${selected.size === 1 ? "archivo agregado" : "archivos agregados"} desde tu carpeta.`);
      setSelected(new Set());
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setImporting(false);
    }
  }

  if (listing.error) return <ErrorState title="No pudimos abrir la carpeta del comprador" error={listing.error} onRetry={() => void listing.reload()} />;
  if (listing.loading && !listing.data) return <LoadingState label="Buscando archivos en la carpeta del comprador…" />;

  return (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold text-primary">
            <FolderOpen className="size-4" aria-hidden /> Carpeta del comprador
          </p>
          <p className="mt-1 font-mono text-xs break-all text-muted-foreground">{listing.data?.folder ?? "Sin carpeta"}</p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">Todo lo que dejes en esta carpeta aparece aquí para tomarlo sin volver a subirlo. Los archivos que subas en la app también quedan guardados en ella.</p>
        </div>
        {entries.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="La carpeta está vacía"
            description="Deja ahí la ODE, la hoja resumen y los demás insumos, o usa la pestaña Subir archivos."
            action={
              <Button variant="outline" size="sm" onClick={() => void listing.reload()}>
                <RefreshCw data-icon="inline-start" aria-hidden /> Buscar de nuevo
              </Button>
            }
          />
        ) : (
          <>
            <ul className="divide-y rounded-lg border border-border">
              {entries.map((e) => {
                const disabled = !e.supported || e.alreadyAdded;
                const id = `fold-${e.path}`;
                return (
                  <li key={e.path} className="flex items-center gap-3 px-3 py-2.5">
                    <Checkbox
                      id={id}
                      disabled={disabled}
                      checked={e.alreadyAdded || selected.has(e.path)}
                      onCheckedChange={(v) =>
                        setSelected((s) => {
                          const n = new Set(s);
                          if (v) n.add(e.path);
                          else n.delete(e.path);
                          return n;
                        })
                      }
                    />
                    <label htmlFor={id} className={cn("min-w-0 flex-1 text-sm", disabled ? "cursor-default" : "cursor-pointer")}>
                      <span className="block truncate font-medium text-primary">{e.name}</span>
                      <span className="text-xs text-muted-foreground">{e.alreadyAdded ? "Ya está en la operación" : !e.supported ? "Formato no soportado" : formatBytes(e.size)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setSelected(new Set(selectable.map((e) => e.path)))} disabled={!selectable.length}>
                  Elegir todos
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void listing.reload()}>
                  <RefreshCw data-icon="inline-start" aria-hidden /> Buscar de nuevo
                </Button>
              </div>
              <Button variant="brand" onClick={() => void importSelected()} disabled={!selected.size || importing}>
                {importing ? <Loader2 className="animate-spin" aria-hidden /> : null}
                {importing ? "Agregando…" : selected.size ? `Agregar ${selected.size} ${selected.size === 1 ? "archivo" : "archivos"}` : "Agregar archivos"}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

interface UploadItem {
  key: string;
  name: string;
  size: number;
  pct: number;
  state: "uploading" | "done" | "error";
  message?: string;
}

function Uploader({ job, onUploaded }: { job: Job; onUploaded: (j: Job) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const busy = items.some((i) => i.state === "uploading");

  async function handle(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    const batch = list.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, name: f.name, size: f.size, pct: 0, state: "uploading" as const }));
    setItems((prev) => [...batch, ...prev]);
    const update = (key: string, patch: Partial<UploadItem>) => setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
    for (let i = 0; i < list.length; i++) {
      const key = batch[i].key;
      try {
        const res = await api.uploadFileWithProgress(job.id, list[i], (pct) => update(key, { pct }));
        onUploaded(res.job);
        const rej = res.rejected[0];
        if (rej) update(key, { state: "error", message: rej.reason });
        else update(key, { state: "done", pct: 100 });
      } catch (e) {
        update(key, { state: "error", message: errorMessage(e, "No pudimos subir el archivo") });
      }
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="Elegir archivos para subir"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handle(e.dataTransfer.files);
        }}
        className={cn(
          "cursor-pointer rounded-xl border-2 border-dashed px-5 py-10 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:py-14",
          dragging ? "border-brand bg-muted" : "border-primary/25 bg-card hover:border-primary/40",
        )}
      >
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-xl bg-muted text-primary">
          <FileUp className="size-7" aria-hidden />
        </span>
        <p className="text-lg font-bold text-primary">Arrastra aquí la ODE, la hoja resumen y los demás insumos</p>
        <p className="mt-2 text-sm text-muted-foreground">PDF, Word, Excel, imágenes y texto · hasta 25 MB por archivo</p>
        <Button type="button" variant="outline" className="mt-5" tabIndex={-1}>
          Buscar archivos
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_FILES}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            if (e.target.files) void handle(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">Los archivos subidos también quedan guardados en la carpeta del comprador.</p>
      {items.length ? (
        <ul className="flex flex-col gap-3" aria-live="polite">
          {items.map((it) => {
            const Icon = iconFor(it.name);
            return (
              <li key={it.key}>
                <Card className="py-0">
                  <CardContent className="flex items-center gap-3 p-3 sm:p-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-primary">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-primary">{it.name}</p>
                        <span className={cn("shrink-0 text-xs", it.state === "error" ? "font-medium text-danger" : it.state === "done" ? "font-medium text-success" : "text-muted-foreground")}>
                          {it.state === "uploading" ? `Subiendo ${it.pct}%` : it.state === "done" ? "Subido" : "No se subió"}
                        </span>
                      </div>
                      {it.state === "uploading" ? <Progress value={it.pct} className="mt-2 h-1.5" aria-label={`Avance de ${it.name}`} /> : null}
                      {it.message ? <p className="mt-1 text-xs font-medium text-danger">{it.message}</p> : <p className="mt-1 text-xs text-muted-foreground">{formatBytes(it.size)}</p>}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : null}
      {busy ? (
        <p className="text-xs text-muted-foreground" role="status">
          Subiendo archivos, no cierres esta página…
        </p>
      ) : null}
    </div>
  );
}
