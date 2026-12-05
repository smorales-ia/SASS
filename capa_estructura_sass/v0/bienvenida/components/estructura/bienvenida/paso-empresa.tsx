"use client"

import * as React from "react"
import { ArrowRight } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { MensajeError } from "@/components/estructura/comun/mensaje-error"
import { useAccion } from "@/components/estructura/comun/use-accion"
import type { PasoBienvenida } from "@/lib/tipos-estructura"
import { MarcoPaso } from "./marco-paso"

const LARGO_MAXIMO = 120

interface PasoEmpresaProps {
  paso: PasoBienvenida
  nombreInicial: string
  onGuardarEmpresa: (nombre: string) => Promise<void>
  onGuardado: (nombre: string) => void
}

export function PasoEmpresa({ paso, nombreInicial, onGuardarEmpresa, onGuardado }: PasoEmpresaProps) {
  const [nombre, setNombre] = React.useState(nombreInicial)
  const [errorCampo, setErrorCampo] = React.useState<string | null>(null)
  const campoRef = React.useRef<HTMLInputElement>(null)
  const { ejecutar, pendiente, error } = useAccion(onGuardarEmpresa)

  async function guardar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const limpio = nombre.trim().replace(/\s+/g, " ")
    if (!limpio) {
      setErrorCampo("Escribe el nombre de la empresa para continuar.")
      campoRef.current?.focus()
      return
    }
    if (limpio.length > LARGO_MAXIMO) {
      setErrorCampo(`El nombre puede tener hasta ${LARGO_MAXIMO} caracteres. Acórtalo para continuar.`)
      campoRef.current?.focus()
      return
    }
    setErrorCampo(null)
    if (await ejecutar(limpio)) onGuardado(limpio)
  }

  return (
    <MarcoPaso
      titulo={paso.titulo}
      descripcion={paso.descripcion}
      onSubmit={guardar}
      accionPrincipal={
        <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Guardando…">
          Continuar
          <ArrowRight aria-hidden="true" />
        </BotonAccion>
      }
    >
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="empresa-nombre">Nombre de la empresa</Label>
          <Input
            ref={campoRef}
            id="empresa-nombre"
            name="empresa"
            autoComplete="organization"
            value={nombre}
            maxLength={LARGO_MAXIMO + 20}
            disabled={pendiente}
            onChange={(e) => {
              setNombre(e.target.value)
              if (errorCampo) setErrorCampo(null)
            }}
            aria-invalid={errorCampo ? true : undefined}
            aria-describedby={errorCampo ? "empresa-ayuda empresa-error" : "empresa-ayuda"}
          />
          <p id="empresa-ayuda" className="text-sm leading-relaxed text-muted-foreground">
            Así verá tu equipo el nombre de la empresa.
          </p>
          {errorCampo && (
            <p id="empresa-error" className="text-sm text-destructive">
              {errorCampo}
            </p>
          )}
        </div>
      </div>
      <MensajeError mensaje={error} />
    </MarcoPaso>
  )
}
