"use client"

import * as React from "react"
import { AlertCircle, ArrowRight, CheckCircle2, Plus, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { MensajeError } from "@/components/estructura/comun/mensaje-error"
import { mensajeDeError, useAccion } from "@/components/estructura/comun/use-accion"
import { descripcionesRol, etiquetasRol, ordenRoles } from "@/lib/etiquetas"
import type { PasoBienvenida, Rol } from "@/lib/tipos-estructura"
import { cn } from "@/lib/utils"
import { esErrorInvitacionParcial } from "./errores"
import { MarcoPaso } from "./marco-paso"

export const MAXIMO_INVITACIONES = 3
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export interface InvitacionNueva {
  email: string
  rol: Rol
}

export interface FilaInvitacion {
  clave: string
  email: string
  rol: Rol
  estado: "borrador" | "enviada"
  error?: string
}

export function crearFila(clave: string, datos?: Partial<InvitacionNueva>): FilaInvitacion {
  return { clave, email: datos?.email ?? "", rol: datos?.rol ?? "editor", estado: "borrador" }
}

interface PasoEquipoProps {
  paso: PasoBienvenida
  filas: FilaInvitacion[]
  setFilas: React.Dispatch<React.SetStateAction<FilaInvitacion[]>>
  puedeContinuar: boolean
  onInvitar: (lista: InvitacionNueva[]) => Promise<void>
  onOmitir: () => Promise<void>
  onEnviadas: (emails: string[]) => void
  onTodasEnviadas: () => void
  onOmitido: () => void
  onAtras: () => void
  onContinuar: () => void
}

export function PasoEquipo({
  paso,
  filas,
  setFilas,
  puedeContinuar,
  onInvitar,
  onOmitir,
  onEnviadas,
  onTodasEnviadas,
  onOmitido,
  onAtras,
  onContinuar,
}: PasoEquipoProps) {
  const [enviando, setEnviando] = React.useState(false)
  const [errorGeneral, setErrorGeneral] = React.useState<string | null>(null)
  const omitir = useAccion(onOmitir)
  const ocupado = enviando || omitir.pendiente
  const pendientes = filas.filter((f) => f.estado === "borrador")

  function actualizar(clave: string, cambios: Partial<FilaInvitacion>) {
    setFilas((actuales) => actuales.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)))
  }

  function agregar() {
    const clave = `fila-${Date.now()}`
    setFilas((actuales) => [...actuales, crearFila(clave)])
    requestAnimationFrame(() => document.getElementById(`inv-email-${clave}`)?.focus())
  }

  function quitar(clave: string) {
    setFilas((actuales) => actuales.filter((f) => f.clave !== clave))
  }

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErrorGeneral(null)

    const todasVacias = pendientes.every((f) => f.email.trim() === "")
    if (pendientes.length === 0 || todasVacias) {
      setErrorGeneral("Escribe al menos un correo para enviar invitaciones, o elige “Lo haré después”.")
      if (pendientes[0]) document.getElementById(`inv-email-${pendientes[0].clave}`)?.focus()
      return
    }

    const vistos = new Set(filas.filter((f) => f.estado === "enviada").map((f) => f.email.trim().toLowerCase()))
    const errores = new Map<string, string>()
    for (const fila of pendientes) {
      const correo = fila.email.trim().toLowerCase()
      if (!correo) errores.set(fila.clave, "Escribe un correo o quita esta fila.")
      else if (!FORMATO_CORREO.test(correo))
        errores.set(fila.clave, "Revisa el correo: debe tener la forma nombre@empresa.cl.")
      else if (vistos.has(correo)) errores.set(fila.clave, "Este correo ya está en la lista. Quita la fila repetida.")
      vistos.add(correo)
    }

    if (errores.size > 0) {
      setFilas((actuales) =>
        actuales.map((f) => (f.estado === "borrador" ? { ...f, error: errores.get(f.clave) } : f)),
      )
      const primera = pendientes.find((f) => errores.has(f.clave))
      if (primera) requestAnimationFrame(() => document.getElementById(`inv-email-${primera.clave}`)?.focus())
      return
    }

    const lista: InvitacionNueva[] = pendientes.map((f) => ({ email: f.email.trim().toLowerCase(), rol: f.rol }))
    setEnviando(true)
    try {
      await onInvitar(lista)
      setFilas((actuales) =>
        actuales.map((f) => (f.estado === "borrador" ? { ...f, estado: "enviada", error: undefined } : f)),
      )
      onEnviadas(lista.map((i) => i.email))
      toast.success(lista.length === 1 ? "Invitación enviada" : `${lista.length} invitaciones enviadas`)
      onTodasEnviadas()
    } catch (e) {
      if (esErrorInvitacionParcial(e)) {
        const fallidas = Object.fromEntries(
          Object.entries(e.fallidas).map(([correo, mensaje]) => [correo.toLowerCase(), mensaje]),
        )
        const enviadas = lista.filter((i) => !(i.email in fallidas)).map((i) => i.email)
        setFilas((actuales) =>
          actuales.map((f) => {
            if (f.estado !== "borrador") return f
            const correo = f.email.trim().toLowerCase()
            return correo in fallidas
              ? { ...f, error: fallidas[correo] }
              : { ...f, email: correo, estado: "enviada", error: undefined }
          }),
        )
        if (enviadas.length > 0) onEnviadas(enviadas)
      }
      setErrorGeneral(mensajeDeError(e))
    } finally {
      setEnviando(false)
    }
  }

  async function lohareDespues() {
    if (await omitir.ejecutar()) onOmitido()
  }

  const hayEnviadas = filas.some((f) => f.estado === "enviada")

  return (
    <MarcoPaso
      titulo={paso.titulo}
      descripcion={paso.descripcion}
      onAtras={onAtras}
      atrasDeshabilitado={ocupado}
      accionPrincipal={
        <Button type="button" onClick={onContinuar} disabled={!puedeContinuar || ocupado}>
          Continuar
          <ArrowRight aria-hidden="true" />
        </Button>
      }
    >
      <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
        <fieldset className="flex min-w-0 flex-col gap-4" disabled={ocupado}>
          <legend className="sr-only">Personas que quieres invitar</legend>
          <ul className="flex flex-col gap-3">
            {filas.map((fila, i) => {
              const enviada = fila.estado === "enviada"
              const idCorreo = `inv-email-${fila.clave}`
              const idRol = `inv-rol-${fila.clave}`
              const idError = `inv-error-${fila.clave}`
              return (
                <li
                  key={fila.clave}
                  className={cn(
                    "rounded-lg border bg-card p-4",
                    fila.error ? "border-destructive" : "border-border",
                    enviada && "bg-muted/50",
                  )}
                >
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10.5rem_auto] sm:items-end">
                    <div className="flex min-w-0 flex-col gap-2">
                      <Label htmlFor={idCorreo}>{`Correo de la persona ${i + 1}`}</Label>
                      <Input
                        id={idCorreo}
                        type="email"
                        inputMode="email"
                        autoComplete="off"
                        placeholder="nombre@empresa.cl"
                        value={fila.email}
                        readOnly={enviada}
                        aria-invalid={fila.error ? true : undefined}
                        aria-describedby={fila.error ? idError : undefined}
                        onChange={(e) => actualizar(fila.clave, { email: e.target.value, error: undefined })}
                      />
                    </div>
                    <div className="flex min-w-0 flex-col gap-2">
                      <Label htmlFor={idRol}>Rol</Label>
                      <Select
                        value={fila.rol}
                        disabled={enviada || ocupado}
                        onValueChange={(valor) => actualizar(fila.clave, { rol: valor as Rol })}
                      >
                        <SelectTrigger id={idRol}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ordenRoles.map((rol) => (
                            <SelectItem key={rol} value={rol}>
                              {etiquetasRol[rol]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex h-10 items-center sm:justify-end">
                      {enviada ? (
                        <p className="flex items-center gap-1.5 text-sm font-medium text-success">
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                          Enviada
                        </p>
                      ) : filas.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => quitar(fila.clave)}
                          aria-label={`Quitar la fila de la persona ${i + 1}`}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {fila.error && (
                    <p id={idError} className="mt-3 flex items-start gap-2 text-sm text-destructive">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span className="leading-relaxed">{fila.error}</span>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {filas.length < MAXIMO_INVITACIONES ? (
              <Button type="button" variant="outline" className="self-start" onClick={agregar}>
                <Plus aria-hidden="true" />
                Agregar otra
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">{`Puedes invitar hasta ${MAXIMO_INVITACIONES} personas a la vez.`}</p>
            )}
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            {`${etiquetasRol.admin}: ${descripcionesRol.admin}. ${etiquetasRol.editor}: ${descripcionesRol.editor}. ${etiquetasRol.lector}: ${descripcionesRol.lector}.`}
          </p>
        </fieldset>

        <MensajeError mensaje={errorGeneral ?? omitir.error} />

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          {pendientes.length > 0 && (
            <BotonAccion type="submit" pendiente={enviando} textoPendiente="Enviando…" disabled={omitir.pendiente}>
              {hayEnviadas ? "Reenviar las que faltan" : "Enviar invitaciones"}
            </BotonAccion>
          )}
          {!hayEnviadas && (
            <BotonAccion
              type="button"
              variant="link"
              className="self-center sm:self-auto"
              onClick={lohareDespues}
              pendiente={omitir.pendiente}
              textoPendiente="Omitiendo…"
              disabled={enviando}
            >
              Lo haré después
            </BotonAccion>
          )}
        </div>
      </form>
    </MarcoPaso>
  )
}
