"use client";

import { useState } from "react";
import { api, type NewTrackingLink, type TrackingLink } from "@capabase/core/client";
import { Copy, Link2, Loader2 } from "lucide-react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState, LoadingState } from "@/components/app/states";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";
import { TEXTOS, filaEnlace, urlCompleta } from "@/lib/seguimiento";
import { useResource } from "@/lib/use-resource";

/** El texto que ya usa la app cuando el navegador no deja copiar */
const NO_SE_COPIO = "No pudimos copiar. Selecciona el texto y cópialo a mano.";

/**
 * #66 RF-73 · «Seguimiento por enlace» en el detalle de la operación: la lista de enlaces vigentes para todo rol; crear,
 * copiar y anular solo con rol de edición (Regla D; anular pide confirmación). El enlace completo se muestra una sola
 * vez, al crearlo. Sin tablas: filas apiladas, también a 375 px
 */
export function SeguimientoEnlaces({ jobId }: { jobId: string }) {
  const { canEdit } = useSession();
  const enlaces = useResource(() => api.trackingLinks(jobId), [jobId]);
  const [creando, setCreando] = useState(false);
  const [errCrear, setErrCrear] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState<NewTrackingLink | null>(null);

  async function crear() {
    setCreando(true);
    setErrCrear(null);
    try {
      const enlace = await api.createTrackingLink(jobId);
      setNuevo({ ...enlace, url: urlCompleta(enlace.url, window.location.origin) });
      enlaces.setData((prev) => ({ items: [{ id: enlace.id, creado: enlace.creado, vence: enlace.vence }, ...(prev?.items ?? [])] }));
      toast.success(TEXTOS.creado);
    } catch (e) {
      setErrCrear(errorMessage(e));
    } finally {
      setCreando(false);
    }
  }

  async function copiar(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(TEXTOS.copiado);
    } catch {
      toast.error(NO_SE_COPIO);
    }
  }

  function quitar(id: string) {
    enlaces.setData((prev) => ({ items: (prev?.items ?? []).filter((x) => x.id !== id) }));
    if (nuevo?.id === id) setNuevo(null);
  }

  const items = enlaces.data?.items ?? [];
  return (
    <Card className="py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
          <Link2 className="size-4 text-link" aria-hidden /> {TEXTOS.titulo}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{TEXTOS.descripcion}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-5 pt-2">
        {canEdit ? (
          <div className="flex flex-col gap-3">
            <Button variant="brand" className="h-11 sm:h-8 w-fit" onClick={() => void crear()} disabled={creando}>
              {creando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : <Link2 data-icon="inline-start" aria-hidden />}
              {creando ? TEXTOS.creando : TEXTOS.crear}
            </Button>
            {errCrear ? (
              <Alert variant="destructive">
                <AlertDescription>{errCrear}</AlertDescription>
              </Alert>
            ) : null}
            {nuevo ? (
              <div className="flex flex-col gap-2 rounded-md border border-border bg-muted p-3">
                <Label htmlFor={`enlace-${nuevo.id}`} className="text-xs">
                  {TEXTOS.etiqueta}
                </Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input id={`enlace-${nuevo.id}`} readOnly value={nuevo.url} onFocus={(e) => e.currentTarget.select()} className="h-11 sm:h-8 min-w-0 font-mono text-xs" />
                  <Button variant="outline" className="h-11 sm:h-8 shrink-0" onClick={() => void copiar(nuevo.url)}>
                    <Copy data-icon="inline-start" aria-hidden /> {TEXTOS.copiar}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{TEXTOS.ayuda}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {enlaces.error ? (
          <ErrorState title={TEXTOS.errorCarga} error={enlaces.error} onRetry={() => void enlaces.reload()} />
        ) : enlaces.loading && !enlaces.data ? (
          <LoadingState label="Cargando…" className="py-4" />
        ) : items.length ? (
          <ul className="flex flex-col divide-y divide-border">
            {items.map((enlace) => (
              <li key={enlace.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 text-sm break-words text-primary">{filaEnlace(enlace)}</span>
                {canEdit ? <Anular jobId={jobId} enlace={enlace} onAnulado={() => quitar(enlace.id)} /> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{TEXTOS.vacio}</p>
        )}
      </CardContent>
    </Card>
  );
}

/** Anular un enlace: pide confirmación; en vuelo, «Anulando…»; el error queda en el diálogo */
function Anular({ jobId, enlace, onAnulado }: { jobId: string; enlace: TrackingLink; onAnulado: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [anulando, setAnulando] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function anular() {
    setAnulando(true);
    setErr(null);
    try {
      await api.revokeTrackingLink(jobId, enlace.id);
    } catch (e) {
      setErr(errorMessage(e));
      setAnulando(false);
      return;
    }
    setAnulando(false);
    setAbierto(false);
    toast.success(TEXTOS.anulado);
    onAnulado();
  }

  return (
    <AlertDialog
      open={abierto}
      onOpenChange={(v) => {
        if (anulando) return;
        if (v) setErr(null);
        setAbierto(v);
      }}
    >
      <Button variant="outline" size="sm" className="h-11 sm:h-8" onClick={() => setAbierto(true)}>
        {TEXTOS.anular}
      </Button>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{TEXTOS.anularTitulo}</AlertDialogTitle>
          <AlertDialogDescription>{TEXTOS.anularTexto}</AlertDialogDescription>
        </AlertDialogHeader>
        {err ? (
          <Alert variant="destructive">
            <AlertDescription>{err}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter className="flex-wrap">
          <AlertDialogCancel className="h-11 sm:h-8" disabled={anulando}>
            {TEXTOS.cancelar}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-11 sm:h-8"
            disabled={anulando}
            onClick={(e) => {
              e.preventDefault();
              void anular();
            }}
          >
            {anulando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
            {anulando ? TEXTOS.anulando : TEXTOS.anularConfirmar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
