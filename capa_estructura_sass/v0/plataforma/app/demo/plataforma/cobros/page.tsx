import type { Metadata } from "next"
import { DemoCobros } from "../_demo/demos"
import { leerParametros, type SearchParams } from "../_demo/parametros"

export const metadata: Metadata = { title: "Cobros · Plataforma" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { estado, fallo, uno } = await leerParametros(searchParams)
  void estado
  void uno
  return <DemoCobros estado={estado} fallo={fallo} dialogo={uno("dialogo") as "factura" | "anular" | undefined} />
}
