import { hrefInicioGoogle } from "../acceso/boton-google";
import { destinoTrasEntrar } from "../acceso/destino";
import { PaginaEntrar, type ValoresAcceso } from "../acceso/paginas";

/** Valores que el nicho pasa a la pantalla Entrar. */
export interface EntrarProps extends ValoresAcceso {
  /**
   * Consulta de la página; trae `volver`, la ruta a la que se vuelve tras entrar, `motivo` (RF-52) y `error`, el de la
   * vuelta de Google (RF-50).
   */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Punto de montaje de `/entrar` (RF-36): `volver`, `motivo` y `error` solo si llegan como un texto; la validez de `volver`
 * la decide `destinoTrasEntrar`, y `motivo` y `error` solo eligen un aviso fijo (RF-52, RF-50). El botón de Google sale
 * solo con el ingreso activo en el servidor (RF-50). Con `terminos=pendiente` (la vuelta de Google de quien debe aceptar
 * la versión nueva de los términos, RF-55), la pantalla muestra el paso de términos con el inicio de Google y `terminos=1`.
 */
export default async function Entrar({ searchParams, ...valores }: EntrarProps) {
  const { volver, motivo, error, terminos } = (await searchParams) ?? {};
  const texto = (v: unknown) => (typeof v === "string" ? v : undefined);
  const destino = destinoTrasEntrar(texto(volver), valores.hrefInicio);
  return (
    <PaginaEntrar
      {...valores}
      volver={texto(volver)}
      motivo={texto(motivo)}
      error={texto(error)}
      hrefGoogle={hrefInicioGoogle(process.env, { volver: destino })}
      hrefGoogleTerminos={texto(terminos) === "pendiente" ? hrefInicioGoogle(process.env, { volver: destino, terminos: "1" }) : undefined}
    />
  );
}
