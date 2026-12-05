import type { Metadata } from "next"
import { DemoPlanes } from "../_demo/demos"
import { leerParametros, type SearchParams } from "../_demo/parametros"

export const metadata: Metadata = { title: "Planes · Plataforma" }

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { estado, fallo, uno } = await leerParametros(searchParams)
  void estado
  void uno
  return <DemoPlanes estado={estado} fallo={fallo} dialogo={uno("dialogo") as "nuevo" | "editar" | undefined} />
}
