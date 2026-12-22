import { PaginaEntrar, type ValoresAcceso } from "../acceso/paginas";

/** Valores que el nicho pasa a la pantalla Entrar. */
export interface EntrarProps extends ValoresAcceso {
  /** Consulta de la página; trae `volver`, la ruta a la que se vuelve tras entrar, y `motivo` (RF-52). */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Punto de montaje de `/entrar` (RF-36): `volver` y `motivo` solo si llegan como un texto; la validez de `volver` la
 * decide `destinoTrasEntrar` y `motivo` solo elige un aviso fijo (RF-52).
 */
export default async function Entrar({ searchParams, ...valores }: EntrarProps) {
  const { volver, motivo } = (await searchParams) ?? {};
  return (
    <PaginaEntrar
      {...valores}
      volver={typeof volver === "string" ? volver : undefined}
      motivo={typeof motivo === "string" ? motivo : undefined}
    />
  );
}
