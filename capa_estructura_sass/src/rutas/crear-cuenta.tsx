import { PaginaCrearCuenta, type ValoresAcceso } from "../acceso/paginas";

/** Valores que el nicho pasa a la pantalla Crear cuenta. */
export interface CrearCuentaProps extends ValoresAcceso {
  /** Consulta de la página: esta pantalla no la usa (tras crear la cuenta se va al inicio del nicho). */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Punto de montaje de `/crear-cuenta` (RF-36). */
export default async function CrearCuenta({ searchParams: _consulta, ...valores }: CrearCuentaProps) {
  return <PaginaCrearCuenta {...valores} />;
}
