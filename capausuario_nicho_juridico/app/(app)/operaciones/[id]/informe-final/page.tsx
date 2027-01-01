"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import Link from "next/link";
import { DOCUMENTO_SIN_GENERAR, api, type Job } from "@capabase/core/client";
import { AlertCircle, CheckCircle2, ExternalLink, FileCheck2, FileText, History, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { InformeDownloads } from "@/components/app/informe-downloads";
import { OperationHeader } from "@/components/app/operation-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { FieldRow, sinClaves } from "@/components/review/field-row";
import { SourceViewer } from "@/components/review/source-viewer";
import { useSession } from "@/components/session-provider";
import { toEditable, toSubmit, type PackField } from "@/lib/field-values";
import { errorMessage, formatDateTime } from "@/lib/format";
import { camposDelCierre, enlaceSeguro, estadoInformeFinal, pendientesDelCierre, puedeGenerarInforme } from "@/lib/informe-final";
import { useJob } from "@/lib/use-job";

/** Campos de la carátula: se anotan en su propia tarjeta, no en «Datos del informe» */
const CARATULA = "conservador.caratula";
const ENLACE = "conservador.enlaceSeguimiento";
/** Estados del cierre con los papeles ya leídos; «generando» deja los datos a la vista con el botón en «Generando…» */
const LEIDO = ["pendiente_revision", "generando", "generada", "error_generacion"];

/**
 * #66 RF-71: el informe final dentro de la misma operación de la escritura. La persona anota la carátula del Conservador,
 * sube sus papeles, revisa los datos que se leyeron, mira el cotejo y genera el definitivo, que reemplaza al borrador en
 * la carpeta. Nada sale de la app desde aquí (RN-11).
 */
export default function InformeFinalPage() {
  const { id, job, error, loading, reload, setData } = useJob();
  const { pack } = useSession();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación", href: `/operaciones/${id}` }, { label: "Informe final" }]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Abriendo la operación…" />;
  if (!job) return null;

  const tieneCierre = camposDelCierre(pack, job.templateId).length > 0;
  const generada = job.outputs.some((o) => o.templateId === job.templateId) && (job.status === "generada" || !!job.closing);
  return (
    <div className="space-y-8">
      <OperationHeader job={job} current="informe-final" eyebrow="Informe final" onJobChange={setData} />
      {!tieneCierre || !generada ? (
        <EmptyState
          icon={FileCheck2}
          title="Aún no hay informe final"
          description="Primero aprueba los datos y genera la escritura."
          action={
            <Button asChild variant="brand">
              <Link href={`/operaciones/${id}/revision`}>Ir a la revisión</Link>
            </Button>
          }
        />
      ) : (
        <Cierre job={job} onJob={setData} />
      )}
    </div>
  );
}

/** Guarda un cambio de datos por la cola; un error sale como aviso */
type Encolar = (fn: () => Promise<Job>) => Promise<Job>;
/** El error del último guardado de cada dato (#93), por clave */
type SaveErrors = Record<string, string>;

function Cierre({ job, onJob }: { job: Job; onJob: (j: Job) => void }) {
  const leido = !!job.closing && LEIDO.includes(job.closing.status);
  // los guardados de «Datos del informe» van en fila (las respuestas llegan en orden) y, mientras haya alguno en vuelo,
  // «Generar informe final» espera (Regla D, como la revisión)
  const [saving, setSaving] = useState(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const encolar = useCallback<Encolar>(
    (fn) => {
      setSaving((n) => n + 1);
      const p = queue.current.then(async () => {
        const j = await fn();
        onJob(j);
        return j;
      });
      queue.current = p.catch(() => undefined).finally(() => setSaving((n) => n - 1));
      return p;
    },
    [onJob],
  );
  // #93: los guardados rechazados de «Datos del informe»; mientras haya alguno, «Generar informe final» espera (ADR-010)
  const [saveErrors, setSaveErrors] = useState<SaveErrors>({});
  const sinGuardar = Object.keys(saveErrors).length > 0;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <div className="flex min-w-0 flex-col gap-6">
        <Papeles job={job} onJob={onJob} />
        {leido ? <DatosDelInforme job={job} encolar={encolar} saving={saving} saveErrors={saveErrors} setSaveErrors={setSaveErrors} /> : null}
        {leido ? <Cotejo job={job} /> : null}
        {leido ? <Generar job={job} onJob={onJob} saving={saving} sinGuardar={sinGuardar} /> : null}
      </div>
      <aside className="flex min-w-0 flex-col gap-6">
        <Caratula job={job} onJob={onJob} />
        <Definitivo job={job} />
      </aside>
    </div>
  );
}

/** Carátula del Conservador y su enlace de seguimiento: los anota la persona; guardar la carátula mueve la etapa */
function Caratula({ job, onJob }: { job: Job; onJob: (j: Job) => void }) {
  const { canEdit } = useSession();
  const guardado = { caratula: job.fields[CARATULA]?.value ?? "", enlace: job.fields[ENLACE]?.value ?? "" };
  const [caratula, setCaratula] = useState(guardado.caratula);
  const [enlace, setEnlace] = useState(guardado.enlace);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const errorEnlace = job.closing?.issues.find((i) => i.field === ENLACE)?.message;

  async function guardar() {
    setSaving(true);
    setErr(null);
    try {
      onJob(await api.reviewFields(job.id, { [CARATULA]: { value: caratula.trim() || null }, [ENLACE]: { value: enlace.trim() || null } }));
      toast.success("Carátula guardada.");
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle className="text-base font-bold text-primary">Carátula del Conservador</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-5 pt-2">
        {canEdit ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void guardar();
            }}
          >
            <div className="flex flex-col gap-1">
              <Label htmlFor="caratula-numero">Número de carátula</Label>
              <Input id="caratula-numero" className="h-11 sm:h-8" value={caratula} onChange={(e) => setCaratula(e.target.value)} disabled={saving} />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="caratula-enlace">Enlace de seguimiento</Label>
              <Input id="caratula-enlace" className="h-11 sm:h-8" type="url" inputMode="url" value={enlace} onChange={(e) => setEnlace(e.target.value)} disabled={saving} aria-invalid={!!errorEnlace || undefined} />
              {errorEnlace ? <p className="text-xs text-danger">{errorEnlace}</p> : null}
            </div>
            {err ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden />
                <AlertDescription>{err}</AlertDescription>
              </Alert>
            ) : null}
            <Button type="submit" variant="outline" className="h-11 w-full sm:w-fit" disabled={saving}>
              {saving ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
              {saving ? "Guardando…" : "Guardar carátula"}
            </Button>
          </form>
        ) : (
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Número de carátula</dt>
              <dd className="font-semibold break-words text-primary">{guardado.caratula || "______"}</dd>
            </div>
          </dl>
        )}
        {enlaceSeguro(guardado.enlace) ? (
          <a href={guardado.enlace} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-link hover:underline sm:min-h-0">
            <ExternalLink className="size-4" aria-hidden /> Abrir seguimiento
          </a>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** Papeles del Conservador: se suben uno por uno y se leen en la misma operación */
function Papeles({ job, onJob }: { job: Job; onJob: (j: Job) => void }) {
  const { canEdit } = useSession();
  const [uploading, setUploading] = useState(false);
  const [rechazados, setRechazados] = useState<Array<{ name: string; reason: string }>>([]);
  const [reading, setReading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const papeles = job.files.filter((f) => f.closing);
  const extrayendo = job.closing?.status === "extrayendo";
  const generando = job.closing?.status === "generando";

  async function subir(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setErr(null);
    setRechazados([]);
    const fuera: Array<{ name: string; reason: string }> = [];
    try {
      for (const f of Array.from(files)) {
        const r = await api.uploadClosingFile(job.id, f);
        fuera.push(...r.rejected);
        onJob(r.job);
      }
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setRechazados(fuera);
      setUploading(false);
    }
  }

  async function leer() {
    setReading(true);
    setErr(null);
    try {
      onJob(await api.processClosing(job.id));
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setReading(false);
    }
  }

  return (
    <Card className="py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle className="text-base font-bold text-primary">Papeles del Conservador</CardTitle>
        <p className="text-sm text-muted-foreground">Sube el certificado o la copia de inscripción. Los datos de la escritura ya están aprobados: no hace falta volver a subir la ODE.</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-5 pt-2">
        {papeles.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {papeles.map((f) => (
              <li key={f.id} className="flex min-w-0 items-center gap-2">
                <FileText className="size-4 shrink-0 text-link" aria-hidden />
                <span className="break-all">{f.name}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {canEdit ? (
          <div className="flex flex-col gap-1">
            <Label htmlFor="papeles-conservador">Elegir papeles del Conservador</Label>
            <Input
              id="papeles-conservador"
              className="h-11 sm:h-8"
              type="file"
              multiple
              disabled={uploading || extrayendo || generando}
              onChange={(e) => {
                const files = e.target.files;
                void subir(files).finally(() => {
                  e.target.value = "";
                });
              }}
            />
            {uploading ? (
              <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden /> Subiendo…
              </p>
            ) : null}
          </div>
        ) : null}
        {rechazados.length ? (
          <ul role="alert" className="flex flex-col gap-1 text-xs text-danger">
            {rechazados.map((r) => (
              <li key={r.name} className="break-words">
                {r.name}: {r.reason}
              </li>
            ))}
          </ul>
        ) : null}
        {extrayendo ? (
          <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Leyendo los papeles del Conservador…
          </p>
        ) : null}
        {job.closing?.status === "error_extraccion" && job.closing.error ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription>{job.closing.error}</AlertDescription>
          </Alert>
        ) : null}
        {err ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription>{err}</AlertDescription>
          </Alert>
        ) : null}
        {canEdit && papeles.length ? (
          <Button variant="brand" className="h-11 w-full sm:w-fit" onClick={() => void leer()} disabled={reading || uploading || extrayendo || generando}>
            {reading ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
            {reading ? "Leyendo…" : "Leer papeles"}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** Datos propios del informe leídos de los papeles: se revisan y confirman como en la revisión */
function DatosDelInforme({
  job,
  encolar,
  saving,
  saveErrors,
  setSaveErrors,
}: {
  job: Job;
  encolar: Encolar;
  saving: number;
  /** #93: el error del último guardado de cada dato, que la fila muestra junto a su borrador (vive en `Cierre`) */
  saveErrors: SaveErrors;
  setSaveErrors: Dispatch<SetStateAction<SaveErrors>>;
}) {
  const { pack, canEdit } = useSession();
  const [editing, setEditing] = useState<Record<string, string>>({});
  // la fuente de un dato leído se abre al lado, como en la revisión
  const [fuente, setFuente] = useState<{ key: string; fileId?: string } | null>(null);
  const claves = camposDelCierre(pack, job.templateId).filter((k) => k !== CARATULA && k !== ENLACE);
  const campos = claves.map((k) => pack.fields.find((f) => f.key === k)).filter((f): f is PackField => !!f);
  const issues = job.closing?.issues ?? [];
  const errores = issues.filter((i) => i.level === "error");
  const readOnly = !canEdit || job.closing?.status === "generando";
  // los borradores viven aquí y los errores en `Cierre`: al desmontar la tarjeta se van juntos
  useEffect(() => () => setSaveErrors({}), [setSaveErrors]);

  const draftOf = (f: PackField) => editing[f.key] ?? toEditable(f, job.fields[f.key]?.value);
  const clearDraft = (key: string) => {
    setEditing((e) => sinClaves(e, [key]));
    setSaveErrors((e) => sinClaves(e, [key]));
  };

  /** Como en la revisión (#93): `after` corre solo si se guardó; con un error, el borrador queda y el mensaje va en la fila */
  function save(changes: Record<string, { value?: string | null; confirmed?: boolean }>, after?: () => void) {
    const keys = Object.keys(changes);
    setSaveErrors((e) => sinClaves(e, keys));
    void encolar(() => api.reviewFields(job.id, changes))
      .then(() => after?.())
      .catch((e) => {
        const message = errorMessage(e, "No pudimos guardar el cambio. Inténtalo de nuevo.");
        setSaveErrors((prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, message])) }));
      });
  }

  const fuenteState = fuente ? job.fields[fuente.key] : undefined;
  const fuenteLabel = fuente ? campos.find((f) => f.key === fuente.key)?.label : undefined;

  function commit(f: PackField) {
    const draft = editing[f.key];
    if (draft === undefined) return;
    if (draft === toEditable(f, job.fields[f.key]?.value)) return clearDraft(f.key);
    save({ [f.key]: { value: toSubmit(f, draft) } }, () => clearDraft(f.key));
  }

  function pick(f: PackField, value: string) {
    if (value === (job.fields[f.key]?.value ?? "")) return clearDraft(f.key);
    setEditing((e) => ({ ...e, [f.key]: value }));
    save({ [f.key]: { value } }, () => clearDraft(f.key));
  }

  return (
    <Card className="py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle className="text-base font-bold text-primary">Datos del informe</CardTitle>
        <p className="text-sm text-muted-foreground">Revisa lo que se leyó de los papeles del Conservador y completa lo que falte.</p>
        {canEdit ? (
          <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {saving > 0 ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
            {saving > 0 ? "Guardando…" : Object.keys(saveErrors).length ? null : "Cambios guardados"}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-5 pt-2">
        {errores.length ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription>
              <ul className="list-disc space-y-1 pl-4">
                {errores.map((i, n) => (
                  <li key={`${i.field ?? ""}-${n}`}>{i.message}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}
        {campos.map((f) => (
          <FieldRow
            key={f.key}
            field={f}
            state={job.fields[f.key]}
            draft={draftOf(f)}
            issues={issues.filter((i) => i.field === f.key)}
            readOnly={readOnly}
            active={false}
            onDraft={(v) => setEditing((e) => ({ ...e, [f.key]: v }))}
            onCommit={() => commit(f)}
            onPick={(v) => pick(f, v)}
            onConfirm={(c) => save({ [f.key]: { confirmed: c } })}
            onFocus={() => undefined}
            onShowSource={() => setFuente({ key: f.key, fileId: job.fields[f.key]?.sourceFileId })}
            saveError={saveErrors[f.key]}
          />
        ))}
      </CardContent>
      <Sheet open={!!fuente} onOpenChange={(open) => {
          if (!open) setFuente(null);
        }}>
        <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
          <SheetHeader className="border-b">
            <SheetTitle>Documentos de la operación</SheetTitle>
            <SheetDescription>Compara cada dato con su documento fuente.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden p-3">
            {fuente ? (
              <SourceViewer
                job={job}
                fileId={fuente.fileId}
                onFileChange={(fileId) => setFuente((cur) => (cur ? { ...cur, fileId } : cur))}
                quote={fuenteState?.sourceFileId === fuente.fileId ? fuenteState?.quote : undefined}
                page={fuenteState?.sourceFileId === fuente.fileId ? fuenteState?.page : undefined}
                fieldLabel={fuenteLabel}
                className="h-full"
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </Card>
  );
}

/** Resumen del cotejo de cada papel contra la escritura; el detalle está en la pantalla del cotejo */
function Cotejo({ job }: { job: Job }) {
  const nombres = new Set(job.files.filter((f) => f.closing).map((f) => f.name));
  const cotejos = job.comparisons.filter((c) => nombres.has(c.fileName));
  if (!cotejos.length) return null;
  return (
    <Card className="py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle className="text-base font-bold text-primary">Cotejo con la escritura</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-5 pt-2">
        <ul className="flex flex-col gap-2 text-sm">
          {[...cotejos].reverse().map((c) => {
            const diferencias = c.items.filter((i) => i.status !== "match").length;
            return (
              <li key={c.id} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                {c.allMatch ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden /> : <XCircle className="size-4 shrink-0 text-danger" aria-hidden />}
                <span className="min-w-0 break-all">{c.fileName}</span>
                <span className="text-muted-foreground">· {c.allMatch ? "Todo calza" : `${diferencias} diferencias`}</span>
              </li>
            );
          })}
        </ul>
        <Button asChild variant="ghost" size="sm" className="h-11 w-fit text-link hover:text-link sm:h-8">
          <Link href={`/operaciones/${job.id}/visto-bueno`}>Ver el cotejo</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

/** Generar el definitivo: solo con todo confirmado y sin errores; nada se envía fuera de la app */
function Generar({ job, onJob, saving, sinGuardar }: { job: Job; onJob: (j: Job) => void; saving: number; sinGuardar: boolean }) {
  const { pack, canEdit } = useSession();
  const [approving, setApproving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pendientes = pendientesDelCierre(pack, job);
  const generando = job.closing?.status === "generando";
  // #93: un guardado rechazado deja el borrador en el campo y el valor anterior en el trabajo: no se genera con él
  const habilitado = puedeGenerarInforme(job) && !pendientes.length && !sinGuardar;
  if (!canEdit) return null;

  async function generar() {
    setApproving(true);
    setErr(null);
    try {
      onJob(await api.approveClosing(job.id));
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setApproving(false);
    }
  }

  return (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-3 p-5">
        {job.status !== "generada" ? (
          // el documento principal volvió a revisión: el núcleo responde este mismo 409 al generar
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>{DOCUMENTO_SIN_GENERAR}</span>
            <Link href={`/operaciones/${job.id}/revision`} className="inline-flex min-h-11 items-center font-medium text-link hover:underline sm:min-h-0">
              Ir a la revisión
            </Link>
          </p>
        ) : null}
        {pendientes.length ? <p className="text-sm text-muted-foreground">Falta confirmar: {pendientes.join(", ")}</p> : null}
        {job.closing?.status === "error_generacion" && job.closing.error ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription>{job.closing.error}</AlertDescription>
          </Alert>
        ) : null}
        {err ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription>{err}</AlertDescription>
          </Alert>
        ) : null}
        <Button variant="brand" className="h-11 w-full sm:w-fit" onClick={() => void generar()} disabled={!habilitado || approving || generando || saving > 0}>
          {approving || generando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : <FileCheck2 data-icon="inline-start" aria-hidden />}
          {approving || generando ? "Generando…" : "Generar informe final"}
        </Button>
      </CardContent>
    </Card>
  );
}

/** El definitivo con sus descargas y el historial de borrador y definitivos (lista apilada, sin tabla) */
function Definitivo({ job }: { job: Job }) {
  const estado = estadoInformeFinal(job);
  return (
    <>
      {estado.definitivo ? (
        <Card className="py-0">
          <CardHeader className="p-5 pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
              <FileCheck2 className="size-4 text-link" aria-hidden /> Informe final definitivo
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Versión {estado.definitivo.version} · {formatDateTime(estado.definitivo.createdAt)}
            </p>
          </CardHeader>
          <CardContent className="p-5 pt-2">
            <InformeDownloads job={job} out={estado.definitivo} />
          </CardContent>
        </Card>
      ) : null}
      {estado.historial.length ? (
        <Card className="py-0">
          <CardHeader className="p-5 pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
              <History className="size-4 text-link" aria-hidden /> Historial
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-2">
            <ul className="flex flex-col gap-3">
              {estado.historial.map((h) => (
                <li key={h.salida.id} className="flex min-w-0 flex-col gap-1.5 rounded-md border border-border p-3">
                  <span className="text-sm font-semibold text-primary">{h.rotulo}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(h.salida.createdAt)}</span>
                  <span className="flex flex-wrap gap-2">
                    <a href={api.outputUrl(job.id, h.salida.id, "docx")} download aria-label={`Descargar Word: ${h.rotulo}`} className="inline-flex min-h-11 items-center text-sm font-medium text-link hover:underline sm:min-h-0">
                      Word
                    </a>
                    <a href={api.outputUrl(job.id, h.salida.id, "pdf")} download aria-label={`Descargar PDF: ${h.rotulo}`} className="inline-flex min-h-11 items-center text-sm font-medium text-link hover:underline sm:min-h-0">
                      PDF
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
