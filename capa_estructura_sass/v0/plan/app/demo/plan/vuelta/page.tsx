import type { Metadata } from "next"
import Link from "next/link"

import { MarcoDemo } from "@/app/demo/_comun/marco-demo"
import { DemoVuelta } from "@/app/demo/plan/vuelta/demo-vuelta"

export const metadata: Metadata = { title: "Plan · Vuelta de la página de pago" }

type Props = { searchParams: Promise<{ pago?: string | string[] }> }

export default async function Page({ searchParams }: Props) {
  const { pago } = await searchParams
  const valor = Array.isArray(pago) ? pago[0] : pago
  return (
    <MarcoDemo
      titulo="Vuelta de la página de pago"
      descripcion="Aviso que se muestra según el parámetro pago de la dirección."
    >
      <nav aria-label="Variantes del aviso" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href="/demo/plan/vuelta?pago=confirmando">
          pago=confirmando
        </Link>
        <Link className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href="/demo/plan/vuelta?pago=error">
          pago=error
        </Link>
      </nav>
      <DemoVuelta pago={valor ?? null} />
    </MarcoDemo>
  )
}
