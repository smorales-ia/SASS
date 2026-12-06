import type { Metadata } from "next"
import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { escenariosPlan, productNameDemo } from "@/lib/mock"

export const metadata: Metadata = { title: "Demos de pantallas de estructura" }

const enlacesPlan = [
  ...Object.entries(escenariosPlan).map(([id, e]) => ({
    href: `/demo/plan/${id}`,
    titulo: e.titulo,
    descripcion: e.descripcion,
  })),
  {
    href: "/demo/plan/vuelta?pago=confirmando",
    titulo: "Vuelta del pago: confirmando",
    descripcion: "Aviso al volver de la página de pago mientras se confirma.",
  },
  {
    href: "/demo/plan/vuelta?pago=error",
    titulo: "Vuelta del pago: error",
    descripcion: "Aviso al volver de la página de pago cuando no se completó.",
  },
]

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Demos · {productNameDemo}</p>
        <h1 className="text-2xl font-semibold text-balance">Pantallas de estructura</h1>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
          Componentes comunes a los productos, con datos de ejemplo y acciones simuladas con un retardo de 600 ms. En
          cada demo puedes activar el fallo de las acciones para ver los mensajes de error.
        </p>
      </header>

      <section id="plan" aria-labelledby="grupo-plan" className="flex flex-col gap-3">
        <h2 id="grupo-plan" className="text-base font-semibold">
          Plan
        </h2>
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {enlacesPlan.map((enlace) => (
            <li key={enlace.href}>
              <Link
                href={enlace.href}
                className="flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium">{enlace.titulo}</span>
                  <span className="text-sm leading-relaxed text-pretty text-muted-foreground">{enlace.descripcion}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
