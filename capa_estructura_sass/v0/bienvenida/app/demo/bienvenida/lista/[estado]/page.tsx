import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { pasosBienvenidaAMedias, pasosBienvenidaCompletos } from "@/lib/mock"
import { DemoLista } from "../../_demo"
import { estadosLista } from "../../estados"

export function generateStaticParams() {
  return estadosLista.map((e) => ({ estado: e.slug }))
}

export default async function Page({ params }: { params: Promise<{ estado: string }> }) {
  const { estado } = await params
  const config = estadosLista.find((e) => e.slug === estado)
  if (!config) notFound()

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/demo" className="flex items-center gap-1.5 self-start text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Volver a las demostraciones
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Inicio</h1>
        <p className="text-sm text-muted-foreground">{`Lista de bienvenida: ${config.titulo}`}</p>
      </div>
      <DemoLista
        key={config.slug}
        pasos={config.slug === "completa" ? pasosBienvenidaCompletos : pasosBienvenidaAMedias}
        omitidos={config.slug === "a-medias" ? ["equipo"] : []}
        estado={
          config.slug === "cargando" ? "cargando" : config.slug === "error" ? "error" : config.slug === "vacia" ? "vacia" : "normal"
        }
      />
    </main>
  )
}
