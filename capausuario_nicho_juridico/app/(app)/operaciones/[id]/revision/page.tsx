"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isFieldActive } from "@capabase/core";
import { ApiError, BORRADOR_SIN_REVISAR, api, type Job } from "@capabase/core/client";
import { AlertCircle, AlertTriangle, ArrowDown, CheckCircle2, FileText, Gavel, Loader2, PanelRightOpen, ScanText, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { BottomBar } from "@/components/app/bottom-bar";
import { DocumentPreview } from "@/components/app/document-preview";
import { OperationHeader, outputNoun } from "@/components/app/operation-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { CrossChecks } from "@/components/review/cross-checks";
import { EquivalenceProposals } from "@/components/review/equivalence-proposals";
import { FieldRow, comoLeido, sinClaves } from "@/components/review/field-row";
import { SourceViewer } from "@/components/review/source-viewer";
import { useSession } from "@/components/session-provider";
import { currentValues, toEditable, toSubmit, type PackField } from "@/lib/field-values";
import { errorMessage } from "@/lib/format";
import { ordenarPorNivel } from "@/lib/nivel-lectura";
import { separarPorMatriz } from "@/lib/revision-grupos";
import { useJob } from "@/lib/use-job";
import { useMediaQuery } from "@/lib/use-media-query";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

const EDITABLE: Job["status"][] = ["pendiente_revision", "aprobada", "generada", "error_generacion"];

export default function RevisionPage() {
  const { id, job, error, loading, reload, setData } = useJob();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación", href: `/operaciones/${id}` }, { label: "Revisión de datos" }]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Preparando los datos para tu revisión…" />;
  if (!job) return null;

  const noun = outputNoun(job);
  const hasFields = Object.keys(job.fields).length > 0;
  if (!EDITABLE.includes(job.status) || !hasFields) {
    return (
      <div className="space-y-8">
        <OperationHeader job={job} current="revision" />
        {job.status === "extrayendo" ? (
          <EmptyState
            icon={ScanText}
            title="Estamos leyendo los datos"
            description="En cuanto termine la lectura podrás revisarlos aquí."
            action={
              <Button asChild variant="outline">
                <Link href={`/operaciones/${id}/insumos`}>Ver el avance</Link>
              </Button>
            }
          />
        ) : job.status === "generando" ? (
          <EmptyState
            icon={Loader2}
            title={`Generando ${noun.article} ${noun.singular}`}
            description="Aprobaste los datos y el documento se está armando con tu plantilla fija."
            action={
              <Button asChild variant="outline">
                <Link href={`/operaciones/${id}`}>Ver el avance</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={FileText}
            title="Primero hay que leer los datos"
            description="Entrega los insumos y usa Leer los datos. Después revisarás cada dato aquí, con el documento al lado."
            action={
              <Button asChild variant="brand">
                <Link href={`/operaciones/${id}/insumos`}>Ir a los insumos</Link>
              </Button>
            }
          />
        )}
      </div>
    );
  }
  return <Review job={job} setJob={setData} />;
}

/**
 * La vista previa de la noche (#67 RF-80): las hojas con la marca «Borrador sin revisar» en cada una (las marcas del núcleo
 * en los saltos de página se quitan: la pinta cada hoja). Sin enlaces de descarga. Si ya no existe (404), no se muestra
 */
function VistaPreviaNoche({ jobId, version }: { jobId: string; version: string }) {
  const previa = useResource(() => api.nightPreview(jobId), [jobId, version]);
  if (previa.error) {
    if (previa.error instanceof ApiError && previa.error.status === 404) return null;
    return <ErrorState error={previa.error} onRetry={() => void previa.reload()} />;
  }
  if (!previa.data) return null;
  const blocks = previa.data.filter((b) => !(b.type === "notice" && b.text === BORRADOR_SIN_REVISAR));
  return (
    // alto acotado con desplazamiento propio: los avisos y los datos por confirmar quedan a la vista aunque tenga varias hojas
    <section
      aria-label={BORRADOR_SIN_REVISAR}
      tabIndex={0}
      className="max-h-[60svh] overflow-y-auto rounded-xl border outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <DocumentPreview blocks={blocks} label={BORRADOR_SIN_REVISAR} marca={BORRADOR_SIN_REVISAR} />
    </section>
  );
}

function Review({ job, setJob }: { job: Job; setJob: (j: Job) => void }) {
  const router = useRouter();
  const { pack, canEdit } = useSession();
  const isDesktop = useMediaQuery("(min-width: 1280px)");
  const template = pack.templates.find((t) => t.id === job.templateId);
  const noun = outputNoun(job);
  const fields = useMemo<PackField[]>(() => {
    const keys = template?.fields;
    return keys?.length ? (keys.map((k) => pack.fields.find((f) => f.key === k)).filter(Boolean) as PackField[]) : pack.fields;
  }, [pack.fields, template]);

  const [editing, setEditing] = useState<Record<string, string>>({});
  // #93: el error del último guardado de cada dato, que la fila muestra junto a su borrador
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});
  // Los mismos errores fuera del render: `approve` los lee tras esperar la cola de guardados
  const saveErrorsRef = useRef<Record<string, string>>({});
  const updateSaveErrors = useCallback((fn: (e: Record<string, string>) => Record<string, string>) => {
    saveErrorsRef.current = fn(saveErrorsRef.current);
    setSaveErrors(saveErrorsRef.current);
  }, []);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [viewerFile, setViewerFile] = useState<string | undefined>(job.files.find((f) => f.readStatus === "leido")?.id ?? job.files[0]?.id);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [onlyPending, setOnlyPending] = useState(false);
  const [saving, setSaving] = useState(0);
  const [approving, setApproving] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  // #67 RF-82: cuántas correcciones de valor tiene el trabajo; sube con todo guardado de un valor (también «Usar este
  // valor» de los cruces) y, al cambiar, se vuelven a leer las propuestas de equivalencia
  const correcciones = Object.values(job.fields).reduce((n, f) => n + (f.history?.length ?? 0), 0);

  // Primero los datos de nivel más bajo (RF-65): así salen los grupos, sus datos y «Siguiente pendiente». El orden se fija
  // al abrir la revisión: un dato corregido pierde su nivel, pero su fila no salta bajo el cursor. Uno con la equivalencia
  // de la empresa (#67 RF-82) sigue siendo leído: conserva su nivel
  const [orden] = useState(() =>
    ordenarPorNivel(fields, { ...job, fields: Object.fromEntries(Object.entries(job.fields).map(([k, f]) => [k, comoLeido(f)])) }).map((f) => f.key),
  );
  const values = currentValues(job);
  const posicion = (key: string) => {
    const i = orden.indexOf(key);
    return i < 0 ? orden.length : i;
  };
  const activeFields = fields.filter((f) => isFieldActive(f, values)).sort((a, b) => posicion(a.key) - posicion(b.key));
  const pendingKeys = activeFields.filter((f) => job.fields[f.key]?.requiresConfirmation && !job.fields[f.key]?.confirmed).map((f) => f.key);
  const errorIssues = job.issues.filter((i) => i.level === "error");
  const warningIssues = job.issues.filter((i) => i.level !== "error");
  const readOnly = !canEdit;

  // tarea #95: lo que la matriz vigente no usa sale de sus grupos y va aparte, con la misma fila editable
  const { grupos, fueraDeMatriz } = separarPorMatriz(activeFields, job.unusedFields);
  const secciones: Array<{ id: string; title: string; list: PackField[] }> = [
    ...grupos.map(([g, list]) => ({ id: g, title: g, list })),
    ...(fueraDeMatriz.length ? [{ id: "fuera-de-matriz", title: "Tu matriz no usa estos datos", list: fueraDeMatriz }] : []),
  ];

  /** Encola un guardado para que las respuestas lleguen en orden; la promesa devuelta falla si falla el guardado */
  const encolar = useCallback(
    (fn: () => Promise<Job>) => {
      setSaving((n) => n + 1);
      setApproveError(null);
      const p = queue.current.then(async () => {
        const j = await fn();
        setJob(j);
        return j;
      });
      queue.current = p.catch(() => undefined).finally(() => setSaving((n) => n - 1));
      return p;
    },
    [setJob],
  );

  /**
   * Guarda cambios de datos por la cola; `after` corre solo si se guardó. Con un error (#93), el borrador queda en el
   * campo y el mensaje en la fila de cada dato de la petición
   */
  const save = useCallback(
    (changes: Record<string, { value?: string | null; confirmed?: boolean }>, after?: () => void) => {
      const keys = Object.keys(changes);
      updateSaveErrors((e) => sinClaves(e, keys));
      // el error se anota dentro de la cola: quien la espera (`approve`) ya lo ve
      void encolar(() =>
        api.reviewFields(job.id, changes).catch((e: unknown) => {
          const message = errorMessage(e, "No pudimos guardar el cambio. Inténtalo de nuevo.");
          updateSaveErrors((prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, message])) }));
          throw e;
        }),
      )
        .then(() => after?.())
        .catch(() => undefined);
    },
    [encolar, job.id, updateSaveErrors],
  );

  const draftOf = (f: PackField) => editing[f.key] ?? toEditable(f, job.fields[f.key]?.value);
  const clearDraft = (key: string) => {
    setEditing((e) => sinClaves(e, [key]));
    updateSaveErrors((e) => sinClaves(e, [key]));
  };
  // solo los campos activos: un dato que se apagó no tiene fila donde corregirlo; su error vuelve si se reactiva
  const sinGuardar = activeFields.filter((f) => saveErrors[f.key]).length;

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

  function focusField(key: string) {
    const row = document.getElementById(`row-${key}`);
    if (!row) {
      if (onlyPending) setOnlyPending(false);
      window.setTimeout(() => focusField(key), 50);
      return;
    }
    row.scrollIntoView({ block: "center", behavior: "smooth" });
    const input = document.getElementById(`field-${key}`) as HTMLElement | null;
    window.setTimeout(() => input?.focus({ preventScroll: true }), 250);
    setActiveKey(key);
  }

  function showSource(key: string) {
    const st = job.fields[key];
    setActiveKey(key);
    if (st?.sourceFileId) setViewerFile(st.sourceFileId);
    if (!isDesktop) setSheetOpen(true);
  }

  function onFocusField(key: string) {
    setActiveKey(key);
    const st = job.fields[key];
    if (st?.sourceFileId) setViewerFile(st.sourceFileId);
  }

  async function approve() {
    setApproving(true);
    setApproveError(null);
    try {
      await queue.current;
      // un guardado rechazado: el campo muestra el borrador y se generaría con el valor anterior (ADR-010)
      if (activeFields.some((f) => saveErrorsRef.current[f.key])) return setApproving(false);
      await api.approve(job.id);
      toast.success(`Datos aprobados. Generando ${noun.article} ${noun.singular} con tu plantilla fija.`);
      router.push(`/operaciones/${job.id}`);
    } catch (e) {
      setApproveError(errorMessage(e));
      setApproving(false);
    }
  }

  const activeState = activeKey ? job.fields[activeKey] : undefined;
  const activeLabel = activeKey ? fields.find((f) => f.key === activeKey)?.label : undefined;
  const viewer = (
    <SourceViewer
      job={job}
      fileId={viewerFile}
      onFileChange={setViewerFile}
      quote={activeState?.sourceFileId === viewerFile ? activeState?.quote : undefined}
      page={activeState?.sourceFileId === viewerFile ? activeState?.page : undefined}
      fieldLabel={activeLabel}
      className="h-full"
    />
  );
  const latest = job.outputs.filter((o) => o.templateId === job.templateId).at(-1);
  const blocked = pendingKeys.length > 0 || errorIssues.length > 0 || sinGuardar > 0;
  const errorCount = errorIssues.length + sinGuardar;

  return (
    <div>
      <OperationHeader
        job={job}
        current="revision"
        actions={
          !isDesktop ? (
            <Button variant="outline" onClick={() => setSheetOpen(true)}>
              <PanelRightOpen data-icon="inline-start" aria-hidden /> Ver documentos
            </Button>
          ) : null
        }
      />

      <div className="mt-8 space-y-5">
        {job.status === "generada" && latest ? (
          <Alert className="border-border bg-card">
            <ShieldCheck className="text-link" aria-hidden />
            <AlertTitle>Esta operación ya tiene {noun.singular} (versión {latest.version})</AlertTitle>
            <AlertDescription>Si corriges un dato, la operación vuelve a revisión y tendrás que aprobar de nuevo para generar una versión nueva. La versión anterior se conserva.</AlertDescription>
          </Alert>
        ) : null}
        {job.status === "error_generacion" ? (
          <Alert variant="destructive" className="border-danger/30 bg-danger-soft">
            <AlertCircle aria-hidden />
            <AlertTitle>No pudimos generar {noun.article} {noun.singular}. Tus datos están a salvo</AlertTitle>
            <AlertDescription>{job.error ?? "Revisa y vuelve a aprobar."}</AlertDescription>
          </Alert>
        ) : null}
        {job.outputs.length > 0 && job.status === "pendiente_revision" ? (
          <Alert className="border-warning/40 bg-warning-soft">
            <AlertTriangle className="text-warning" aria-hidden />
            <AlertTitle>Corregiste datos después de generar</AlertTitle>
            <AlertDescription>Cuando termines, aprueba de nuevo para generar una nueva versión.</AlertDescription>
          </Alert>
        ) : null}

        {/* #67 RF-80: lo que dejó la noche, marcado en cada hoja; no se descarga ni llega a la carpeta (RN-11) */}
        {job.vistaPrevia ? <VistaPreviaNoche jobId={job.id} version={job.vistaPrevia.id} /> : null}

        {job.issues.length ? (
          <section aria-label="Avisos de la revisión" className="space-y-2 rounded-xl border border-border bg-card p-4">
            <p className="text-sm font-semibold text-primary">
              Avisos de los cruces de datos
              <span className="ml-2 text-xs font-normal text-muted-foreground">Haz clic en un aviso para ir al dato.</span>
            </p>
            <ul className="space-y-1.5">
              {[...errorIssues, ...warningIssues].map((i, n) => (
                <li key={n}>
                  <button
                    type="button"
                    disabled={!i.field}
                    onClick={() => i.field && focusField(i.field)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-md px-2.5 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                      i.level === "error" ? "bg-danger-soft text-danger hover:bg-danger-soft/70" : "bg-warning-soft text-warning hover:bg-warning-soft/70",
                    )}
                  >
                    {i.level === "error" ? <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />}
                    <span className="min-w-0 wrap-anywhere">
                      <span className="sr-only">{i.level === "error" ? "Error: " : "Advertencia: "}</span>
                      {i.message}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
          <div className="min-w-0 space-y-7">
            <CrossChecks job={job} fields={fields} canEdit={canEdit} encolar={encolar} />
            {/* #67 RF-82: las correcciones repetidas que se pueden guardar como equivalencia de la empresa */}
            <EquivalenceProposals version={correcciones} />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2">
              <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                <Gavel className="mr-1.5 inline size-3.5 align-[-2px] text-gold-ink" aria-hidden />
                Los datos con <span className="font-semibold text-gold-ink">Criterio profesional</span> siempre exigen tu confirmación.
              </p>
              <div className="flex items-center gap-2">
                <Switch id="only-pending" checked={onlyPending} onCheckedChange={setOnlyPending} />
                <Label htmlFor="only-pending" className="text-xs">
                  Solo lo pendiente
                </Label>
              </div>
            </div>

            {secciones.map(({ id: group, title, list }) => {
              const shown = onlyPending ? list.filter((f) => pendingKeys.includes(f.key) || job.issues.some((i) => i.field === f.key && i.level === "error") || !!saveErrors[f.key]) : list;
              if (!shown.length) return null;
              const groupPending = list.filter((f) => pendingKeys.includes(f.key)).length;
              return (
                <section key={group} aria-labelledby={`grp-${group}`} className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2">
                    <h2 id={`grp-${group}`} className="text-lg font-bold text-primary">
                      {title}
                    </h2>
                    {groupPending ? (
                      <span className="text-xs font-semibold text-warning">{groupPending} por confirmar</span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="size-3.5" aria-hidden /> Al día
                      </span>
                    )}
                  </div>
                  <div className="space-y-3">
                    {shown.map((f) => (
                      <FieldRow
                        key={f.key}
                        field={group === "fuera-de-matriz" ? { ...f, required: false } : f}
                        state={job.fields[f.key]}
                        draft={draftOf(f)}
                        issues={job.issues.filter((i) => i.field === f.key)}
                        readOnly={readOnly}
                        active={activeKey === f.key}
                        onDraft={(v) => setEditing((e) => ({ ...e, [f.key]: v }))}
                        onCommit={() => commit(f)}
                        onPick={(v) => pick(f, v)}
                        onConfirm={(c) => save({ [f.key]: { confirmed: c } })}
                        onFocus={() => onFocusField(f.key)}
                        onShowSource={() => showSource(f.key)}
                        saveError={saveErrors[f.key]}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
            {onlyPending && !pendingKeys.length && !errorIssues.length && !sinGuardar ? (
              <EmptyState icon={CheckCircle2} title="No queda nada pendiente" description="Todos los datos están confirmados y no hay errores. Ya puedes aprobar." />
            ) : null}
          </div>

          {isDesktop ? <aside className="sticky top-24 h-[calc(100svh-9rem)] self-start">{viewer}</aside> : null}
        </div>
      </div>

      {!isDesktop ? (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
            <SheetHeader className="border-b">
              <SheetTitle>Documentos de la operación</SheetTitle>
              <SheetDescription>Compara cada dato con su documento fuente.</SheetDescription>
            </SheetHeader>
            <div className="min-h-0 min-w-0 flex-1 overflow-hidden p-3">{viewer}</div>
          </SheetContent>
        </Sheet>
      ) : null}

      <BottomBar>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-primary" aria-live="polite">
            <span className={pendingKeys.length ? "text-warning" : "text-success"}>
              {pendingKeys.length} {pendingKeys.length === 1 ? "dato por confirmar" : "datos por confirmar"}
            </span>
            <span className="text-muted-foreground"> · </span>
            <span className={errorCount ? "text-danger" : "text-success"}>
              {errorCount} {errorCount === 1 ? "error" : "errores"}
            </span>
            <span className="ml-2 text-xs font-normal text-muted-foreground" role="status">
              {saving > 0 ? "Guardando…" : sinGuardar ? null : "Cambios guardados"}
            </span>
          </p>
          {approveError ? <p className="text-xs text-danger">{approveError}</p> : <p className="hidden text-xs text-muted-foreground sm:block">Nada se genera sin tu aprobación. El documento sale de tu plantilla fija.</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          {pendingKeys.length ? (
            <Button variant="outline" onClick={() => focusField(pendingKeys[0])}>
              <ArrowDown data-icon="inline-start" aria-hidden /> Siguiente pendiente
            </Button>
          ) : null}
          <Button variant="brand" className="h-11 min-w-40" disabled={blocked || approving || saving > 0 || readOnly} onClick={() => void approve()}>
            {approving ? <Loader2 className="animate-spin" aria-hidden /> : <ShieldCheck data-icon="inline-start" aria-hidden />}
            {approving ? "Aprobando…" : `Aprobar y generar ${noun.singular}`}
          </Button>
        </div>
      </BottomBar>
    </div>
  );
}
