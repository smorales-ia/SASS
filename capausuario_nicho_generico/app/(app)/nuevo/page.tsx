"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, EyeIcon, LoaderIcon, LockKeyholeIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import { api, type Job } from "@capabase/core/client";
import { EmptyState } from "@/components/app/empty-state";
import { ErrorState } from "@/components/app/error-state";
import { LoadingNote } from "@/components/app/page-header";
import type { ParamsValue } from "@/components/app/params-fields";
import { useSession } from "@/components/app/session-provider";
import { StepFiles, type FileEntry } from "@/components/app/wizard/step-files";
import { StepParams } from "@/components/app/wizard/step-params";
import { StepTemplate } from "@/components/app/wizard/step-template";
import { Stepper } from "@/components/app/wizard/stepper";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ACCEPTED_EXTENSIONS,
  DEFAULT_PARAMS,
  DEFAULT_TEMPLATE_ID,
  extensionOf,
  isDownloadFormat,
  languageName,
  MAX_FILE_BYTES,
  statusGroup,
} from "@/lib/jobs";
import { usePack } from "@/lib/use-pack";

type Step = 1 | 2 | 3;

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

function Wizard() {
  const router = useRouter();
  const sp = useSearchParams();
  const { org, canEdit } = useSession();
  const { pack, error: packError, reload: reloadPack } = usePack();

  const rawStep = Number(sp.get("paso") ?? 1);
  const step: Step = rawStep === 2 ? 2 : rawStep === 3 ? 3 : 1;
  const urlId = sp.get("id");

  const [job, setJob] = useState<Job | null>(null);
  const jobRef = useRef<Job | null>(null);
  const [loadingJob, setLoadingJob] = useState(!!urlId);
  const [jobError, setJobError] = useState<string | null>(null);
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [pendingTemplate, setPendingTemplate] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [params, setParams] = useState<ParamsValue>({ ...DEFAULT_PARAMS, language: languageName(org.settings.language), level: org.settings.defaultLevel });
  const [format, setFormat] = useState<string>(isDownloadFormat(org.settings.defaultFormat) ? org.settings.defaultFormat : "docx");
  const [busy, setBusy] = useState<null | "generate" | "save">(null);
  const creating = useRef<Promise<Job> | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const initializedFor = useRef<string | null>(null);

  const applyJob = useCallback((j: Job) => {
    jobRef.current = j;
    setJob(j);
    if (initializedFor.current !== j.id) {
      initializedFor.current = j.id;
      setName(j.name);
      setParams(paramsFromJob(j));
    }
  }, []);

  const go = useCallback(
    (n: Step, id = jobRef.current?.id, replace = false) => {
      const href = `/nuevo?paso=${n}${id ? `&id=${id}` : ""}`;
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
      setParams({ ...DEFAULT_PARAMS, language: languageName(org.settings.language), level: org.settings.defaultLevel });
    }
    prevUrlId.current = urlId;
  }, [urlId, org.settings.language, org.settings.defaultLevel]);

  // Sin archivos no se puede avanzar: los pasos 2 y 3 vuelven al 1
  const doneFiles = entries.filter((e) => e.state === "done");
  const uploading = entries.some((e) => e.state === "uploading");
  useEffect(() => {
    if (loadingJob || jobError) return;
    if (step > 1 && (!urlId || (job && job.files.length === 0))) go(1, urlId ?? undefined, true);
  }, [step, urlId, job, loadingJob, jobError, go]);

  const ensureJob = useCallback((): Promise<Job> => {
    if (jobRef.current) return Promise.resolve(jobRef.current);
    creating.current ??= api
      .createJob({ templateId: DEFAULT_TEMPLATE_ID, params: { language: languageName(org.settings.language), level: org.settings.defaultLevel } })
      .then((j) => {
        applyJob(j);
        go(1, j.id, true);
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

  const selectTemplate = async (templateId: string) => {
    const current = jobRef.current;
    if (!current || current.templateId === templateId || pendingTemplate) return;
    const oldName = pack?.templates.find((t) => t.id === current.templateId)?.name;
    const newName = pack?.templates.find((t) => t.id === templateId)?.name;
    const patch: { templateId: string; name?: string } = { templateId };
    if (oldName && newName && current.name.startsWith(`${oldName} — `)) patch.name = `${newName} — ${current.name.slice(oldName.length + 3)}`;
    setPendingTemplate(templateId);
    try {
      const j = await api.updateJob(current.id, patch);
      applyJob(j);
      setName(j.name);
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
        if (step === 3) await api.updateJob(current.id, { name, params: { ...params } });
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
      <div className="mx-auto max-w-3xl p-4 md:p-8">
        <EmptyState
          icon={EyeIcon}
          title="Tu rol permite ver documentos, pero no crearlos"
          description="Pide a la persona administradora de tu organización que te asigne el rol Editor."
          action={
            <Button asChild>
              <Link href="/historial">Ver el historial</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (jobError || packError) {
    return (
      <div className="mx-auto max-w-3xl p-4 md:p-8">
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
  const template = templates.find((t) => t.id === job?.templateId);
  const maxReachable = doneFiles.length && !uploading ? 3 : 1;
  const canContinue = step === 1 ? doneFiles.length > 0 && !uploading : step === 2 ? !!job?.templateId && !pendingTemplate : !busy;
  const continueHint = step === 1 && !canContinue ? (uploading ? "Espera a que terminen de subir tus archivos." : "Sube al menos un archivo para continuar.") : null;

  return (
    <div className="flex min-h-[calc(100svh-3.5rem)] flex-col">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 md:p-8">
        <Stepper current={step} maxReachable={maxReachable} onSelect={(n) => go(n)} />
        {loadingJob || (step === 2 && !pack) ? (
          <div className="flex flex-col gap-4">
            <LoadingNote>{loadingJob ? "Recuperando tu borrador…" : "Cargando las plantillas…"}</LoadingNote>
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        ) : step === 1 ? (
          <StepFiles entries={entries} onAdd={addFiles} onRemove={(e) => void removeEntry(e)} onReplace={(e, f) => void replaceEntry(e, f)} />
        ) : step === 2 ? (
          <StepTemplate templates={templates} selectedId={job?.templateId} pendingId={pendingTemplate} onSelect={(id) => void selectTemplate(id)} />
        ) : (
          <>
            <StepParams
              name={name}
              onNameChange={setName}
              files={job?.files ?? []}
              template={template}
              params={params}
              onParamsChange={setParams}
              format={format}
              onFormatChange={setFormat}
              onEditFiles={() => go(1)}
              onEditTemplate={() => go(2)}
            />
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <LockKeyholeIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              Tus archivos se procesan en un espacio privado y cifrado, y no se usan para entrenar modelos. El resultado es un borrador que debes revisar antes de usarlo.
            </p>
          </>
        )}
      </div>

      <div className="sticky bottom-0 z-10 border-t bg-card/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-3 px-4 py-3 md:px-8">
          <Button variant="outline" size="lg" onClick={() => (step === 1 ? router.push("/dashboard") : go((step - 1) as Step))} disabled={!!busy}>
            <ArrowLeftIcon aria-hidden />
            Atrás
          </Button>
          <button
            type="button"
            onClick={() => void saveDraft()}
            disabled={!!busy}
            className="text-sm font-medium text-link underline-offset-4 hover:underline focus-visible:underline disabled:opacity-50"
          >
            {busy === "save" ? "Guardando…" : "Guardar y salir"}
          </button>
          <div className="ml-auto flex items-center gap-3">
            {continueHint && <span className="hidden text-xs text-muted-foreground sm:inline">{continueHint}</span>}
            {step < 3 ? (
              <Button size="lg" variant="accent" onClick={() => go((step + 1) as Step)} disabled={!canContinue || loadingJob}>
                Continuar
                <ArrowRightIcon aria-hidden />
              </Button>
            ) : (
              <Button size="lg" variant="accent" className="h-10 px-4 text-base" onClick={() => void generate()} disabled={!canContinue || !job}>
                {busy === "generate" ? <LoaderIcon className="animate-spin" aria-hidden /> : <SparklesIcon aria-hidden />}
                {busy === "generate" ? "Iniciando…" : "Generar documento"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
