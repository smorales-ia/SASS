"use client";

import { useRef, useState } from "react";
import { CheckIcon, CircleAlertIcon, LockIcon, ReplaceIcon, TriangleAlertIcon, UploadCloudIcon, XIcon } from "lucide-react";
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
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-lg font-semibold">Sube tus archivos</h2>
        <p className="mt-1 text-sm text-muted-foreground">Agrega uno o varios documentos. Con ellos prepararemos el borrador.</p>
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
          "flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-card px-6 py-12 text-center transition-colors outline-none hover:border-primary/40 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 md:py-14",
          dragging ? "border-primary bg-accent/50" : "border-input",
        )}
        aria-describedby="dropzone-hint"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10" aria-hidden>
          <UploadCloudIcon className="size-6 text-primary" />
        </span>
        <span className="text-sm font-medium text-foreground">Arrastra tus archivos aquí o haz clic para seleccionarlos</span>
        <span id="dropzone-hint" className="text-xs text-muted-foreground">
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
        <section aria-labelledby="files-title" className="flex flex-col gap-2">
          <h3 id="files-title" className="text-sm font-medium text-foreground">
            Archivos ({entries.length})
          </h3>
          <ul className="flex flex-col gap-2">
            {entries.map((entry) => (
              <FileRow key={entry.key} entry={entry} onRemove={() => onRemove(entry)} onReplace={(f) => onReplace(entry, f)} />
            ))}
          </ul>
        </section>
      )}

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <LockIcon className="size-3.5 shrink-0 text-success" aria-hidden />
        Los archivos quedan en el espacio privado de tu organización. No se usan para entrenar modelos.
      </p>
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
        "flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5",
        warning && "border-warning/40 bg-warning-surface",
        failed && "border-destructive/40 bg-destructive/5",
      )}
    >
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary", warning && "bg-warning/15 text-warning", failed && "bg-destructive/10 text-destructive")} aria-hidden>
        <FileKindIcon name={entry.name} className="size-4" />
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
        {warning && (
          <p className="mt-0.5 flex items-start gap-1 text-xs font-medium text-warning-foreground" role="status">
            <TriangleAlertIcon className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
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
      {entry.state === "done" && <CheckIcon className="size-4 shrink-0 text-success" aria-label="Listo" />}
      {!uploading && (
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => replaceRef.current?.click()} aria-label={`Reemplazar ${entry.name}`} title="Reemplazar">
            <ReplaceIcon aria-hidden />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Quitar ${entry.name}`} title="Quitar">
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
