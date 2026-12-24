"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { api, type CompareResult, type Job, type PreparedReply, type ReplyKind } from "@capabase/core/client";
import { CheckCircle2, ClipboardCheck, Copy, FileSearch, FileUp, HelpCircle, Loader2, Mail, Send, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { OperationHeader } from "@/components/app/operation-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDateTime } from "@/lib/format";
import { useJob } from "@/lib/use-job";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

const STATUS_UI = {
  match: { label: "Calza", icon: CheckCircle2, cls: "bg-success-soft text-success" },
  mismatch: { label: "No calza", icon: XCircle, cls: "bg-danger-soft text-danger" },
  // #66 RF-68: lo que no se pudo comprobar nunca pasa por coincidente (texto literal de la Spec)
  unreadable: { label: "Revísalo tú", icon: HelpCircle, cls: "bg-warning-soft text-warning" },
} as const;

/** #66 RF-70: los dos tipos de respuesta que confirma la persona (el cotejo solo sugiere uno) */
const TIPOS_RESPUESTA: Array<{ value: ReplyKind; label: string }> = [
  { value: "conforme", label: "Visto bueno" },
  { value: "observaciones", label: "Con reparos" },
];

/** Cotejo que corresponde por defecto a cada plantilla */
const DEFAULT_COMPARE: Record<string, string> = { escritura: "visto-bueno", "informe-final-cierre": "inscripciones-cbr" };

export default function VistoBuenoPage() {
  const { id, job, error, loading, reload, setData } = useJob();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación", href: `/operaciones/${id}` }, { label: "Cotejo" }]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Abriendo la operación…" />;
  if (!job) return null;

  return (
    <div className="space-y-8">
      <OperationHeader job={job} current="visto-bueno" eyebrow="Cotejo" />
      {!job.outputs.length ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Primero genera el documento"
          description="El cotejo compara el documento que te devuelven (el borrador de la notaría o el certificado del Conservador) contra los datos que aprobaste. Esta operación todavía no tiene datos aprobados."
          action={
            <Button asChild variant="brand">
              <Link href={`/operaciones/${id}/revision`}>Ir a la revisión</Link>
            </Button>
          }
        />
      ) : (
        <Cotejo job={job} onJob={setData} />
      )}
    </div>
  );
}

function Cotejo({ job, onJob }: { job: Job; onJob: (j: Job) => void }) {
  const { pack, canEdit } = useSession();
  const configs = pack.compare;
  const [configId, setConfigId] = useState(() => (configs.some((c) => c.id === DEFAULT_COMPARE[job.templateId]) ? DEFAULT_COMPARE[job.templateId] : configs[0]?.id));
  const config = configs.find((c) => c.id === configId);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<CompareResult | null>(job.comparisons[job.comparisons.length - 1] ?? null);
  const [dragging, setDragging] = useState(false);

  async function run(f: File) {
    setFile(f);
    setRunning(true);
    setErr(null);
    try {
      const r = await api.compare(job.id, f, configId);
      setResult(r);
      onJob(await api.getJob(job.id));
      toast(r.allMatch ? "Todo calza. Revisa la respuesta propuesta." : "Hay diferencias. Revisa las observaciones propuestas.");
    } catch (e) {
      setErr(errorMessage(e, "No pudimos cotejar el documento."));
    } finally {
      setRunning(false);
    }
  }

  const previous = [...job.comparisons].reverse();
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">
        {canEdit ? (
          <section aria-labelledby="h-cotejo">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="h-cotejo" className="text-xl font-bold text-primary">
                  {config?.name ?? "Cotejo"}
                </h2>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">{config?.description}</p>
              </div>
              {configs.length > 1 ? (
                <div className="flex flex-col gap-1 sm:w-72">
                  <Label htmlFor="compare-config" className="text-xs">
                    Qué cotejar
                  </Label>
                  <Select value={configId} onValueChange={setConfigId}>
                    <SelectTrigger id="compare-config" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      {configs.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
            </div>
            <div
              role="button"
              tabIndex={0}
              aria-label="Elegir el documento a cotejar"
              onClick={() => !running && inputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !running) {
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
                const f = e.dataTransfer.files[0];
                if (f && !running) void run(f);
              }}
              className={cn(
                "cursor-pointer rounded-xl border-2 border-dashed px-5 py-10 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                dragging ? "border-brand bg-muted" : "border-primary/25 bg-card hover:border-primary/40",
                running && "cursor-wait opacity-70",
              )}
            >
              <span className="mx-auto mb-4 grid size-14 place-items-center rounded-xl bg-muted text-primary">
                {running ? <Loader2 className="size-7 animate-spin text-brand" aria-hidden /> : <FileUp className="size-7" aria-hidden />}
              </span>
              <p className="text-lg font-bold text-primary" role={running ? "status" : undefined}>
                {running ? `Cotejando ${file?.name ?? "el documento"}…` : "Arrastra aquí el documento o haz clic para elegirlo"}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">PDF o Word (.docx). Se coteja dato por dato contra lo que aprobaste.</p>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void run(f);
                  e.target.value = "";
                }}
              />
            </div>
            {err ? (
              <Alert variant="destructive" className="mt-3">
                <AlertDescription>{err}</AlertDescription>
              </Alert>
            ) : null}
          </section>
        ) : null}

        {result ? <ResultView key={result.id} job={job} result={result} onJob={onJob} /> : <EmptyState icon={FileSearch} title="Sin cotejos todavía" description="Cuando subas el documento verás aquí cada dato: lo esperado, lo que dice el documento y si calza." />}
      </div>

      <aside className="flex flex-col gap-4">
        <Card className="border-0 bg-ink py-0 text-ink-foreground ring-0">
          <CardContent className="flex gap-3 p-5 text-sm">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
            <p className="leading-6">El sistema no envía nada por su cuenta. Tú revisas la respuesta, la ajustas y decides cuándo sale.</p>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <h3 className="font-bold text-primary">Cotejos anteriores</h3>
            {previous.length ? (
              <ul className="mt-3 space-y-1">
                {previous.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setResult(c)}
                      aria-pressed={result?.id === c.id}
                      className={cn("w-full rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", result?.id === c.id && "bg-muted")}
                    >
                      <span className="block truncate font-medium text-primary">{c.fileName}</span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {c.allMatch ? <CheckCircle2 className="size-3 text-success" aria-hidden /> : <XCircle className="size-3 text-danger" aria-hidden />}
                        {c.allMatch ? "Todo calza" : `${c.items.filter((i) => i.status !== "match").length} diferencias`} · {formatDateTime(c.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Aún no hay cotejos para esta operación.</p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

function ResultView({ job, result, onJob }: { job: Job; result: CompareResult; onJob: (j: Job) => void }) {
  const { pack, canEdit } = useSession();
  const [reply, setReply] = useState(result.reply);
  // #66 RF-70: destinatarios, asuntos y si se puede enviar desde la app los decide el servidor; si no carga, siguen copiar y abrir
  const preparada = useResource(() => api.compareReply(job.id, result.id), [job.id, result.id]);
  const lista = preparada.data;
  const ultimoEnvio = (job.comparisons.find((c) => c.id === result.id) ?? result).envios?.at(-1);
  const diffs = result.items.filter((i) => i.status !== "match").length;
  const config = pack.compare.find((c) => c.id === result.configId);
  const to = job.selectionSnapshots?.mutuarias?.correoVistoBueno ?? "";
  const subject = `${result.allMatch ? "Visto bueno" : "Observaciones"} · ${job.name}`;
  const mailto = `mailto:${to.replace(/[^\w.+@-]/g, "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(reply)}`;

  return (
    <div className="space-y-6">
      <div className={cn("flex gap-3 rounded-lg border p-4", result.allMatch ? "border-success/30 bg-success-soft" : "border-danger/30 bg-danger-soft")}>
        {result.allMatch ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden /> : <XCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />}
        <div>
          <p className={cn("font-semibold", result.allMatch ? "text-success" : "text-danger")}>
            {result.allMatch ? "Todo calza con los datos aprobados" : `${diffs} ${diffs === 1 ? "elemento no calza" : "elementos no calzan"} o no se pudieron leer`}
          </p>
          <p className="text-xs text-muted-foreground">
            {config?.name ? `${config.name} · ` : ""}
            {result.fileName} · cotejado {formatDateTime(result.createdAt)}
          </p>
        </div>
      </div>

      <section aria-labelledby="h-items">
        <h3 id="h-items" className="mb-3 font-bold text-primary">
          Cotejo elemento por elemento
        </h3>
        <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Dato</TableHead>
                <TableHead>Valor aprobado</TableHead>
                <TableHead>Lo que dice el documento</TableHead>
                <TableHead className="pr-4">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((it) => {
                const ui = STATUS_UI[it.status];
                return (
                  <TableRow key={it.key} className={cn(it.status === "mismatch" && "bg-danger-soft/40")}>
                    <TableCell className="pl-4 font-semibold whitespace-normal text-primary">{it.label}</TableCell>
                    <TableCell className="whitespace-normal tabular-nums">{it.expected}</TableCell>
                    <TableCell className="whitespace-normal tabular-nums" title={it.quote}>
                      {it.found ?? <span className="text-muted-foreground">No encontrado</span>}
                    </TableCell>
                    <TableCell className="pr-4">
                      <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap", ui.cls)}>
                        <ui.icon className="size-3.5" aria-hidden /> {ui.label}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <ul className="flex flex-col gap-3 md:hidden">
          {result.items.map((it) => {
            const ui = STATUS_UI[it.status];
            return (
              <li key={it.key}>
                <Card className="py-0">
                  <CardContent className="space-y-1 p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-primary">{it.label}</span>
                      <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap", ui.cls)}>
                        <ui.icon className="size-3.5" aria-hidden /> {ui.label}
                      </span>
                    </div>
                    <p>
                      <span className="text-muted-foreground">Aprobado: </span>
                      {it.expected}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Documento: </span>
                      {it.found ?? "No encontrado"}
                    </p>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      <Card className="py-0">
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="reply" className="text-base font-bold text-primary">
              Respuesta propuesta
            </Label>
            {result.replyMode === "dynamic" ? <span className="rounded-md bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-ink">Borrador sugerido</span> : null}
          </div>
          <p className="text-sm text-muted-foreground">
            Ajústala a tu gusto antes de enviarla.
            {lista?.enCadena ? " Se responde en la misma cadena de correo." : null}
          </p>
          <Textarea id="reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={9} className="min-h-40 font-serif text-[0.9rem] leading-relaxed" />
          {ultimoEnvio ? (
            <p className="text-sm break-words text-muted-foreground" role="status">
              Enviada el {formatDateTime(ultimoEnvio.en)} por {ultimoEnvio.por}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {lista?.enviable && canEdit ? <EnviarRespuesta jobId={job.id} compareId={result.id} lista={lista} texto={reply} onJob={onJob} /> : null}
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(reply);
                  toast.success("Respuesta copiada.");
                } catch {
                  toast.error("No pudimos copiar. Selecciona el texto y cópialo a mano.");
                }
              }}
            >
              <Copy data-icon="inline-start" aria-hidden /> Copiar respuesta
            </Button>
            <Button asChild variant="brand">
              <a href={mailto}>
                <Mail data-icon="inline-start" aria-hidden /> Abrir en mi correo
              </a>
            </Button>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">“Abrir en mi correo” prepara un mensaje nuevo en tu programa de correo{to ? ` dirigido a ${to}` : ""}; nada se envía hasta que tú lo hagas.</p>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * #66 RF-70 · enviar la respuesta desde la app: un diálogo con el tipo de respuesta (el sugerido marcado) y los
 * destinatarios a la vista. Regla D: «Enviando…» con «Enviar» y «Cancelar» deshabilitados; con error, el mensaje del
 * servidor dentro del diálogo y el botón otra vez habilitado. Enviar es irreversible: solo sale al confirmar
 */
function EnviarRespuesta({ jobId, compareId, lista, texto, onJob }: { jobId: string; compareId: string; lista: PreparedReply; texto: string; onJob: (j: Job) => void }) {
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<ReplyKind>(lista.tipo);
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function cambiar(abierto: boolean) {
    if (enviando) return;
    if (abierto) {
      setTipo(lista.tipo);
      setErr(null);
    }
    setOpen(abierto);
  }

  async function enviar() {
    setEnviando(true);
    setErr(null);
    try {
      await api.sendCompareReply(jobId, compareId, { texto, tipo });
    } catch (e) {
      setErr(errorMessage(e));
      setEnviando(false);
      return;
    }
    setEnviando(false);
    setOpen(false);
    toast.success("Respuesta enviada.");
    // la cabecera muestra la etapa nueva y la tarjeta, el último envío
    try {
      onJob(await api.getJob(jobId));
    } catch {
      // el envío ya salió; la página se pone al día en la próxima lectura
    }
  }

  const filas: Array<[string, string]> = [
    ["Para", lista.para ?? ""],
    ["Copia", lista.cc],
    ["Responder a", lista.responderA],
    ["Remitente", lista.remitente],
    ["Asunto", lista.asuntos[tipo]],
  ];

  return (
    <AlertDialog open={open} onOpenChange={cambiar}>
      <Button onClick={() => cambiar(true)}>
        <Send data-icon="inline-start" aria-hidden /> Enviar respuesta
      </Button>
      <AlertDialogContent className="max-h-[90svh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Enviar respuesta</AlertDialogTitle>
          <AlertDialogDescription>Revisa a quién va y elige el tipo de respuesta. Al enviar, el correo sale y no se puede deshacer.</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label id="tipo-respuesta" className="font-semibold text-primary">
              Tipo de respuesta
            </Label>
            <RadioGroup aria-labelledby="tipo-respuesta" value={tipo} onValueChange={(v) => setTipo(v as ReplyKind)} disabled={enviando} className="flex flex-wrap gap-4">
              {TIPOS_RESPUESTA.map((t) => (
                <div key={t.value} className="flex items-center gap-2">
                  <RadioGroupItem id={`tipo-${t.value}`} value={t.value} />
                  <Label htmlFor={`tipo-${t.value}`}>{t.label}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          <dl className="grid gap-2 text-sm">
            {filas.map(([etiqueta, valor]) => (
              <div key={etiqueta} className="flex min-w-0 flex-col sm:flex-row sm:gap-2">
                <dt className="shrink-0 font-semibold text-primary sm:w-28">{etiqueta}</dt>
                <dd className="min-w-0 break-all text-muted-foreground">{valor}</dd>
              </div>
            ))}
          </dl>
          {err ? (
            <Alert variant="destructive">
              <AlertDescription>{err}</AlertDescription>
            </Alert>
          ) : null}
        </div>
        <AlertDialogFooter className="flex-wrap">
          <AlertDialogCancel disabled={enviando}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={enviando}
            onClick={(e) => {
              e.preventDefault();
              void enviar();
            }}
          >
            {enviando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : <Send data-icon="inline-start" aria-hidden />}
            {enviando ? "Enviando…" : "Enviar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
