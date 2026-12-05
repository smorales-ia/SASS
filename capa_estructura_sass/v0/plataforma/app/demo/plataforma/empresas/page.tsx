import type { Metadata } from "next"
import { DemoEmpresas } from "../_demo/demos"
import { leerParametros, type SearchParams } from "../_demo/parametros"

export const metadata: Metadata = { title: "Empresas · Plataforma" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { estado, fallo, uno } = await leerParametros(searchParams)
  void estado
  void uno
  return <DemoEmpresas estado={estado} fallo={fallo} />
}
