import { PaginaEntrar, type ValoresAcceso } from "../acceso/paginas";

/** Valores que el nicho pasa a la pantalla Entrar. */
export interface EntrarProps extends ValoresAcceso {
  /** Consulta de la página; trae `volver`, la ruta a la que se vuelve tras entrar. */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Punto de montaje de `/entrar` (RF-36): `volver` solo si llega como un texto; su validez la decide `destinoTrasEntrar`. */
export default async function Entrar({ searchParams, ...valores }: EntrarProps) {
  const { volver } = (await searchParams) ?? {};
  return <PaginaEntrar {...valores} volver={typeof volver === "string" ? volver : undefined} />;
}
