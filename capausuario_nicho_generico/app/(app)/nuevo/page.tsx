"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, EyeIcon, LoaderIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import { api, type Job } from "@capabase/core/client";
import { ErrorState } from "@/components/app/error-state";
import { LoadingNote, PageHeader } from "@/components/app/page-header";
import type { ParamsValue } from "@/components/app/params-fields";
import { useSession } from "@/components/app/session-provider";
import { StepDelivery } from "@/components/app/wizard/step-delivery";
import { StepFiles, type FileEntry } from "@/components/app/wizard/step-files";
import { StepProcessing } from "@/components/app/wizard/step-processing";
import { StepTemplate } from "@/components/app/wizard/step-template";
import { WizardStepper } from "@/components/app/wizard/wizard-stepper";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { ACCEPTED_EXTENSIONS, DEFAULT_PARAMS, DEFAULT_TEMPLATE_ID, extensionOf, isDownloadFormat, languageName, MAX_FILE_BYTES, statusGroup } from "@/lib/jobs";
import { usePack } from "@/lib/use-pack";

const STEPS = ["Plantilla", "Archivos", "Procesamiento", "Entrega"] as const;
type Step = 1 | 2 | 3 | 4;

export default function NewDocumentPage() {
  return (
    <Suspense fallback={null}>
      <Wizard />
    </Suspense>
  );
}

function entriesFromJob(job: Job): FileEntry[] {
  return job.files.map((f) => ({
    key: f.id,
    fileId: f.id,
    name: f.name,
    size: f.size,
    progress: 100,
    state: f.readStatus === "ilegible" ? "unreadable" : f.readStatus === "no_soportado" ? "unsupported" : "done",
    message: f.readStatus === "ilegible" ? (f.readError ?? "No pudimos leer este archivo") : f.readStatus === "no_soportado" ? "Este formato no está soportado" : undefined,
  }));
}

function paramsFromJob(job: Job): ParamsValue {
  return {
    language: job.params.language ?? DEFAULT_PARAMS.language,
    length: job.params.length ?? DEFAULT_PARAMS.length,
    level: job.params.level ?? DEFAULT_PARAMS.level,
    instructions: job.params.instructions ?? "",
  };
}

function validate(file: File): Pick<FileEntry, "state" | "message"> | null {
  if (!ACCEPTED_EXTENSIONS.includes(extensionOf(file.name))) return { state: "unsupported", message: "Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto." };
  if (file.size > MAX_FILE_BYTES) return { state: "too_large", message: "Supera el máximo de 25 MB por archivo." };
  if (file.size === 0) return { state: "failed", message: "No pudimos leer este archivo: está vacío." };
  return null;
}

function toStep(raw: string | null, fallback: Step): Step {
  const n = Number(raw);
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : fallback;
}

function Wizard() {
  const router = useRouter();
  const sp = useSearchParams();
  const { org, canEdit } = useSession();
  const { pack, error: packError, reload: reloadPack } = usePack();

  const urlId = sp.get("id");
  const urlTemplate = sp.get("plantilla");
  const step = toStep(sp.get("paso"), urlTemplate ? 2 : 1);

  const [job, setJob] = useState<Job | null>(null);
  const jobRef = useRef<Job | null>(null);
  const [loadingJob, setLoadingJob] = useState(!!urlId);
  const [jobError, setJobError] = useState<string | null>(null);
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [templateId, setTemplateIdState] = useState<string | null>(urlTemplate);
  const templateRef = useRef<string | null>(urlTemplate);
  const [pendingTemplate, setPendingTemplate] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [params, setParams] = useState<ParamsValue>({ ...DEFAULT_PARAMS, language: languageName(org.settings.language), level: org.settings.defaultLevel });
  const [format, setFormat] = useState<string>(isDownloadFormat(org.settings.defaultFormat) ? org.settings.defaultFormat : "docx");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState<null | "generate" | "save">(null);
  const creating = useRef<Promise<Job> | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const initializedFor = useRef<string | null>(null);

  const setTemplateId = useCallback((id: string | null) => {
    templateRef.current = id;
    setTemplateIdState(id);
  }, []);

  const applyJob = useCallback(
    (j: Job) => {
      jobRef.current = j;
      setJob(j);
      setTemplateId(j.templateId);
      if (initializedFor.current !== j.id) {
        initializedFor.current = j.id;
        setName(j.name);
        setParams(paramsFromJob(j));
      }
    },
    [setTemplateId],
  );

  const go = useCallback(
    (n: Step, replace = false) => {
      const id = jobRef.current?.id;
      const tpl = templateRef.current;
      const href = `/nuevo?paso=${n}${id ? `&id=${id}` : tpl ? `&plantilla=${encodeURIComponent(tpl)}` : ""}`;
      if (replace) router.replace(href, { scroll: false });
      else router.push(href);
    },
    [router],
  );

  // Carga del borrador indicado en la URL
  const loadJob = useCallback(async () => {
    if (!urlId) return;
    setLoadingJob(true);
    setJobError(null);
    try {
      const j = await api.getJob(urlId);
      if (statusGroup(j.status) === "procesando") {
        router.replace(`/trabajos/${j.id}/proceso`);
        return;
      }
      applyJob(j);
      setEntries(entriesFromJob(j));
    } catch (e) {
      setJobError((e as Error).message);
    } finally {
      setLoadingJob(false);
    }
  }, [urlId, applyJob, router]);

  useEffect(() => {
    if (urlId && urlId !== jobRef.current?.id) void loadJob();
    if (!urlId) setLoadingJob(false);
  }, [urlId, loadJob]);

  // Volver a "/nuevo" sin id (por ejemplo desde el menú) empieza un documento nuevo
  const prevUrlId = useRef(urlId);
  useEffect(() => {
    if (prevUrlId.current && !urlId) {
      jobRef.current = null;
      creating.current = null;
      initializedFor.current = null;
      setJob(null);
      setEntries([]);
      setName("");
      setConfirmed(false);
      setTemplateId(urlTemplate);
      setParams({ ...DEFAULT_PARAMS, language: languageName(org.settings.language), level: org.settings.defaultLevel });
    }
    prevUrlId.current = urlId;
  }, [urlId, urlTemplate, org.settings.language, org.settings.defaultLevel, setTemplateId]);

  // Sin plantilla no se pasa del paso 1; sin archivos, del paso 2
  const doneFiles = entries.filter((e) => e.state === "done");
  const uploading = entries.some((e) => e.state === "uploading");
  useEffect(() => {
    if (loadingJob || jobError) return;
    if (step > 1 && !templateId) go(1, true);
    else if (step > 2 && (!urlId || (job && job.files.length === 0))) go(2, true);
  }, [step, templateId, urlId, job, loadingJob, jobError, go]);

  const ensureJob = useCallback((): Promise<Job> => {
    if (jobRef.current) return Promise.resolve(jobRef.current);
    creating.current ??= api
      .createJob({ templateId: templateRef.current ?? DEFAULT_TEMPLATE_ID, params: { language: languageName(org.settings.language), level: org.settings.defaultLevel } })
      .then((j) => {
        applyJob(j);
        go(2, true);
        return j;
      })
      .catch((e) => {
        creating.current = null;
        throw e;
      });
    return creating.current;
  }, [org.settings.language, org.settings.defaultLevel, applyJob, go]);

  const patchEntry = (key: string, patch: Partial<FileEntry>) => setEntries((list) => list.map((e) => (e.key === key ? { ...e, ...patch } : e)));

  const upload = (key: string, file: File) => {
    queue.current = queue.current.then(async () => {
      try {
        const j = await ensureJob();
        const known = new Set((jobRef.current ?? j).files.map((f) => f.id));
        const res = await api.uploadFileWithProgress(j.id, file, (pct) => patchEntry(key, { progress: Math.min(pct, 99) }));
        applyJob(res.job);
        const rejected = res.rejected[0];
        if (rejected) {
          patchEntry(key, { state: rejected.reason.includes("formato") ? "unsupported" : "failed", message: rejected.reason });
          return;
        }
        const added = res.job.files.find((f) => !known.has(f.id));
        patchEntry(key, { state: "done", progress: 100, fileId: added?.id });
      } catch (e) {
        patchEntry(key, { state: "failed", message: (e as Error).message });
      }
    });
  };

  const addFiles = (files: File[]) => {
    const created: FileEntry[] = [];
    for (const file of files) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const problem = validate(file);
      created.push({ key, name: file.name, size: file.size, progress: 0, state: problem?.state ?? "uploading", message: problem?.message });
      if (!problem) upload(key, file);
    }
    setEntries((list) => [...list, ...created]);
  };

  const removeEntry = async (entry: FileEntry) => {
    if (entry.fileId && jobRef.current) {
      try {
        applyJob(await api.removeFile(jobRef.current.id, entry.fileId));
      } catch (e) {
        toast.error((e as Error).message);
        return;
      }
    }
    setEntries((list) => list.filter((e) => e.key !== entry.key));
  };

  const replaceEntry = async (entry: FileEntry, file: File) => {
    const problem = validate(file);
    if (entry.fileId && jobRef.current) {
      try {
        applyJob(await api.removeFile(jobRef.current.id, entry.fileId));
      } catch (e) {
        toast.error((e as Error).message);
        return;
      }
    }
    patchEntry(entry.key, { name: file.name, size: file.size, progress: 0, fileId: undefined, state: problem?.state ?? "uploading", message: problem?.message });
    if (!problem) upload(entry.key, file);
  };

  const selectTemplate = async (id: string) => {
    if (pendingTemplate) return;
    const current = jobRef.current;
    if (!current) {
      setTemplateId(id);
      go(2);
      return;
    }
    if (current.templateId === id) {
      go(2);
      return;
    }
    const oldName = pack?.templates.find((t) => t.id === current.templateId)?.name;
    const newName = pack?.templates.find((t) => t.id === id)?.name;
    const patch: { templateId: string; name?: string } = { templateId: id };
    if (oldName && newName && current.name.startsWith(`${oldName} — `)) patch.name = `${newName} — ${current.name.slice(oldName.length + 3)}`;
    setPendingTemplate(id);
    try {
      const j = await api.updateJob(current.id, patch);
      applyJob(j);
      setName(j.name);
      go(2);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPendingTemplate(null);
    }
  };

  const saveDraft = async () => {
    const current = jobRef.current;
    if (current) {
      setBusy("save");
      try {
        await queue.current;
        if (step >= 3) await api.updateJob(current.id, { name, params: { ...params } });
        toast.success("Guardamos tu borrador. Puedes retomarlo desde el inicio.");
      } catch (e) {
        toast.error((e as Error).message);
        setBusy(null);
        return;
      }
    }
    router.push("/dashboard");
  };

  const generate = async () => {
    const current = jobRef.current;
    if (!current) return;
    setBusy("generate");
    try {
      await api.updateJob(current.id, { name, params: { ...params } });
      await api.process(current.id);
      router.push(`/trabajos/${current.id}/proceso?formato=${format}`);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  };

  if (!canEdit) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
        <Empty className="rounded-xl border border-dashed border-border bg-card/60 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <EyeIcon />
            </EmptyMedia>
            <EmptyTitle>Tu rol permite ver documentos, pero no crearlos</EmptyTitle>
            <EmptyDescription>Pide a la persona administradora de tu organización que te asigne el rol Editor.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/historial">Ver el historial</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  if (jobError || packError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
        <ErrorState
          title={jobError ? "No pudimos abrir este borrador" : "No pudimos cargar las plantillas"}
          description={jobError ?? packError ?? undefined}
          onRetry={() => (jobError ? void loadJob() : reloadPack())}
          preserved
          action={
            <Button asChild variant="outline" size="lg">
              <Link href="/dashboard">Volver al inicio</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const templates = pack?.templates ?? [];
  const template = templates.find((t) => t.id === templateId);
  const filesReady = doneFiles.length > 0 && !uploading;
  const maxReachable = !templateId ? 1 : !filesReady ? 2 : 4;
  const canContinue = step === 1 ? !!templateId && !pendingTemplate : step === 2 ? filesReady : step === 3 ? true : confirmed && !busy && !!job;
  const continueHint =
    step === 1 && !templateId ? "Elige una plantilla para continuar." : step === 2 && !filesReady ? (uploading ? "Espera a que terminen de subir tus archivos." : "Sube al menos un archivo para continuar.") : step === 4 && !confirmed ? "Confirma que revisarás el borrador." : null;
  const loadingContent = loadingJob || !pack;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 md:px-6">
      <PageHeader eyebrow={template ? template.name : "Nuevo documento"} title={step === 1 ? "Crear un documento" : (name || "Crear un documento")} />

      <WizardStepper steps={STEPS} current={step} maxReachable={maxReachable} onSelect={(n) => go(n as Step)} />

      <Card>
        <CardContent className="py-2">
          {loadingContent ? (
            <div className="flex flex-col gap-4">
              <LoadingNote>{loadingJob ? "Recuperando tu borrador…" : "Cargando las plantillas…"}</LoadingNote>
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-48 w-full rounded-xl" />
            </div>
          ) : step === 1 ? (
            <StepTemplate templates={templates} selectedId={templateId ?? undefined} pendingId={pendingTemplate} onSelect={(id) => void selectTemplate(id)} />
          ) : step === 2 ? (
            <StepFiles entries={entries} onAdd={addFiles} onRemove={(e) => void removeEntry(e)} onReplace={(e, f) => void replaceEntry(e, f)} />
          ) : step === 3 ? (
            <StepProcessing params={params} onParamsChange={setParams} />
          ) : (
            <StepDelivery
              name={name}
              onNameChange={setName}
              format={format}
              onFormatChange={setFormat}
              confirmed={confirmed}
              onConfirmedChange={setConfirmed}
              template={template}
              filesCount={job?.files.length ?? doneFiles.length}
              params={params}
            />
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="lg" onClick={() => (step === 1 ? router.push("/dashboard") : go((step - 1) as Step))} disabled={!!busy}>
          <ArrowLeftIcon data-icon="inline-start" aria-hidden />
          Atrás
        </Button>
        {job && (
          <button type="button" onClick={() => void saveDraft()} disabled={!!busy} className="text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:underline disabled:opacity-50">
            {busy === "save" ? "Guardando…" : "Guardar y salir"}
          </button>
        )}
        <div className="ml-auto flex items-center gap-3">
          {continueHint && (
            <span className="hidden text-xs text-muted-foreground sm:inline" aria-live="polite">
              {continueHint}
            </span>
          )}
          {step < 4 ? (
            <Button size="lg" onClick={() => go((step + 1) as Step)} disabled={!canContinue || loadingContent}>
              Siguiente
              <ArrowRightIcon data-icon="inline-end" aria-hidden />
            </Button>
          ) : (
            <Button size="lg" className="h-10 px-4 text-base" onClick={() => void generate()} disabled={!canContinue}>
              {busy === "generate" ? <LoaderIcon className="animate-spin" aria-hidden /> : <SparklesIcon aria-hidden />}
              {busy === "generate" ? "Iniciando…" : "Generar documento"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
