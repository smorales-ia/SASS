"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, FileText, FolderUp, Loader2, ShieldCheck } from "lucide-react";

import { MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { cn } from "../lib/utils";
import { Button } from "../ui/button";
import { MarcoPaso } from "./marco-paso";
import { type PasoConTexto, textosTrabajo } from "./textos";

const claseTarjeta =
  "group flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-6 text-left text-card-foreground transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-70";

interface PasoPrimerTrabajoProps {
  paso: PasoConTexto;
  /** Sustantivo de trabajo del producto, en singular. */
  jobNoun: string;
  hrefNuevoTrabajo: string;
  /** Resuelve `true` si la muestra quedó creada; `false` si el producto no tiene muestras y ya se fue a crear uno nuevo. */
  onProbarMuestra: () => Promise<boolean>;
  onMuestraLista: () => void;
  onAtras: () => void;
  onContinuar: () => void;
}

export function PasoPrimerTrabajo({
  paso,
  jobNoun,
  hrefNuevoTrabajo,
  onProbarMuestra,
  onMuestraLista,
  onAtras,
  onContinuar,
}: PasoPrimerTrabajoProps) {
  const creada = React.useRef(false);
  const { ejecutar, pendiente, error } = useAccion<void>(async () => {
    creada.current = await onProbarMuestra();
  });
  const textos = textosTrabajo(jobNoun);

  async function probar() {
    creada.current = false;
    if ((await ejecutar()) && creada.current) onMuestraLista();
  }

  return (
    <MarcoPaso
      titulo={paso.titulo}
      descripcion={paso.descripcion}
      onAtras={onAtras}
      atrasDeshabilitado={pendiente}
      accionPrincipal={
        <Button type="button" className="h-10" onClick={onContinuar} disabled={pendiente}>
          Continuar
          <ArrowRight aria-hidden="true" />
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <button type="button" onClick={probar} disabled={pendiente} aria-busy={pendiente || undefined} className={claseTarjeta}>
          <span className="flex size-10 items-center justify-center rounded-md bg-muted text-primary">
            {pendiente ? (
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="size-5" aria-hidden="true" />
            )}
          </span>
          <span className="flex flex-col gap-1.5">
            <span className="font-medium text-balance">
              {pendiente ? "Preparando la muestra…" : "Probar con un documento de muestra"}
            </span>
            <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
              Usa un documento de ejemplo para ver el resultado sin subir archivos tuyos.
            </span>
          </span>
        </button>

        <Link
          href={hrefNuevoTrabajo}
          aria-disabled={pendiente || undefined}
          tabIndex={pendiente ? -1 : undefined}
          className={cn(claseTarjeta, pendiente && "pointer-events-none opacity-70")}
        >
          <span className="flex size-10 items-center justify-center rounded-md bg-muted text-primary">
            <FolderUp className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col gap-1.5">
            <span className="font-medium text-balance">{textos.crearConArchivos}</span>
            <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
              Sube los archivos de tu empresa y revisa el resultado antes de usarlo.
            </span>
          </span>
        </Link>
      </div>

      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        Revisas todo antes de usarlo: nada sale sin tu aprobación.
      </p>

      <MensajeError mensaje={error} />
    </MarcoPaso>
  );
}
