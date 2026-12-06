/**
 * RF-32 · caso de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para
 * `POST onboarding/sample-job`. Es `propio`: no lleva ids de A. El pack de la matriz no declara `muestras`, así que con
 * la sesión de B responde 404 sin crear nada; los trabajos de A ya entran a la foto de C8 de la matriz.
 */
interface Datos {
  orgId: string;
}
interface Ctx {
  A: Datos;
  B: Datos;
}
interface Caso {
  clave: string;
  tipo: "ajeno" | "propio";
  lectura?: boolean;
  ultimo?: boolean;
  peticion(ctx: Ctx): { path: string; body?: unknown };
}

export const casos: Caso[] = [{ clave: "POST onboarding/sample-job", tipo: "propio", peticion: () => ({ path: "onboarding/sample-job", body: {} }) }];
