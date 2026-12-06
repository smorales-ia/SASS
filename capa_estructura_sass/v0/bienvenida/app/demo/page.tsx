import type { Metadata } from "next"
import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { estadosAsistente, estadosLista } from "./bienvenida/estados"

export const metadata: Metadata = { title: "Demostraciones" }

const grupos = [
  {
    titulo: "Bienvenida: asistente",
    descripcion: "Pantalla completa de configuración inicial, en cada paso.",
    enlaces: estadosAsistente.map((e) => ({ href: `/demo/bienvenida/asistente/${e.slug}`, titulo: e.titulo })),
  },
  {
    titulo: "Bienvenida: lista de primeros pasos",
    descripcion: "Tarjeta plegable para el inicio de la app.",
    enlaces: estadosLista.map((e) => ({ href: `/demo/bienvenida/lista/${e.slug}`, titulo: e.titulo })),
  },
]

export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Demostraciones</h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          Pantallas de estructura con datos de ejemplo. Las acciones se simulan con un retardo de 600 ms.
        </p>
      </div>
      {grupos.map((grupo) => (
        <section key={grupo.titulo} className="flex flex-col gap-3" aria-labelledby={grupo.titulo}>
          <div className="flex flex-col gap-1">
            <h2 id={grupo.titulo} className="font-semibold">
              {grupo.titulo}
            </h2>
            <p className="text-sm text-muted-foreground">{grupo.descripcion}</p>
          </div>
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {grupo.enlaces.map((enlace) => (
              <li key={enlace.href}>
                <Link
                  href={enlace.href}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted"
                >
                  <span className="min-w-0">{enlace.titulo}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
