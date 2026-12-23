"use client";

import { useState } from "react";
import Link from "next/link";
import { api, type Job } from "@capabase/core/client";
import { AlertCircle, FileText, FileWarning, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TEXTOS_CRUCES, diferenciasPendientes, insumosDeOtraPersona, valorParaGuardar, type Diferencia, type InsumoDeOtraPersona } from "@/lib/cruces";
import type { PackField } from "@/lib/field-values";
import { errorMessage } from "@/lib/format";

/**
 * RF-64 · en la revisión: las diferencias entre documentos sin elegir («Usar este valor») y los insumos de otra persona
 * («Ir a los insumos» o «Confirmar que corresponde» con motivo). Sin permiso de edición, solo se listan.
 */
export function CrossChecks({ job, fields, canEdit, onChange }: { job: Job; fields: PackField[]; canEdit: boolean; onChange: (j: Job) => void }) {
  const diferencias = diferenciasPendientes(job, fields);
  const insumos = insumosDeOtraPersona(job);
  if (!diferencias.length && !insumos.length) return null;
  return (
    <div className="space-y-5">
      {diferencias.length ? (
        <section aria-labelledby="cruces-diferencias" className="space-y-3 rounded-xl border border-danger/30 bg-card p-4">
          <div className="space-y-1">
            <h2 id="cruces-diferencias" className="flex items-center gap-2 text-lg font-bold text-primary">
              <Scale className="size-4 shrink-0 text-danger" aria-hidden /> {TEXTOS_CRUCES.tituloDiferencias}
            </h2>
            <p className="text-sm text-muted-foreground">{TEXTOS_CRUCES.ayudaDiferencias}</p>
          </div>
          <ul className="space-y-3">
            {diferencias.map((d) => (
              <DiferenciaItem key={d.campo} job={job} diferencia={d} campo={fields.find((f) => f.key === d.campo)!} canEdit={canEdit} onChange={onChange} />
            ))}
          </ul>
        </section>
      ) : null}

      {insumos.length ? (
        <section aria-labelledby="cruces-otra-persona" className="space-y-3 rounded-xl border border-danger/30 bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <h2 id="cruces-otra-persona" className="flex items-center gap-2 text-lg font-bold text-primary">
                <FileWarning className="size-4 shrink-0 text-danger" aria-hidden /> {TEXTOS_CRUCES.tituloOtraPersona}
              </h2>
              <p className="text-sm text-muted-foreground">{TEXTOS_CRUCES.ayudaOtraPersona}</p>
            </div>
            {canEdit ? (
              <Button asChild variant="outline">
                <Link href={`/operaciones/${job.id}/insumos`}>{TEXTOS_CRUCES.irInsumos}</Link>
              </Button>
            ) : null}
          </div>
          <ul className="space-y-2">
            {insumos.map((i) => (
              <InsumoItem key={i.fileId} job={job} insumo={i} canEdit={canEdit} onChange={onChange} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function DiferenciaItem({ job, diferencia, campo, canEdit, onChange }: { job: Job; diferencia: Diferencia; campo: PackField; canEdit: boolean; onChange: (j: Job) => void }) {
  const [enVuelo, setEnVuelo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function usar(valor: string) {
    setEnVuelo(valor);
    setError(null);
    try {
      onChange(await api.reviewFields(job.id, { [diferencia.campo]: { value: valorParaGuardar(campo, valor), confirmed: true } }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEnVuelo(null);
    }
  }

  return (
    <li className="space-y-2 rounded-lg border border-border p-3">
      <p className="text-sm font-semibold text-primary">{diferencia.etiqueta}</p>
      <ul className="space-y-2">
        {diferencia.opciones.map((o) => (
          <li key={o.valor} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-medium text-foreground">{o.mostrado}</p>
              <p className="flex min-w-0 items-start gap-1 text-xs text-muted-foreground">
                <FileText className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{o.archivos.join(", ")}</span>
              </p>
            </div>
            {canEdit ? (
              <Button variant="outline" size="sm" disabled={enVuelo !== null} aria-label={`${TEXTOS_CRUCES.usar}: ${o.mostrado}`} onClick={() => void usar(o.valor)}>
                {enVuelo === o.valor ? TEXTOS_CRUCES.usando : TEXTOS_CRUCES.usar}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="flex items-start gap-1 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
        </p>
      ) : null}
    </li>
  );
}

function InsumoItem({ job, insumo, canEdit, onChange }: { job: Job; insumo: InsumoDeOtraPersona; canEdit: boolean; onChange: (j: Job) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [enVuelo, setEnVuelo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idMotivo = `motivo-${insumo.fileId}`;
  const detalle = insumo.rut ? `${insumo.archivo} · RUT ${insumo.rut}` : insumo.archivo;

  async function confirmar() {
    setEnVuelo(true);
    setError(null);
    try {
      const j = await api.confirmFileIdentity(job.id, insumo.fileId, motivo.trim());
      setAbierto(false);
      setMotivo("");
      onChange(j);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEnVuelo(false);
    }
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-foreground">{insumo.archivo}</p>
        {insumo.rut ? <p className="text-xs text-muted-foreground">RUT {insumo.rut}</p> : null}
      </div>
      {canEdit ? (
        <Dialog
          open={abierto}
          onOpenChange={(o) => {
            if (enVuelo) return;
            setAbierto(o);
            setError(null);
          }}
        >
          <Button variant="outline" size="sm" onClick={() => setAbierto(true)}>
            {TEXTOS_CRUCES.confirmarAbrir}
          </Button>
          <DialogContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (motivo.trim() && !enVuelo) void confirmar();
              }}
            >
              <DialogHeader>
                <DialogTitle>{TEXTOS_CRUCES.dialogoTitulo}</DialogTitle>
                <DialogDescription className="break-words">{detalle}</DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor={idMotivo}>{TEXTOS_CRUCES.motivo}</Label>
                <Textarea id={idMotivo} value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={4} maxLength={500} disabled={enVuelo} aria-invalid={!!error || undefined} />
              </div>
              {error ? (
                <p role="alert" className="flex items-start gap-1 text-sm text-danger">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
                </p>
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={enVuelo} onClick={() => setAbierto(false)}>
                  {TEXTOS_CRUCES.cancelar}
                </Button>
                <Button type="submit" variant="brand" disabled={!motivo.trim() || enVuelo}>
                  {enVuelo ? TEXTOS_CRUCES.confirmando : TEXTOS_CRUCES.confirmar}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
    </li>
  );
}
