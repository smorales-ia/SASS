"use client";

import * as React from "react";
import Link from "next/link";
import { Collapsible } from "radix-ui";
import { CheckCircle2, ChevronDown, Circle, EyeOff, MoreHorizontal } from "lucide-react";

import { BotonAccion, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { cn } from "../lib/utils";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Progress } from "../ui/progress";
import { Skeleton } from "../ui/skeleton";
import { type IdPaso, type PasoConTexto, textosTrabajo } from "./textos";

type IdPasoLista = Exclude<IdPaso, "listo">;

const PASOS_LISTA: IdPasoLista[] = ["empresa", "equipo", "primer_trabajo"];

export interface ListaBienvenidaVistaProps {
  productName: string;
  pasos: PasoConTexto[];
  /** Sustantivo de trabajo del producto, en singular. */
  jobNoun: string;
  /** Dónde resolver cada paso pendiente. */
  enlaces: Record<IdPasoLista, string>;
  abiertaInicial?: boolean;
  cargando?: boolean;
  /** Mensaje del núcleo cuando no se pudieron cargar los pasos. */
  error?: string | null;
  onReintentar?: () => Promise<void>;
  onOcultar: () => Promise<void>;
}

function etiquetaAccion(id: IdPasoLista, jobNoun: string) {
  if (id === "empresa") return "Revisar datos";
  if (id === "equipo") return "Invitar personas";
  return textosTrabajo(jobNoun).crear;
}

function EtiquetaEstado({ hecho }: { hecho: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2 text-xs font-medium",
        hecho ? "bg-success/10 text-success" : "bg-primary/10 text-primary",
      )}
    >
      {hecho ? "Hecho" : "Pendiente"}
    </span>
  );
}

function Marco({ children, ...props }: React.ComponentProps<"section">) {
  return (
    <section aria-labelledby="primeros-pasos-titulo" className="rounded-lg border border-border bg-card text-card-foreground" {...props}>
      {children}
    </section>
  );
}

/** Tarjeta plegable «Primeros pasos» del inicio (RF-37): lo que falta, su enlace y la opción de ocultarla. */
export function ListaBienvenidaVista({
  productName,
  pasos,
  jobNoun,
  enlaces,
  abiertaInicial = true,
  cargando = false,
  error,
  onReintentar,
  onOcultar,
}: ListaBienvenidaVistaProps) {
  const [abierta, setAbierta] = React.useState(abiertaInicial);
  const [confirmar, setConfirmar] = React.useState(false);
  const ocultar = useAccion<void>(onOcultar);
  const reintentar = useAccion<void>(onReintentar ?? (async () => {}));
  const idContenido = React.useId();

  if (cargando) {
    return (
      <Marco aria-busy="true">
        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <h2 id="primeros-pasos-titulo" className="sr-only">
            Primeros pasos: cargando
          </h2>
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-1.5 w-full" />
        </div>
        <ul className="divide-y divide-border border-t border-border">
          {PASOS_LISTA.map((id) => (
            <li key={id} className="flex items-start gap-3 p-4 sm:px-5">
              <Skeleton className="size-5 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3.5 w-3/4" />
              </div>
            </li>
          ))}
        </ul>
      </Marco>
    );
  }

  if (error) {
    return (
      <Marco>
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <h2 id="primeros-pasos-titulo" className="font-semibold">
            Primeros pasos
          </h2>
          <MensajeError mensaje={error} />
          {onReintentar && (
            <BotonAccion
              variant="outline"
              className="w-auto self-start"
              pendiente={reintentar.pendiente}
              textoPendiente="Reintentando…"
              onClick={() => reintentar.ejecutar()}
            >
              Reintentar
            </BotonAccion>
          )}
        </div>
      </Marco>
    );
  }

  const visibles = PASOS_LISTA.map((id) => pasos.find((p) => p.id === id)).filter(
    (p): p is PasoConTexto => p !== undefined,
  );
  const hechos = visibles.filter((p) => p.hecho).length;
  const total = PASOS_LISTA.length;
  const completo = hechos >= total;
  const faltan = total - hechos;

  async function confirmarOcultar() {
    if (await ocultar.ejecutar()) setConfirmar(false);
  }

  return (
    <Marco>
      <Collapsible.Root open={abierta} onOpenChange={setAbierta}>
        <div className="flex items-start gap-2 p-4 sm:p-5">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="primeros-pasos-titulo" className="font-semibold">
                Primeros pasos
              </h2>
              <p className="text-sm text-muted-foreground">{completo ? "Todo listo" : `${hechos} de ${total}`}</p>
            </div>
            <Progress value={(hechos / total) * 100} aria-label={`Primeros pasos: ${hechos} de ${total} hechos`} />
          </div>
          <Collapsible.Trigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-10"
              aria-controls={idContenido}
              aria-label={abierta ? "Plegar primeros pasos" : "Desplegar primeros pasos"}
            >
              <ChevronDown className={cn("transition-transform", abierta && "rotate-180")} aria-hidden="true" />
            </Button>
          </Collapsible.Trigger>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-10" aria-label="Opciones de primeros pasos">
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setConfirmar(true)}>
                <EyeOff aria-hidden="true" />
                Ocultar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Collapsible.Content id={idContenido}>
          {completo ? (
            <div className="flex flex-col gap-4 border-t border-border p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <p className="font-medium">Todo listo</p>
                    <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                      {`Completaste los primeros pasos en ${productName}. Ya puedes ocultar esta tarjeta.`}
                    </p>
                  </div>
                </div>
                <BotonAccion
                  variant="outline"
                  className="w-auto self-start sm:self-auto"
                  pendiente={ocultar.pendiente}
                  textoPendiente="Ocultando…"
                  onClick={() => ocultar.ejecutar()}
                >
                  Ocultar
                </BotonAccion>
              </div>
              {!confirmar && <MensajeError mensaje={ocultar.error} />}
            </div>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {visibles.map((paso) => {
                const href = enlaces[paso.id as IdPasoLista];
                return (
                  <li key={paso.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      {paso.hecho ? (
                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className={cn("text-sm font-medium", paso.hecho && "text-muted-foreground")}>{paso.titulo}</p>
                        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{paso.descripcion}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pl-8 sm:pl-0">
                      <EtiquetaEstado hecho={paso.hecho} />
                      {!paso.hecho && href && (
                        <Button asChild size="sm" className="h-10 sm:h-7">
                          <Link href={href}>{etiquetaAccion(paso.id as IdPasoLista, jobNoun)}</Link>
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Collapsible.Content>
      </Collapsible.Root>

      <AlertDialog
        open={confirmar}
        onOpenChange={(abierto) => {
          if (ocultar.pendiente) return;
          setConfirmar(abierto);
          if (!abierto) ocultar.setError(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Ocultar primeros pasos</AlertDialogTitle>
          <AlertDialogDescription>
            {completo
              ? "La tarjeta dejará de aparecer en el inicio."
              : `Aún ${faltan === 1 ? "te queda 1 paso" : `te quedan ${faltan} pasos`}. La tarjeta dejará de aparecer en el inicio y tendrás que completarlos por tu cuenta.`}
          </AlertDialogDescription>
          <MensajeError mensaje={ocultar.error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={ocultar.pendiente}>Cancelar</AlertDialogCancel>
            <BotonAccion className="w-auto" pendiente={ocultar.pendiente} textoPendiente="Ocultando…" onClick={confirmarOcultar}>
              Ocultar
            </BotonAccion>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Marco>
  );
}
