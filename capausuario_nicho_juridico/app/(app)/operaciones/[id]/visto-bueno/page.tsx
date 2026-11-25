"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { api, type CompareResult, type Job } from "@capabase/core/client";
import { CheckCircle2, ClipboardCheck, Copy, FileSearch, HelpCircle, Loader2, Mail, ShieldCheck, Upload, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { OperationHeader } from "@/components/app/operation-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDateTime } from "@/lib/format";
import { useJob } from "@/lib/use-job";
import { cn } from "@/lib/utils";

const STATUS_UI = {
  match: { label: "Calza", icon: CheckCircle2, cls: "bg-success-soft text-success border-success/30" },
  mismatch: { label: "No calza", icon: XCircle, cls: "bg-danger-soft text-danger border-danger/30" },
  unreadable: { label: "No se pudo leer", icon: HelpCircle, cls: "bg-warning-soft text-warning border-warning/30" },
} as const;

export default function VistoBuenoPage() {
  const { id, job, error, loading, reload, setData } = useJob();
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: job?.name ?? "Operación", href: `/operaciones/${id}` }, { label: "Visto bueno" }]);

  if (error && !job) return <ErrorState title="No pudimos abrir esta operación" error={error} onRetry={() => void reload()} />;
  if (loading && !job) return <LoadingState label="Abriendo la operación…" />;
  if (!job) return null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <OperationHeader job={job} current="visto-bueno" />
      {!job.outputs.length ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Primero genera la escritura"
          description="El visto bueno coteja el borrador de la notaría contra los datos que aprobaste. Esta operación todavía no tiene datos aprobados."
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
  const { canEdit } = useSession();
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
      const r = await api.compare(job.id, f, "visto-bueno");
      setResult(r);
      onJob(await api.getJob(job.id));
      toast(r.allMatch ? "Todo calza. Revisa la respuesta propuesta." : "Hay diferencias. Revisa las observaciones propuestas.");
    } catch (e) {
      setErr(errorMessage(e, "No pudimos cotejar el borrador."));
    } finally {
      setRunning(false);
    }
  }

  const previous = [...job.comparisons].reverse();
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-6">
        {canEdit ? (
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg font-semibold">Borrador de la notaría</CardTitle>
              <CardDescription>Sube el borrador que te enviaron para el visto bueno (PDF o Word). Se coteja dato por dato contra lo que aprobaste.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div
                role="button"
                tabIndex={0}
                aria-label="Elegir el borrador de la notaría"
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
                  "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  dragging ? "border-brand bg-brand/5" : "border-border hover:bg-muted/50",
                  running && "cursor-wait opacity-70",
                )}
              >
                {running ? <Loader2 className="size-6 animate-spin text-brand" aria-hidden /> : <Upload className="size-6 text-muted-foreground" aria-hidden />}
                <p className="text-sm font-medium" role={running ? "status" : undefined}>
                  {running ? `Cotejando ${file?.name ?? "el borrador"}…` : "Arrastra aquí el borrador o haz clic para elegirlo"}
                </p>
                <p className="text-xs text-muted-foreground">PDF o Word (.docx)</p>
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
                <Alert variant="destructive">
                  <AlertDescription>{err}</AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {result ? <ResultView key={result.id} job={job} result={result} /> : (
          <EmptyState icon={FileSearch} title="Sin cotejos todavía" description="Cuando subas el borrador verás aquí cada dato: lo esperado, lo que dice el borrador y si calza." />
        )}
      </div>

      <aside className="space-y-4">
        <Card size="sm" className="bg-ink text-ink-foreground ring-0">
          <CardContent className="flex gap-2 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
            <p>El sistema no envía nada por su cuenta. Tú revisas la respuesta, la ajustas y la envías desde tu correo.</p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">Cotejos anteriores</CardTitle>
          </CardHeader>
          <CardContent>
            {previous.length ? (
              <ul className="space-y-1">
                {previous.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setResult(c)}
                      aria-pressed={result?.id === c.id}
                      className={cn("w-full rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", result?.id === c.id && "bg-muted")}
                    >
                      <span className="block truncate font-medium">{c.fileName}</span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {c.allMatch ? <CheckCircle2 className="size-3 text-success" aria-hidden /> : <XCircle className="size-3 text-danger" aria-hidden />}
                        {c.allMatch ? "Todo calza" : `${c.items.filter((i) => i.status !== "match").length} diferencias`} · {formatDateTime(c.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Aún no hay cotejos para esta operación.</p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

function ResultView({ job, result }: { job: Job; result: CompareResult }) {
  const [reply, setReply] = useState(result.reply);
  const diffs = result.items.filter((i) => i.status !== "match").length;
  const to = job.selectionSnapshots?.mutuarias?.correoVistoBueno ?? "";
  const subject = `${result.allMatch ? "Visto bueno" : "Observaciones al borrador"} · ${job.name}`;
  const mailto = `mailto:${to.replace(/[^\w.+@-]/g, "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(reply)}`;

  return (
    <div className="space-y-6">
      <Alert className={result.allMatch ? "border-success/30 bg-success-soft" : "border-danger/30 bg-danger-soft"}>
        {result.allMatch ? <CheckCircle2 className="text-success" aria-hidden /> : <XCircle className="text-danger" aria-hidden />}
        <AlertTitle className={result.allMatch ? "text-success" : "text-danger"}>
          {result.allMatch ? "Todo calza con los datos aprobados" : `${diffs} ${diffs === 1 ? "elemento no calza" : "elementos no calzan"} o no se pudieron leer`}
        </AlertTitle>
        <AlertDescription>
          {result.fileName} · cotejado {formatDateTime(result.createdAt)}
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="font-heading text-lg font-semibold">Cotejo elemento por elemento</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Dato</TableHead>
                  <TableHead>Valor esperado</TableHead>
                  <TableHead>Lo que dice el borrador</TableHead>
                  <TableHead className="pr-4">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.items.map((it) => {
                  const ui = STATUS_UI[it.status];
                  return (
                    <TableRow key={it.key} className={cn(it.status === "mismatch" && "bg-danger-soft/50")}>
                      <TableCell className="pl-4 font-medium whitespace-normal">{it.label}</TableCell>
                      <TableCell className="whitespace-normal tabular-nums">{it.expected}</TableCell>
                      <TableCell className="whitespace-normal tabular-nums" title={it.quote}>
                        {it.found ?? <span className="text-muted-foreground">No encontrado</span>}
                      </TableCell>
                      <TableCell className="pr-4">
                        <Badge variant="outline" className={ui.cls}>
                          <ui.icon aria-hidden /> {ui.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <ul className="divide-y md:hidden">
            {result.items.map((it) => {
              const ui = STATUS_UI[it.status];
              return (
                <li key={it.key} className="space-y-1 px-4 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{it.label}</span>
                    <Badge variant="outline" className={ui.cls}>
                      <ui.icon aria-hidden /> {ui.label}
                    </Badge>
                  </div>
                  <p>
                    <span className="text-muted-foreground">Esperado: </span>
                    {it.expected}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Borrador: </span>
                    {it.found ?? "No encontrado"}
                  </p>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold">
            <Label htmlFor="reply" className="font-heading text-lg font-semibold">
              Respuesta propuesta
            </Label>
            {result.replyMode === "dynamic" ? (
              <Badge variant="outline" className="border-gold/50 bg-gold-soft text-gold-ink">
                Borrador sugerido
              </Badge>
            ) : null}
          </CardTitle>
          <CardDescription>Ajústala a tu gusto antes de enviarla. Se responde en la misma cadena de correo de la mutuaria.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea id="reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={9} className="min-h-40 font-serif text-[0.9rem] leading-relaxed" />
          <div className="flex flex-wrap gap-2">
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
              <Copy aria-hidden /> Copiar respuesta
            </Button>
            <Button asChild variant="brand">
              <a href={mailto}>
                <Mail aria-hidden /> Abrir en mi correo
              </a>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            “Abrir en mi correo” prepara un mensaje nuevo en tu programa de correo{to ? ` dirigido a ${to}` : ""}; nada se envía hasta que tú lo hagas.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
