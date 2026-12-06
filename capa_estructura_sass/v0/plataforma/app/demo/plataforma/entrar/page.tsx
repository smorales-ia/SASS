import type { Metadata } from "next"
import { DemoEntrar } from "../_demo/demos"
import { leerParametros, type SearchParams } from "../_demo/parametros"

export const metadata: Metadata = { title: "Entrar · Plataforma" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { estado, fallo, uno } = await leerParametros(searchParams)
  void estado
  void uno
  return <DemoEntrar paso={uno("paso") === "2" ? 2 : 1} fallo={fallo} />
}
