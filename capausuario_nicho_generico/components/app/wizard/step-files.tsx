"use client";

import { useRef, useState } from "react";
import { CircleAlertIcon, CircleCheckIcon, CloudUploadIcon, ReplaceIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { FileKindIcon, formatLabel } from "@/components/app/file-kind-icon";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { fileSize } from "@/lib/format";
import { ACCEPTED_EXTENSIONS } from "@/lib/jobs";
import { cn } from "@/lib/utils";

export type FileEntryState = "uploading" | "done" | "unsupported" | "too_large" | "failed" | "unreadable";

export interface FileEntry {
  key: string;
  name: string;
  size: number;
  state: FileEntryState;
  progress: number;
  message?: string;
  fileId?: string;
}

const ACCEPT = ACCEPTED_EXTENSIONS.map((e) => `.${e}`).join(",");

interface StepFilesProps {
  entries: FileEntry[];
  onAdd: (files: File[]) => void;
  onRemove: (entry: FileEntry) => void;
  onReplace: (entry: FileEntry, file: File) => void;
}

export function StepFiles({ entries, onAdd, onRemove, onReplace }: StepFilesProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl text-foreground md:text-3xl">Sube tus archivos</h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">Agrega uno o varios documentos. Con ellos prepararemos el documento nuevo.</p>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const files = Array.from(e.dataTransfer.files);
          if (files.length) onAdd(files);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-card px-6 py-12 text-center transition-colors outline-none hover:border-primary/60 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 md:py-16",
          dragging ? "border-accent bg-muted" : "border-input",
        )}
        aria-describedby="dropzone-hint"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-muted text-primary dark:text-foreground" aria-hidden>
          <CloudUploadIcon className="size-7" />
        </span>
        <span className="text-base font-semibold text-foreground">Arrastra tus archivos aquí o haz clic para buscarlos</span>
        <span id="dropzone-hint" className="text-sm text-muted-foreground">
          PDF, Word, Excel, imágenes y texto · hasta 25 MB por archivo
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) onAdd(files);
        }}
      />

      {entries.length > 0 && (
        <section aria-labelledby="files-title" className="flex flex-col gap-3">
          <h2 id="files-title" className="text-base text-foreground">
            Archivos ({entries.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {entries.map((entry) => (
              <FileRow key={entry.key} entry={entry} onRemove={() => onRemove(entry)} onReplace={(f) => onReplace(entry, f)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function FileRow({ entry, onRemove, onReplace }: { entry: FileEntry; onRemove: () => void; onReplace: (f: File) => void }) {
  const replaceRef = useRef<HTMLInputElement>(null);
  const warning = entry.state === "unsupported" || entry.state === "too_large";
  const failed = entry.state === "failed" || entry.state === "unreadable";
  const uploading = entry.state === "uploading";

  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-lg border bg-card p-3",
        warning && "border-gold bg-gold/10",
        failed && "border-destructive/40 bg-destructive/5",
      )}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-primary dark:text-foreground", warning && "bg-gold/25", failed && "bg-destructive/10 text-destructive")}>
        <FileKindIcon name={entry.name} className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{entry.name}</p>
        <p className="text-xs text-muted-foreground">
          {formatLabel(entry.name)} · {fileSize(entry.size)}
        </p>
        {uploading && (
          <div className="mt-1.5 flex items-center gap-2">
            <Progress value={entry.progress} className="h-1.5 flex-1" aria-label={`Subiendo ${entry.name}`} />
            <span className="w-24 text-right text-xs text-muted-foreground tabular-nums">Subiendo {entry.progress}%</span>
          </div>
        )}
        {entry.state === "done" && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-foreground">
            <CircleCheckIcon className="size-3.5 text-primary dark:text-foreground" aria-hidden />
            Listo
          </p>
        )}
        {warning && (
          <p className="mt-0.5 flex items-start gap-1 text-xs font-medium text-foreground" role="status">
            <TriangleAlertIcon className="mt-px size-3.5 shrink-0 text-accent" aria-hidden />
            {entry.message}
          </p>
        )}
        {failed && (
          <p className="mt-0.5 flex items-start gap-1 text-xs font-medium text-destructive" role="status">
            <CircleAlertIcon className="mt-px size-3.5 shrink-0" aria-hidden />
            {entry.message ?? "No pudimos leer este archivo"}
          </p>
        )}
      </div>
      {!uploading && (
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => replaceRef.current?.click()} aria-label={`Reemplazar ${entry.name}`} title="Reemplazar">
            <ReplaceIcon aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" onClick={onRemove} aria-label={`Quitar ${entry.name}`} title="Quitar">
            <XIcon aria-hidden />
          </Button>
          <input
            ref={replaceRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) onReplace(f);
            }}
          />
        </div>
      )}
    </li>
  );
}
