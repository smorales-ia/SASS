import type { Metadata } from "next"
import Link from "next/link"

import { MarcoDemo } from "@/app/demo/_comun/marco-demo"

export const metadata: Metadata = { title: "Plan · Destino Empresa" }

export default function Page() {
  return (
    <MarcoDemo
      titulo="Destino del enlace a Empresa"
      descripcion="En la app, este enlace lleva a la sección Empresa de Configuración, que pertenece a otro grupo de pantallas."
    >
      <Link
        href="/demo/plan/contratar-sin-datos"
        className="w-fit rounded-sm text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        Volver a la demo de contratar sin datos de facturación
      </Link>
    </MarcoDemo>
  )
}
