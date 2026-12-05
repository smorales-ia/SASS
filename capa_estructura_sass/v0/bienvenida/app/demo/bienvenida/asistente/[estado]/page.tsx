import { notFound } from "next/navigation"

import { invitacionesConFallo, pasosBienvenidaNuevos, crearPasosBienvenida } from "@/lib/mock"
import { DemoAsistente } from "../../_demo"
import { estadosAsistente } from "../../estados"

export function generateStaticParams() {
  return estadosAsistente.map((e) => ({ estado: e.slug }))
}

export default async function Page({ params }: { params: Promise<{ estado: string }> }) {
  const { estado } = await params
  const config = estadosAsistente.find((e) => e.slug === estado)
  if (!config) notFound()

  const pasos =
    config.paso === "empresa"
      ? pasosBienvenidaNuevos
      : config.paso === "equipo"
        ? crearPasosBienvenida({ empresa: true })
        : config.paso === "primer_trabajo"
          ? crearPasosBienvenida({ empresa: true, equipo: true })
          : crearPasosBienvenida({ empresa: true, equipo: true, primer_trabajo: true })

  return (
    <DemoAsistente
      key={config.slug}
      pasos={pasos}
      pasoInicial={config.paso}
      tieneMuestras={config.muestras}
      jobNoun={config.jobNoun}
      invitacionesIniciales={config.slug === "equipo-con-fallo" ? invitacionesConFallo : undefined}
    />
  )
}
