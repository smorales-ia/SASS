/**
 * RF-66 · caso de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para
 * `POST templates/:id/intake`. Es `propio`: no lleva ids de A. Proponer no escribe nada y solo usa los ítems de la
 * empresa de la sesión (B), así que A queda igual en la foto de la matriz. El pack de la matriz no declara `intake`:
 * con la sesión de B responde 400 sin leer ni escribir.
 */
interface Datos {
  plantilla: string;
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
  peticion(ctx: Ctx): { path: string; body?: unknown; form?: () => FormData };
}

const formArchivo = () => {
  const f = new FormData();
  f.append("file", new File(["Nombre: Persona Inventada\nRUT: 12.345.678-5"], "orden.txt"));
  return f;
};

export const casos: Caso[] = [{ clave: "POST templates/:id/intake", tipo: "propio", peticion: ({ B }) => ({ path: `templates/${B.plantilla}/intake`, form: formArchivo }) }];
