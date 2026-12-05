import type { Metadata } from "next"
import { DemoAvisos } from "../_demo/demos"
import { leerParametros, type SearchParams } from "../_demo/parametros"

export const metadata: Metadata = { title: "Avisos · Plataforma" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { estado, fallo, uno } = await leerParametros(searchParams)
  void estado
  void uno
  return <DemoAvisos estado={estado} fallo={fallo} />
}
