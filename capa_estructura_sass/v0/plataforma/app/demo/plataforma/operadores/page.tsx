import type { Metadata } from "next"
import { DemoOperadores } from "../_demo/demos"
import { leerParametros, type SearchParams } from "../_demo/parametros"

export const metadata: Metadata = { title: "Operadores · Plataforma" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { estado, fallo, uno } = await leerParametros(searchParams)
  void estado
  void uno
  return <DemoOperadores estado={estado} fallo={fallo} dialogo={uno("dialogo") as "invitar" | "desactivar" | undefined} />
}
