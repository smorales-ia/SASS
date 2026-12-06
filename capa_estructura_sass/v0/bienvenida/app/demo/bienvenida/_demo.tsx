"use client"

import * as React from "react"
import { toast } from "sonner"

import { AsistenteBienvenida } from "@/components/estructura/bienvenida/asistente-bienvenida"
import { ErrorInvitacionParcial } from "@/components/estructura/bienvenida/errores"
import { ListaBienvenida } from "@/components/estructura/bienvenida/lista-bienvenida"
import type { InvitacionNueva } from "@/components/estructura/bienvenida/paso-equipo"
import { dominioQueFalla, empresaDemo, productoDemo, simularRetardo } from "@/lib/mock"
import type { PasoBienvenida } from "@/lib/tipos-estructura"

type IdPaso = PasoBienvenida["id"]

export function DemoAsistente({
  pasos,
  pasoInicial,
  tieneMuestras,
  jobNoun = "trabajo",
  invitacionesIniciales,
}: {
  pasos: PasoBienvenida[]
  pasoInicial: IdPaso
  tieneMuestras: boolean
  jobNoun?: string
  invitacionesIniciales?: InvitacionNueva[]
}) {
  async function onInvitar(lista: InvitacionNueva[]) {
    await simularRetardo()
    const fallidas = Object.fromEntries(
      lista
        .filter((i) => i.email.endsWith(`@${dominioQueFalla}`))
        .map((i) => [
          i.email,
          "No pudimos entregar la invitación a este correo. Revisa que esté bien escrito o usa otro correo.",
        ]),
    )
    if (Object.keys(fallidas).length > 0) throw new ErrorInvitacionParcial(fallidas)
  }

  return (
    <AsistenteBienvenida
      productName={productoDemo}
      pasos={pasos}
      empresaNombre={empresaDemo.nombre}
      tieneMuestras={tieneMuestras}
      jobNoun={jobNoun}
      hrefCrearTrabajo="/demo"
      hrefInicio="/demo"
      pasoInicial={pasoInicial}
      invitacionesIniciales={invitacionesIniciales}
      onGuardarEmpresa={() => simularRetardo()}
      onInvitar={onInvitar}
      onOmitir={() => simularRetardo()}
      onProbarMuestra={() => simularRetardo()}
    />
  )
}

export function DemoLista({
  pasos,
  omitidos,
  estado = "normal",
}: {
  pasos: PasoBienvenida[]
  omitidos?: Exclude<IdPaso, "listo">[]
  estado?: "normal" | "cargando" | "error" | "vacia"
}) {
  const [oculta, setOculta] = React.useState(false)

  if (oculta) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
        <p>La tarjeta de primeros pasos quedó oculta.</p>
        <button type="button" className="font-medium text-primary underline-offset-4 hover:underline" onClick={() => setOculta(false)}>
          Volver a mostrarla en esta demostración
        </button>
      </div>
    )
  }

  return (
    <ListaBienvenida
      productName={productoDemo}
      pasos={estado === "vacia" ? [] : pasos}
      jobNoun="trabajo"
      omitidos={omitidos}
      cargando={estado === "cargando"}
      error={
        estado === "error"
          ? "No pudimos cargar tus primeros pasos. Revisa tu conexión y vuelve a intentarlo."
          : null
      }
      onReintentar={async () => {
        await simularRetardo()
        throw new Error("Seguimos sin poder cargar los pasos. Intenta de nuevo en unos minutos.")
      }}
      enlaces={{ empresa: "/demo", equipo: "/demo", primer_trabajo: "/demo" }}
      onOcultar={async () => {
        await simularRetardo()
        setOculta(true)
        toast("Ocultaste los primeros pasos")
      }}
    />
  )
}
