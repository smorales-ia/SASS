import type { Metadata } from "next"
import { DemoAlta } from "../_demo/demos"
import { leerParametros, type SearchParams } from "../_demo/parametros"

export const metadata: Metadata = { title: "Alta de operador · Plataforma" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { estado, fallo, uno } = await leerParametros(searchParams)
  void estado
  void uno
  return <DemoAlta fallo={fallo} conCodigos={uno("paso") === "codigos"} />
}
