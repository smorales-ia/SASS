"use client"

import * as React from "react"
import Link from "next/link"
import { Collapsible } from "radix-ui"
import { AlertCircle, CheckCircle2, ChevronDown, Circle, EyeOff, MinusCircle, MoreHorizontal } from "lucide-react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { MensajeError } from "@/components/estructura/comun/mensaje-error"
import { useAccion } from "@/components/estructura/comun/use-accion"
import type { PasoBienvenida } from "@/lib/tipos-estructura"
import { cn } from "@/lib/utils"

type IdPasoLista = Exclude<PasoBienvenida["id"], "listo">
type EstadoPaso = "hecho" | "pendiente" | "omitido"

const PASOS_LISTA: IdPasoLista[] = ["empresa", "equipo", "primer_trabajo"]

export interface ListaBienvenidaProps {
  productName: string
  pasos: PasoBienvenida[]
  jobNoun: string
  /** Dónde resolver cada paso pendiente u omitido. */
  enlaces: Partial<Record<IdPasoLista, string>>
  /** Pasos que la persona eligió dejar para después. */
  omitidos?: IdPasoLista[]
  abiertaInicial?: boolean
  cargando?: boolean
  /** Mensaje cuando no se pudieron cargar los pasos. */
  error?: string | null
  onReintentar?: () => Promise<void>
  onOcultar: () => Promise<void>
}

const etiquetasEstado: Record<EstadoPaso, string> = { hecho: "Hecho", pendiente: "Pendiente", omitido: "Omitido" }

function etiquetaAccion(id: IdPasoLista, jobNoun: string) {
  if (id === "empresa") return "Revisar datos"
  if (id === "equipo") return "Invitar personas"
  return `Crear un ${jobNoun}`
}

function IconoEstado({ estado }: { estado: EstadoPaso }) {
  if (estado === "hecho") return <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
  if (estado === "omitido") return <MinusCircle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
  return <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
}

function EtiquetaEstado({ estado }: { estado: EstadoPaso }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2 text-xs font-medium",
        estado === "hecho" && "bg-success/10 text-success",
        estado === "pendiente" && "bg-primary/10 text-primary",
        estado === "omitido" && "bg-muted text-muted-foreground",
      )}
    >
      {etiquetasEstado[estado]}
    </span>
  )
}

function Marco({ children, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      aria-labelledby="primeros-pasos-titulo"
      className="rounded-lg border border-border bg-card text-card-foreground"
      {...props}
    >
      {children}
    </section>
  )
}

export function ListaBienvenida({
  productName,
  pasos,
  jobNoun,
  enlaces,
  omitidos = [],
  abiertaInicial = true,
  cargando = false,
  error,
  onReintentar,
  onOcultar,
}: ListaBienvenidaProps) {
  const [abierta, setAbierta] = React.useState(abiertaInicial)
  const [confirmar, setConfirmar] = React.useState(false)
  const ocultar = useAccion(onOcultar)
  const reintentar = useAccion(onReintentar ?? (async () => {}))
  const idContenido = React.useId()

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
    )
  }

  if (error) {
    return (
      <Marco>
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <h2 id="primeros-pasos-titulo" className="font-semibold">
            Primeros pasos
          </h2>
          <div role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">{error}</p>
          </div>
          <MensajeError mensaje={reintentar.error} />
          {onReintentar && (
            <BotonAccion
              variant="outline"
              className="self-start"
              pendiente={reintentar.pendiente}
              textoPendiente="Reintentando…"
              onClick={() => reintentar.ejecutar()}
            >
              Reintentar
            </BotonAccion>
          )}
        </div>
      </Marco>
    )
  }

  const visibles = PASOS_LISTA.map((id) => pasos.find((p) => p.id === id)).filter(
    (p): p is PasoBienvenida => p !== undefined,
  )

  if (visibles.length === 0) {
    return (
      <Marco>
        <div className="flex flex-col gap-1 p-4 sm:p-5">
          <h2 id="primeros-pasos-titulo" className="font-semibold">
            Primeros pasos
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">No hay pasos para mostrar por ahora.</p>
        </div>
      </Marco>
    )
  }

  const estadoDe = (paso: PasoBienvenida): EstadoPaso =>
    paso.hecho ? "hecho" : omitidos.includes(paso.id as IdPasoLista) ? "omitido" : "pendiente"
  const hechos = visibles.filter((p) => p.hecho).length
  const total = PASOS_LISTA.length
  const completo = hechos >= total
  const faltan = total - hechos

  async function confirmarOcultar() {
    if (await ocultar.ejecutar()) setConfirmar(false)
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
              <p className="text-sm text-muted-foreground">
                {completo ? "Todo listo" : `${hechos} de ${total}`}
              </p>
            </div>
            <Progress value={(hechos / total) * 100} aria-label={`Primeros pasos: ${hechos} de ${total} hechos`} />
          </div>
          <Collapsible.Trigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-controls={idContenido}
              aria-label={abierta ? "Plegar primeros pasos" : "Desplegar primeros pasos"}
            >
              <ChevronDown className={cn("transition-transform", abierta && "rotate-180")} aria-hidden="true" />
            </Button>
          </Collapsible.Trigger>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Opciones de primeros pasos">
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
            <div className="flex flex-col gap-4 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <p className="font-medium">Todo listo</p>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    {`Completaste los primeros pasos en ${productName}. Ya puedes ocultar esta tarjeta.`}
                  </p>
                </div>
              </div>
              <BotonAccion
                variant="outline"
                className="self-start sm:self-auto"
                pendiente={ocultar.pendiente}
                textoPendiente="Ocultando…"
                onClick={() => ocultar.ejecutar()}
              >
                Ocultar
              </BotonAccion>
            </div>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {visibles.map((paso) => {
                const estado = estadoDe(paso)
                const href = enlaces[paso.id as IdPasoLista]
                return (
                  <li key={paso.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <IconoEstado estado={estado} />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className={cn("text-sm font-medium", estado === "hecho" && "text-muted-foreground")}>
                          {paso.titulo}
                        </p>
                        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{paso.descripcion}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pl-8 sm:pl-0">
                      <EtiquetaEstado estado={estado} />
                      {estado !== "hecho" && href && (
                        <Button asChild size="sm" variant={estado === "omitido" ? "outline" : "default"}>
                          <Link href={href}>
                            {etiquetaAccion(paso.id as IdPasoLista, jobNoun)}
                            <span className="sr-only">{`: ${paso.titulo}`}</span>
                          </Link>
                        </Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {completo && <MensajeError mensaje={ocultar.error} className="mx-4 mb-4 sm:mx-5" />}
        </Collapsible.Content>
      </Collapsible.Root>

      <AlertDialog
        open={confirmar}
        onOpenChange={(abierto) => {
          if (!ocultar.pendiente) setConfirmar(abierto)
          if (!abierto) ocultar.limpiarError()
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
            <AlertDialogCancel asChild>
              <Button variant="outline" disabled={ocultar.pendiente}>
                Cancelar
              </Button>
            </AlertDialogCancel>
            <BotonAccion pendiente={ocultar.pendiente} textoPendiente="Ocultando…" onClick={confirmarOcultar}>
              Ocultar
            </BotonAccion>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Marco>
  )
}
