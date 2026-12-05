import type { EstadoDemo } from "./demos"

export type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function leerParametros(searchParams: SearchParams) {
  const p = await searchParams
  const uno = (k: string) => (Array.isArray(p[k]) ? p[k]![0] : (p[k] as string | undefined))
  const estado = uno("estado")
  return {
    estado: (["cargando", "error", "vacio"].includes(estado ?? "") ? estado : "normal") as EstadoDemo,
    fallo: uno("fallo") === "1",
    uno,
  }
}
