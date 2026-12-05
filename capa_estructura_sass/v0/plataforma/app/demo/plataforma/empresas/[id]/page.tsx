import type { Metadata } from "next"
import type { AccionEmpresa } from "@/components/estructura/plataforma/detalle-empresa"
import { DemoDetalleEmpresa } from "../../_demo/demos"
import { leerParametros, type SearchParams } from "../../_demo/parametros"

export const metadata: Metadata = { title: "Detalle de empresa · Plataforma" }

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const { id } = await params
  const { fallo, uno } = await leerParametros(searchParams)
  return <DemoDetalleEmpresa id={id} fallo={fallo} accion={uno("accion") as AccionEmpresa | undefined} />
}
