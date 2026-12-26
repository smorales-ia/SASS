"use client";

import { useState } from "react";
import { api, type SavedEquivalence } from "@capabase/core/client";
import { Loader2, Repeat2 } from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/app/states";
import { useSession } from "@/components/session-provider";
import { shownValue, type PackField } from "@/lib/field-values";
import { errorMessage } from "@/lib/format";
import { TEXTOS as SEGUIMIENTO } from "@/lib/seguimiento";
import { useResource } from "@/lib/use-resource";

/** Textos de las equivalencias guardadas (#67 RF-82 · Respuesta P2 y S10) */
const TEXTOS = {
  titulo: "Equivalencias guardadas",
  vacio: "No hay equivalencias guardadas.",
  dato: "Dato",
  leido: "Valor leído",
  nuevo: "Valor nuevo",
  quitar: "Quitar",
  quitando: "Quitando…",
  quitarTexto: "Se dejará de aplicar en las próximas lecturas.",
};

/**
 * #67 RF-82 · en Configuración › Documentos: las equivalencias aceptadas de la empresa, para todo rol, con el dato, el
 * valor leído y el valor nuevo. «Quitar» (con confirmación) solo con rol de edición. El texto vacío sale solo tras una
 * lectura que terminó bien con la lista vacía; si falla, el error y nada más (skill `reglas-proyecto` §Mensajes)
 */
export function EquivalenciasGuardadas() {
  const { pack, canEdit } = useSession();
  const lista = useResource(() => api.savedEquivalences(), []);
  const items = lista.data?.equivalences ?? [];
  const quitar = (id: string) => lista.setData((prev) => ({ equivalences: (prev?.equivalences ?? []).filter((x) => x.id !== id) }));

  return (
    <Card className="h-fit py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
          <Repeat2 className="size-4 text-link" aria-hidden /> {TEXTOS.titulo}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-5 pt-2">
        {lista.error ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage(lista.error)}</AlertDescription>
          </Alert>
        ) : !lista.data ? (
          <LoadingState label="Cargando…" className="py-4" />
        ) : items.length ? (
          <ul className="flex flex-col gap-3">
            {items.map((e) => (
              <Fila key={e.id} equivalencia={e} field={pack.fields.find((f) => f.key === e.field)} puedeQuitar={canEdit} onQuitada={() => quitar(e.id)} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{TEXTOS.vacio}</p>
        )}
      </CardContent>
    </Card>
  );
}

function Fila({
  equivalencia,
  field,
  puedeQuitar,
  onQuitada,
}: {
  equivalencia: SavedEquivalence;
  field: PackField | undefined;
  puedeQuitar: boolean;
  onQuitada: () => void;
}) {
  // los valores como en la revisión (`shownValue`): un sí/no sale «Sí»/«No», no su valor interno
  const filas: Array<[string, string]> = [
    [TEXTOS.dato, equivalencia.label],
    [TEXTOS.leido, shownValue(field, equivalencia.from)],
    [TEXTOS.nuevo, shownValue(field, equivalencia.to)],
  ];
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-md bg-muted p-3">
      <dl className="grid min-w-0 gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-3">
        {filas.map(([rotulo, valor]) => (
          <div key={rotulo} className="contents">
            <dt className="text-xs font-semibold text-primary sm:text-sm">{rotulo}</dt>
            <dd className="min-w-0 break-words text-muted-foreground">{valor}</dd>
          </div>
        ))}
      </dl>
      {puedeQuitar ? (
        <div className="flex flex-wrap gap-2">
          <Quitar equivalencia={equivalencia} onQuitada={onQuitada} />
        </div>
      ) : null}
    </li>
  );
}

/** «Quitar» pide confirmación; en vuelo, «Quitando…» con los dos botones deshabilitados; el error queda en el diálogo */
function Quitar({ equivalencia, onQuitada }: { equivalencia: SavedEquivalence; onQuitada: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [quitando, setQuitando] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function quitar() {
    setQuitando(true);
    setErr(null);
    try {
      await api.removeEquivalence(equivalencia.id);
    } catch (e) {
      setErr(errorMessage(e));
      setQuitando(false);
      return;
    }
    setQuitando(false);
    setAbierto(false);
    onQuitada();
  }

  return (
    <AlertDialog
      open={abierto}
      onOpenChange={(v) => {
        if (quitando) return;
        if (v) setErr(null);
        setAbierto(v);
      }}
    >
      {/* con el disparador del diálogo, al cerrarlo el foco vuelve a este botón */}
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-11 sm:h-8">
          {TEXTOS.quitar}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{TEXTOS.quitar}</AlertDialogTitle>
          <AlertDialogDescription>{TEXTOS.quitarTexto}</AlertDialogDescription>
        </AlertDialogHeader>
        {err ? (
          <Alert variant="destructive">
            <AlertDescription>{err}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter className="flex-wrap">
          {/* «Cancelar»: el texto que ya usa el nicho (`lib/seguimiento.ts`), importado y no reescrito */}
          <AlertDialogCancel className="h-11 sm:h-8" disabled={quitando}>
            {SEGUIMIENTO.cancelar}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-11 sm:h-8"
            disabled={quitando}
            onClick={(e) => {
              e.preventDefault();
              void quitar();
            }}
          >
            {quitando ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
            {quitando ? TEXTOS.quitando : TEXTOS.quitar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
