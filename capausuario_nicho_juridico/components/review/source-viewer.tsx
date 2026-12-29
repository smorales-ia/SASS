"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api, type Job } from "@capabase/core/client";
import { ExternalLink, FileText, Loader2, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToneBadge } from "@/components/app/status-badge";
import { useSession } from "@/components/session-provider";
import { docTypeOf, READ_STATUS } from "@/lib/documents";
import { errorMessage } from "@/lib/format";
import { enlaceOriginal, esImagen, etiquetaPagina, rangoDeCita, textoImagen } from "@/lib/nivel-lectura";
import { cn } from "@/lib/utils";

type TextState = { status: "loading" } | { status: "ready"; text: string; readStatus: string } | { status: "error"; message: string };

export function SourceViewer({
  job,
  fileId,
  onFileChange,
  quote,
  page,
  fieldLabel,
  className,
}: {
  job: Job;
  fileId: string | undefined;
  onFileChange: (id: string) => void;
  quote?: string;
  /** Página de la cita (RF-65): el fragmento se busca primero ahí y el PDF original abre en ella */
  page?: number;
  fieldLabel?: string;
  className?: string;
}) {
  const { pack } = useSession();
  const [texts, setTexts] = useState<Record<string, TextState>>({});
  const bodyRef = useRef<HTMLDivElement>(null);
  const files = job.files;
  const active = files.find((f) => f.id === fileId) ?? files[0];
  const activeId = active?.id;
  const state = activeId ? texts[activeId] : undefined;

  useEffect(() => {
    if (!activeId || texts[activeId]) return;
    setTexts((t) => ({ ...t, [activeId]: { status: "loading" } }));
    api
      .fileText(job.id, activeId)
      .then((r) => setTexts((t) => ({ ...t, [activeId]: { status: "ready", text: r.text, readStatus: r.status } })))
      .catch((e) => setTexts((t) => ({ ...t, [activeId]: { status: "error", message: errorMessage(e, "No pudimos mostrar el texto de este archivo") } })));
  }, [activeId, job.id, texts]);

  const text = state?.status === "ready" ? state.text : "";
  const own = active?.id === fileId;
  const range = useMemo(() => (quote && own ? rangoDeCita(text, quote, page) : null), [text, quote, page, own]);
  const image = !!active && esImagen(active.name);

  useEffect(() => {
    const mark = bodyRef.current?.querySelector("mark");
    if (mark) mark.scrollIntoView({ block: "center", behavior: "smooth" });
    else bodyRef.current?.scrollTo({ top: 0 });
  }, [range, activeId]);

  if (!files.length) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-2 rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground", className)}>
        <FileText className="size-5" aria-hidden />
        Esta operación no tiene insumos para mostrar.
      </div>
    );
  }

  const types = pack.documentTypes;
  return (
    <section aria-label="Documento fuente" className={cn("flex min-h-0 w-full max-w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <div className="w-full max-w-full overflow-x-auto border-b">
        <div role="tablist" aria-label="Archivos de la operación" className="flex gap-1 p-1.5">
          {files.map((f) => {
            const sel = f.id === activeId;
            const t = docTypeOf(f, types).type;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={sel}
                onClick={() => onFileChange(f.id)}
                title={f.name}
                className={cn(
                  "max-w-[13rem] shrink-0 truncate rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  sel ? "bg-ink text-ink-foreground dark:bg-primary dark:text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {t?.name.replace(/\s*\(.*\)$/, "") ?? f.name}
              </button>
            );
          })}
        </div>
      </div>
      {active ? (
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{active.name}</p>
            <ToneBadge tone={READ_STATUS[active.readStatus].tone} className="mt-0.5">
              {READ_STATUS[active.readStatus].label}
            </ToneBadge>
          </div>
          <Button asChild variant="outline" size="sm">
            <a href={enlaceOriginal(api.fileUrl(job.id, active.id), active.name, own ? page : undefined)} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden /> Abrir original
            </a>
          </Button>
        </div>
      ) : null}
      {quote && own ? (
        <div className="flex gap-2 border-b bg-gold-soft px-3 py-2 text-xs">
          <Quote className="mt-0.5 size-3.5 shrink-0 text-gold-ink" aria-hidden />
          <p className="min-w-0">
            <span className="block font-medium text-gold-ink">
              {fieldLabel ? `Cita para ${fieldLabel.toLowerCase()}` : "Cita"}
              {page ? <span className="font-normal text-muted-foreground"> · {etiquetaPagina(page)}</span> : null}
            </span>
            <span className="block break-words">{quote}</span>
            {state?.status === "ready" && !range && !image ? <span className="block text-muted-foreground">La cita no aparece literal en el texto; búscala en el original.</span> : null}
          </p>
        </div>
      ) : null}
      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3" tabIndex={0} aria-label={`Texto de ${active?.name ?? "documento"}`}>
        {image && active ? (
          // una imagen se muestra tal cual: la sirve la misma ruta del original (en línea solo si los bytes son de imagen)
          // eslint-disable-next-line @next/next/no-img-element
          <img src={api.fileUrl(job.id, active.id)} alt={textoImagen(active.name)} className="mx-auto h-auto max-w-full rounded-md border" />
        ) : !state || state.status === "loading" ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando el texto del documento…
          </p>
        ) : state.status === "error" ? (
          <p className="text-sm text-danger">{state.message}</p>
        ) : !state.text.trim() ? (
          <p className="text-sm text-muted-foreground">
            {active?.readStatus === "no_se_lee"
              ? "Este documento se adjunta para protocolizarlo y no se lee. Ábrelo en el original para revisarlo."
              : active?.readStatus === "pendiente"
                ? "Este archivo todavía no se ha leído."
                : "No hay texto legible en este archivo. Ábrelo en el original."}
          </p>
        ) : (
          <div className="font-serif text-[0.85rem] leading-relaxed whitespace-pre-wrap text-foreground/90">
            {range ? (
              <>
                {state.text.slice(0, range[0])}
                <mark className="ring-2 ring-gold/60">{state.text.slice(range[0], range[1])}</mark>
                {state.text.slice(range[1])}
              </>
            ) : (
              state.text
            )}
          </div>
        )}
      </div>
    </section>
  );
}
