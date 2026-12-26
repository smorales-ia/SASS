"use client";

import { useState } from "react";
import Link from "next/link";
import { api, type Job, type PreparedSend } from "@capabase/core/client";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDateTime } from "@/lib/format";
import { TEXTOS as SEGUIMIENTO } from "@/lib/seguimiento";
import { useResource } from "@/lib/use-resource";

/** Textos del envío a la notaría (#67 RF-81 · S7) */
const TEXTOS = {
  boton: "Enviar a la notaría",
  titulo: "Enviar a la notaría",
  notaria: "Notaría",
  texto: "Texto del correo",
  copia: "Copia",
  responderA: "Responder a",
  remitente: "Remitente",
  asunto: "Asunto",
  adjunto: "Adjunto",
  enviar: "Enviar",
  enviando: "Enviando…",
  enviado: "Correo enviado a la notaría.",
  /** «No hay notarías con correo. Agrega una en Mantenedores.», con «Mantenedores» como enlace */
  sinNotarias: "No hay notarías con correo. Agrega una en ",
  mantenedores: "Mantenedores",
};

/** «Enviada a <notaría> el <fecha> por <persona>»: el último envío de la operación */
const filaEnvio = (e: NonNullable<Job["envios"]>[number]) => `Enviada a ${e.destinoNombre} el ${formatDateTime(e.en)} por ${e.por}`;

/**
 * #67 RF-81 · en la tarjeta «Escritura generada»: el último envío para todo rol y, con rol de edición, una plantilla con
 * envío y la operación en `generada`, el botón «Enviar a la notaría». El botón no aparece si el `GET` dice que no está
 * aprobada o que no hay correo configurado (el documento se descarga como hoy). El diálogo muestra a quién va, el sobre y
 * el texto editable; confirmar envía (Regla D, ADR-010)
 */
export function EnviarDocumento({ job, onJob }: { job: Job; onJob: (j: Job) => void }) {
  const { pack, canEdit } = useSession();
  const conEnvio = !!pack.templates.find((t) => t.id === job.templateId)?.send;
  const puede = canEdit && conEnvio && job.status === "generada";
  const preparado = useResource<PreparedSend | null>(() => (puede ? api.prepareSend(job.id) : Promise.resolve(null)), [job.id, puede, job.updatedAt]);
  const ultimo = job.envios?.at(-1);
  const motivo = preparado.data?.motivo ?? null;
  const conBoton = puede && !!preparado.data && motivo !== "sin_correo" && motivo !== "sin_aprobar";
  // si no se pudo saber si se envía (sin red o un error), se dice; nunca se deja la tarjeta como si no hubiera envío
  const errorPreparar = puede && preparado.error ? errorMessage(preparado.error) : null;

  if (!ultimo && !conBoton && !errorPreparar) return null;
  return (
    <div className="flex flex-col gap-2">
      {conBoton && preparado.data ? <Dialogo job={job} preparado={preparado.data} onJob={onJob} /> : null}
      {errorPreparar ? (
        <Alert variant="destructive">
          <AlertDescription>{errorPreparar}</AlertDescription>
        </Alert>
      ) : null}
      {ultimo ? <p className="text-xs break-words text-muted-foreground">{filaEnvio(ultimo)}</p> : null}
    </div>
  );
}

function Dialogo({ job, preparado, onJob }: { job: Job; preparado: PreparedSend; onJob: (j: Job) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [destinoId, setDestinoId] = useState("");
  const [texto, setTexto] = useState(preparado.texto);
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const sinNotarias = preparado.motivo === "sin_destinatarios" || !preparado.destinatarios.length;
  const listo = !sinNotarias && !!destinoId && !!texto.trim();

  async function enviar() {
    setEnviando(true);
    setErr(null);
    try {
      await api.sendOutput(job.id, { destinoId, texto });
    } catch (e) {
      setErr(errorMessage(e));
      setEnviando(false);
      return;
    }
    setEnviando(false);
    setAbierto(false);
    toast.success(TEXTOS.enviado);
    try {
      onJob(await api.getJob(job.id));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const sobre: Array<[string, string | null]> = [
    [TEXTOS.copia, preparado.cc],
    [TEXTOS.responderA, preparado.responderA],
    [TEXTOS.remitente, preparado.remitente],
    [TEXTOS.asunto, preparado.asunto],
    [TEXTOS.adjunto, preparado.adjunto],
  ];

  return (
    <AlertDialog
      open={abierto}
      onOpenChange={(v) => {
        if (enviando) return;
        if (v) {
          setErr(null);
          setDestinoId("");
          setTexto(preparado.texto);
        }
        setAbierto(v);
      }}
    >
      {/* con el disparador del diálogo, al cerrarlo el foco vuelve a este botón */}
      <AlertDialogTrigger asChild>
        <Button variant="brand" className="h-11 w-full sm:h-9">
          <Send data-icon="inline-start" aria-hidden /> {TEXTOS.boton}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg" aria-describedby={undefined}>
        <AlertDialogHeader>
          <AlertDialogTitle>{TEXTOS.titulo}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="flex min-w-0 flex-col gap-4 text-sm">
          {sinNotarias ? (
            <p className="break-words text-muted-foreground">
              {TEXTOS.sinNotarias}
              <Link href="/mantenedores" className="font-medium text-link hover:underline">
                {TEXTOS.mantenedores}
              </Link>
              .
            </p>
          ) : (
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor={`envio-notaria-${job.id}`}>{TEXTOS.notaria}</Label>
              <Select value={destinoId} onValueChange={setDestinoId} disabled={enviando}>
                {/* alto de 44 px en el teléfono y la notaría con su correo completa, sin recortar: es a quien sale el envío */}
                <SelectTrigger
                  id={`envio-notaria-${job.id}`}
                  className="w-full min-w-0 text-left whitespace-normal data-[size=default]:h-auto data-[size=default]:min-h-11 sm:data-[size=default]:min-h-8 *:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:break-all"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {preparado.destinatarios.map((d) => (
                    <SelectItem key={d.id} value={d.id} className="break-all whitespace-normal">
                      {`${d.nombre} · ${d.correo}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor={`envio-texto-${job.id}`}>{TEXTOS.texto}</Label>
            <Textarea id={`envio-texto-${job.id}`} value={texto} onChange={(e) => setTexto(e.target.value)} disabled={enviando} rows={6} />
          </div>
          <dl className="grid min-w-0 gap-2 rounded-md bg-muted p-3 text-xs sm:grid-cols-[auto_1fr] sm:gap-x-3">
            {sobre.map(([rotulo, valor]) => (
              <div key={rotulo} className="contents">
                <dt className="font-semibold text-primary">{rotulo}</dt>
                <dd className="min-w-0 break-all text-muted-foreground">{valor ?? ""}</dd>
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
          <AlertDialogCancel className="h-11 sm:h-8" disabled={enviando}>
            {SEGUIMIENTO.cancelar}
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-11 sm:h-8"
            disabled={enviando || !listo}
            onClick={(e) => {
              e.preventDefault();
              void enviar();
            }}
          >
            {enviando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
            {enviando ? TEXTOS.enviando : TEXTOS.enviar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
