"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Job } from "@capabase/core/client";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  FileText,
  FolderOpen,
  Loader2,
  RefreshCw,
  ScanText,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OperationHeader } from "@/components/app/operation-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { ToneBadge } from "@/components/app/status-badge";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { ACCEPTED_FILES, docTypeOf, READ_STATUS } from "@/lib/documents";
import { errorMessage, formatBytes } from "@/lib/format";
import { useJob } from "@/lib/use-job";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

export default function InsumosPage() {
  const router = useRouter();
  const { id, job, error, loading, reload, setData } = useJob();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación", href: `/operaciones/${id}` }, { label: "Insumos" }]);

  // Al terminar la lectura que se vio en curso, pasa sola a la revisión
  const sawReading = useRef(false);
  useEffect(() => {
    if (!job) return;
    if (job.status === "extrayendo") sawReading.current = true;
    else if (sawReading.current && job.status === "pendiente_revision") {
      toast.success("Datos leídos. Revisa y confirma cada uno.");
      router.replace(`/operaciones/${id}/revision`);
    }
  }, [job, id, router]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Abriendo la operación…" />;
  if (!job) return null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <OperationHeader job={job} current="insumos" />
      {job.status === "extrayendo" ? <ReadingProgress job={job} onChange={setData} /> : <InsumosEditor job={job} onChange={setData} onReload={reload} />}
    </div>
  );
}

function ReadingProgress({ job, onChange }: { job: Job; onChange: (j: Job) => void }) {
  const [stopping, setStopping] = useState(false);
  const steps = job.steps.filter((s) => s.id === "leer" || s.id === "analizar");
  const pct = Math.min(100, Math.round((job.progress / 50) * 100));
  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-heading text-lg font-semibold">
          <ScanText className="size-5 text-brand" aria-hidden /> Leyendo los datos de tus documentos
        </CardTitle>
        <CardDescription>Suele tomar menos de un minuto. Puedes quedarte aquí o volver más tarde: la revisión te espera.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <Progress value={pct} aria-label="Avance de la lectura" />
          <p className="text-right text-xs text-muted-foreground tabular-nums">{pct}%</p>
        </div>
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
              <span className={cn(s.status === "pendiente" && "text-muted-foreground")}>{s.label}</span>
              <span className="sr-only">
                {s.status === "hecho" ? "listo" : s.status === "en_curso" ? "en curso" : s.status === "error" ? "con error" : "pendiente"}
              </span>
            </li>
          ))}
          <li className="flex items-center gap-2 text-sm text-muted-foreground">
            <Circle className="size-4" aria-hidden /> Preparando tu revisión
          </li>
        </ol>
        <div className="flex justify-between gap-2 border-t pt-4">
          <Button asChild variant="ghost">
            <Link href="/inicio">Volver al inicio</Link>
          </Button>
          <Button
            variant="outline"
            disabled={stopping}
            onClick={async () => {
              setStopping(true);
              try {
                onChange(await api.cancel(job.id));
                toast("Lectura detenida. Tus archivos siguen aquí.");
              } catch (e) {
                toast.error(errorMessage(e));
              } finally {
                setStopping(false);
              }
            }}
          >
            {stopping ? "Deteniendo…" : "Detener la lectura"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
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
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-6">
        {job.status === "error_extraccion" ? (
          <Alert variant="destructive" className="border-danger/30 bg-danger-soft">
            <AlertTriangle aria-hidden />
            <AlertTitle>No pudimos leer los datos</AlertTitle>
            <AlertDescription>
              <p>{job.error ?? "Tus archivos están a salvo. Revisa que no estén dañados o protegidos con contraseña e inténtalo de nuevo."}</p>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => void startReading()} disabled={starting || !canEdit}>
                <RefreshCw aria-hidden /> Reintentar
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {canEdit ? (
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg font-semibold">Entregar insumos</CardTitle>
              <CardDescription>ODE, hoja resumen, resolución del subsidio, certificados y anexos. Puedes combinar ambos caminos.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="carpeta">
                <TabsList className="w-full sm:w-fit">
                  <TabsTrigger value="carpeta">
                    <FolderOpen aria-hidden /> Tomar de mi carpeta
                  </TabsTrigger>
                  <TabsTrigger value="subir">
                    <Upload aria-hidden /> Subir archivos
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="carpeta" className="pt-3">
                  <FolderPicker job={job} version={folderVersion} onImported={onChange} />
                </TabsContent>
                <TabsContent value="subir" className="pt-3">
                  <Uploader
                    job={job}
                    onUploaded={(j) => {
                      onChange(j);
                      setFolderVersion((v) => v + 1);
                    }}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="font-heading text-lg font-semibold">Insumos de la operación</CardTitle>
            <CardDescription>
              {job.files.length ? `${job.files.length} ${job.files.length === 1 ? "archivo" : "archivos"}. El tipo se confirma al leer los datos.` : "Aún no hay archivos."}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            {job.files.length ? (
              <ul className="divide-y">
                {job.files.map((f) => {
                  const { type, guessed } = docTypeOf(f, types);
                  const rs = READ_STATUS[f.readStatus];
                  return (
                    <li key={f.id} className="flex items-start gap-3 px-4 py-3">
                      <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <div className="min-w-0 flex-1 space-y-1">
                        <a href={api.fileUrl(job.id, f.id)} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium hover:underline">
                          {f.name}
                        </a>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span>{type ? type.name : "Tipo sin identificar"}</span>
                          {type && guessed ? <span>(según el nombre)</span> : null}
                          <span aria-hidden>·</span>
                          <ToneBadge tone={rs.tone}>{rs.label}</ToneBadge>
                          <span aria-hidden>·</span>
                          <span>{f.via === "folder" ? "De tu carpeta" : "Subido"}</span>
                          <span aria-hidden>·</span>
                          <span>{formatBytes(f.size)}</span>
                        </div>
                        {f.readError ? <p className="text-xs text-danger">{f.readError}</p> : null}
                      </div>
                      {canEdit ? <RemoveFileButton job={job} fileId={f.id} name={f.name} onRemoved={onChange} /> : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-4">
                <EmptyState icon={FileText} title="Sin insumos todavía" description="Toma los archivos de la carpeta del comprador o súbelos aquí. Lo mínimo es la ODE." />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <Card size="sm">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">Insumos esperados</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {types.map((t) => {
                const ok = present.has(t.id);
                return (
                  <li key={t.id} className="flex items-start gap-2">
                    {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <Circle className={cn("mt-0.5 size-4 shrink-0", t.required ? "text-warning" : "text-muted-foreground")} aria-hidden />}
                    <span>
                      {t.name}
                      {t.required ? <span className="ml-1 text-xs font-medium text-warning">obligatoria</span> : null}
                      {t.extract === false ? <span className="block text-xs text-muted-foreground">Se adjunta para protocolizar; no se lee.</span> : null}
                      <span className="sr-only">{ok ? "(entregado)" : "(falta)"}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
        {canEdit ? (
          <div className="space-y-2">
            <Button
              variant="brand"
              size="lg"
              className="h-11 w-full"
              disabled={!job.files.length || starting}
              onClick={() => (missingRequired.length ? setConfirmNoOde(true) : void startReading())}
            >
              {starting ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden /> Iniciando la lectura…
                </>
              ) : (
                <>
                  <ScanText aria-hidden /> {hasFields ? "Volver a leer los datos" : "Leer los datos"}
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground">
              {hasFields
                ? "Tus correcciones ya hechas se conservan al volver a leer."
                : "El sistema lee los datos y te los muestra para revisar. Todavía no se genera nada."}
            </p>
            {hasFields ? (
              <Button asChild variant="outline" className="w-full">
                <Link href={`/operaciones/${job.id}/revision`}>
                  Ir a la revisión <ArrowRight aria-hidden />
                </Link>
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" className="w-full" onClick={() => void onReload()}>
              <RefreshCw aria-hidden /> Actualizar
            </Button>
          </div>
        ) : null}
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
      size="icon-sm"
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
      {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
    </Button>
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
    <div className="space-y-3">
      <div className="rounded-lg border bg-muted/40 p-3 text-sm">
        <p className="flex items-center gap-2 font-medium">
          <FolderOpen className="size-4 text-muted-foreground" aria-hidden /> Carpeta del comprador
        </p>
        <p className="mt-1 font-mono text-xs break-all text-muted-foreground">{listing.data?.folder ?? "Sin carpeta"}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          Todo lo que dejes en esta carpeta aparece aquí para tomarlo sin volver a subirlo. Los archivos que subas en la app también quedan guardados en ella.
        </p>
      </div>
      {entries.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="La carpeta está vacía"
          description="Deja ahí la ODE, la hoja resumen y los demás insumos, o usa la pestaña Subir archivos."
          action={
            <Button variant="outline" size="sm" onClick={() => void listing.reload()}>
              <RefreshCw aria-hidden /> Buscar de nuevo
            </Button>
          }
        />
      ) : (
        <>
          <ul className="divide-y rounded-lg border">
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
                    <span className="block truncate">{e.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {e.alreadyAdded ? "Ya está en la operación" : !e.supported ? "Formato no soportado" : formatBytes(e.size)}
                    </span>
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
                <RefreshCw aria-hidden /> Buscar de nuevo
              </Button>
            </div>
            <Button onClick={() => void importSelected()} disabled={!selected.size || importing}>
              {importing ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {importing ? "Agregando…" : selected.size ? `Agregar ${selected.size} ${selected.size === 1 ? "archivo" : "archivos"}` : "Agregar archivos"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

interface UploadItem {
  key: string;
  name: string;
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
    const batch = list.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, name: f.name, pct: 0, state: "uploading" as const }));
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
    <div className="space-y-3">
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
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          dragging ? "border-brand bg-brand/5" : "border-border hover:bg-muted/50",
        )}
      >
        <Upload className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">Arrastra aquí la ODE, la hoja resumen y los demás insumos</p>
        <p className="text-xs text-muted-foreground">o haz clic para elegirlos · PDF, Word, Excel o imágenes · hasta 25 MB por archivo</p>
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
        <ul className="space-y-2" aria-live="polite">
          {items.map((it) => (
            <li key={it.key} className="rounded-lg border px-3 py-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{it.name}</span>
                <span className={cn("shrink-0 text-xs", it.state === "error" ? "text-danger" : it.state === "done" ? "text-success" : "text-muted-foreground")}>
                  {it.state === "uploading" ? `Subiendo ${it.pct}%` : it.state === "done" ? "Subido" : "No se subió"}
                </span>
              </div>
              {it.state === "uploading" ? <Progress value={it.pct} className="mt-1.5 h-1" aria-label={`Avance de ${it.name}`} /> : null}
              {it.message ? <p className="mt-1 text-xs text-danger">{it.message}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {busy ? <p className="text-xs text-muted-foreground" role="status">Subiendo archivos, no cierres esta página…</p> : null}
    </div>
  );
}
