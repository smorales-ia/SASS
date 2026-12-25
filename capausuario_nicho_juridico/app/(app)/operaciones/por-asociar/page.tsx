"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api, type InboxItem, type JobSummary } from "@capabase/core/client";
import { Copy, Inbox, Link2, Loader2, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDateTime } from "@/lib/format";
import { textoAsociando, textoBotonAsociar, textoMotivo } from "@/lib/por-asociar";
import { useResource } from "@/lib/use-resource";

/**
 * #66 RF-69 · «Por asociar»: los correos de visto bueno que llegaron a la dirección del estudio y no se asociaron solos a
 * una operación (sin adjunto, sin coincidencia o con varias). Una persona con rol de edición los asocia o los descarta;
 * un lector solo los ve. Tarjetas apiladas, también a 375 px
 */
export default function PorAsociarPage() {
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: "Por asociar" }]);
  const { canEdit } = useSession();
  const bandeja = useResource(() => api.inbox());
  const [quitados, setQuitados] = useState<string[]>([]);
  const items = (bandeja.data?.items ?? []).filter((i) => !quitados.includes(i.id));
  const inactivo = bandeja.error instanceof ApiError && bandeja.error.status === 404;

  return (
    <div className="space-y-6">
      <PageHeader title="Por asociar" description="Correos de visto bueno que llegaron al estudio y no se asociaron solos a una operación." />
      {bandeja.loading && !bandeja.data && !bandeja.error ? (
        <LoadingState label="Cargando los correos…" />
      ) : inactivo ? (
        <EmptyState icon={Inbox} title="El correo de entrada no está activo." description="Sube el borrador en el cotejo de cada operación." />
      ) : bandeja.error ? (
        <ErrorState title="No pudimos cargar los correos por asociar" error={bandeja.error} onRetry={() => void bandeja.reload()} />
      ) : bandeja.data ? (
        <>
          <Direccion address={bandeja.data.address} />
          {!canEdit ? (
            <p role="note" className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              Tu rol es de solo lectura: puedes ver estos correos, pero no asociarlos ni descartarlos.
            </p>
          ) : null}
          {items.length ? (
            <ul className="flex flex-col gap-3">
              {items.map((item) => (
                <li key={item.id}>
                  <Tarjeta item={item} canEdit={canEdit} onQuitar={() => setQuitados((q) => [...q, item.id])} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Inbox} title="No hay correos por asociar." />
          )}
        </>
      ) : null}
    </div>
  );
}

function Direccion({ address }: { address: string }) {
  async function copiar() {
    try {
      await navigator.clipboard.writeText(address);
      toast.success("Dirección copiada.");
    } catch {
      toast.error("No pudimos copiar. Selecciona el texto y cópialo a mano.");
    }
  }
  return (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Reenvía a esta dirección los correos de visto bueno:</p>
          <p className="mt-1 font-mono text-sm font-semibold break-all text-primary">{address}</p>
        </div>
        <Button variant="outline" className="shrink-0" onClick={() => void copiar()}>
          <Copy data-icon="inline-start" aria-hidden /> Copiar dirección
        </Button>
      </CardContent>
    </Card>
  );
}

function Tarjeta({ item, canEdit, onQuitar }: { item: InboxItem; canEdit: boolean; onQuitar: () => void }) {
  const conAdjunto = !!item.attachmentName;
  return (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold break-words text-primary">{item.subject}</p>
          <p className="text-sm break-all text-muted-foreground">{item.from}</p>
          <p className="text-xs break-words text-muted-foreground">
            {formatDateTime(item.receivedAt)} · {item.attachmentName ?? "Sin adjunto"}
          </p>
          <p className="text-sm text-foreground">{textoMotivo(item.reason)}</p>
        </div>
        {canEdit ? <Acciones item={item} conAdjunto={conAdjunto} onQuitar={onQuitar} /> : null}
      </CardContent>
    </Card>
  );
}

/** Asociar a una operación (con adjunto, también coteja) o descartar; Regla D en los dos */
function Acciones({ item, conAdjunto, onQuitar }: { item: InboxItem; conAdjunto: boolean; onQuitar: () => void }) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [debounced, setDebounced] = useState("");
  const [jobId, setJobId] = useState("");
  const [asociando, setAsociando] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [descartando, setDescartando] = useState(false);
  const [errDescartar, setErrDescartar] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(busqueda.trim()), 300);
    return () => window.clearTimeout(t);
  }, [busqueda]);
  const operaciones = useResource<JobSummary[]>(() => api.listJobs({ q: debounced, template: "escritura", pageSize: 20 }).then((r) => r.items), [debounced]);

  async function asociar() {
    if (!jobId) return;
    setAsociando(true);
    setErr(null);
    try {
      const r = await api.associateInboxMail(item.id, jobId);
      // con adjunto el éxito lleva al cotejo: el botón sigue en vuelo hasta que la pantalla cambie
      if (r.comparison) {
        router.push(`/operaciones/${r.jobId}/visto-bueno`);
        return;
      }
      setAsociando(false);
      toast.success("Correo asociado a la operación.");
      onQuitar();
    } catch (e) {
      setErr(errorMessage(e));
      setAsociando(false);
    }
  }

  async function descartar() {
    setDescartando(true);
    setErrDescartar(null);
    try {
      await api.discardInboxMail(item.id);
    } catch (e) {
      setErrDescartar(errorMessage(e));
      setDescartando(false);
      return;
    }
    setDescartando(false);
    setAbierto(false);
    onQuitar();
  }

  const ocupado = asociando || descartando;
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Label htmlFor={`buscar-${item.id}`} className="text-xs">
            Buscar la operación
          </Label>
          <Input id={`buscar-${item.id}`} type="search" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setJobId(""); }} disabled={ocupado} className="h-10" />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <Label htmlFor={`operacion-${item.id}`} className="text-xs">
            Operación
          </Label>
          <Select value={jobId} onValueChange={setJobId} disabled={ocupado}>
            <SelectTrigger id={`operacion-${item.id}`} className="w-full">
              <SelectValue placeholder="Elige la operación" />
            </SelectTrigger>
            <SelectContent position="popper">
              {(operaciones.data ?? []).map((j) => (
                <SelectItem key={j.id} value={j.id}>
                  {j.name} · {j.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {operaciones.error ? <p className="text-xs text-destructive">{errorMessage(operaciones.error)}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="brand" onClick={() => void asociar()} disabled={!jobId || ocupado}>
          {asociando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : <Link2 data-icon="inline-start" aria-hidden />}
          {asociando ? textoAsociando(conAdjunto) : textoBotonAsociar(conAdjunto)}
        </Button>
        <AlertDialog
          open={abierto}
          onOpenChange={(v) => {
            if (descartando) return;
            if (v) setErrDescartar(null);
            setAbierto(v);
          }}
        >
          <Button variant="outline" onClick={() => setAbierto(true)} disabled={ocupado}>
            <Trash2 data-icon="inline-start" aria-hidden /> Descartar
          </Button>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Descartar este correo?</AlertDialogTitle>
              <AlertDialogDescription>Se borra el correo y su adjunto. No se puede deshacer.</AlertDialogDescription>
            </AlertDialogHeader>
            {errDescartar ? (
              <Alert variant="destructive">
                <AlertDescription>{errDescartar}</AlertDescription>
              </Alert>
            ) : null}
            <AlertDialogFooter className="flex-wrap">
              <AlertDialogCancel disabled={descartando}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={descartando}
                onClick={(e) => {
                  e.preventDefault();
                  void descartar();
                }}
              >
                {descartando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
                {descartando ? "Descartando…" : "Descartar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {err ? (
        <Alert variant="destructive">
          <AlertDescription>{err}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
