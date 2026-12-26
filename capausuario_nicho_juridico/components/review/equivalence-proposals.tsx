"use client";

import { useState } from "react";
import { api, type EquivalenceProposal } from "@capabase/core/client";
import { Loader2, Repeat2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/session-provider";
import { shownValue, type PackField } from "@/lib/field-values";
import { errorMessage } from "@/lib/format";
import { useResource } from "@/lib/use-resource";

/** Textos de las correcciones que se repiten (#67 RF-82 · S10) */
const TEXTOS = {
  titulo: "Correcciones que se repiten",
  ayuda: "Guárdalo como equivalencia de la empresa y se aplicará en las próximas lecturas.",
  guardar: "Guardar equivalencia",
  guardando: "Guardando…",
  descartar: "Descartar",
  descartando: "Descartando…",
  guardada: "Equivalencia guardada. Se aplicará en las próximas lecturas.",
  descartada: "Propuesta descartada.",
};

/** Los valores se muestran como en la revisión (`shownValue`): un sí/no sale «Sí»/«No», no su valor interno */
const frase = (p: EquivalenceProposal, field: PackField | undefined) =>
  `Corregiste tres veces «${shownValue(field, p.from)}» por «${shownValue(field, p.to)}» en ${p.label}.`;

/**
 * #67 RF-82 · en la revisión de datos, con rol de edición: las propuestas de equivalencia de la persona. Se vuelve a leer
 * cuando cambia `version` (la página lo sube tras guardar una corrección de valor). Sin propuestas, con rol lector o si la
 * lectura falla, el bloque no aparece: nunca dice que no hay propuestas
 */
export function EquivalenceProposals({ version }: { version: number }) {
  const { pack, canEdit } = useSession();
  const lista = useResource(() => (canEdit ? api.equivalenceProposals() : Promise.resolve({ proposals: [] as EquivalenceProposal[] })), [canEdit, version]);
  const proposals = lista.error ? [] : (lista.data?.proposals ?? []);
  if (!canEdit || !proposals.length) return null;

  const quitar = (id: string) => lista.setData((prev) => ({ proposals: (prev?.proposals ?? []).filter((p) => p.id !== id) }));
  return (
    <section aria-label={TEXTOS.titulo} className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-primary">
        <Repeat2 className="size-4 text-link" aria-hidden /> {TEXTOS.titulo}
      </p>
      <ul className="flex flex-col gap-3">
        {proposals.map((p) => (
          <Propuesta key={p.id} propuesta={p} field={pack.fields.find((f) => f.key === p.field)} onRespondida={() => quitar(p.id)} />
        ))}
      </ul>
    </section>
  );
}

function Propuesta({ propuesta, field, onRespondida }: { propuesta: EquivalenceProposal; field: PackField | undefined; onRespondida: () => void }) {
  const [enVuelo, setEnVuelo] = useState<"guardar" | "descartar" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function responder(accion: "guardar" | "descartar") {
    setEnVuelo(accion);
    setErr(null);
    try {
      if (accion === "guardar") await api.acceptEquivalence(propuesta.id);
      else await api.dismissEquivalence(propuesta.id);
    } catch (e) {
      setErr(errorMessage(e));
      setEnVuelo(null);
      return;
    }
    setEnVuelo(null);
    toast.success(accion === "guardar" ? TEXTOS.guardada : TEXTOS.descartada);
    onRespondida();
  }

  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-md bg-muted p-3">
      <p className="text-sm break-words text-primary">{frase(propuesta, field)}</p>
      <p className="text-xs break-words text-muted-foreground">{TEXTOS.ayuda}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="brand" className="h-11 sm:h-8" disabled={enVuelo !== null} onClick={() => void responder("guardar")}>
          {enVuelo === "guardar" ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
          {enVuelo === "guardar" ? TEXTOS.guardando : TEXTOS.guardar}
        </Button>
        <Button variant="outline" className="h-11 sm:h-8" disabled={enVuelo !== null} onClick={() => void responder("descartar")}>
          {enVuelo === "descartar" ? <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden /> : null}
          {enVuelo === "descartar" ? TEXTOS.descartando : TEXTOS.descartar}
        </Button>
      </div>
      {err ? (
        <Alert variant="destructive">
          <AlertDescription>{err}</AlertDescription>
        </Alert>
      ) : null}
    </li>
  );
}
