import { hrefInicioGoogle } from "../acceso/boton-google";
import { PaginaCrearCuenta, type ValoresAcceso } from "../acceso/paginas";

/** Valores que el nicho pasa a la pantalla Crear cuenta. */
export interface CrearCuentaProps extends ValoresAcceso {
  /**
   * Consulta de la página: solo se usa `l`, el token del embudo de venta (issue #82), que va tal cual al alta y al inicio
   * con Google; el resto (`origen`, `utm_*`) no se usa (tras crear la cuenta se va al inicio del nicho).
   */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Punto de montaje de `/crear-cuenta` (RF-36). El botón de Google sale solo con el ingreso activo en el servidor (RF-50). */
export default async function CrearCuenta({ searchParams, ...valores }: CrearCuentaProps) {
  const consulta = (await searchParams) ?? {};
  const l = typeof consulta.l === "string" && consulta.l ? consulta.l : undefined;
  return <PaginaCrearCuenta {...valores} l={l} hrefGoogle={hrefInicioGoogle(process.env, { volver: valores.hrefInicio, ...(l ? { l } : {}) })} />;
}
