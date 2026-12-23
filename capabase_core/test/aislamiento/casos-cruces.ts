/**
 * RF-64 · caso de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para
 * `POST jobs/:id/files/:archivo/confirm-identity`. Es `ajeno`: con la sesión de B sobre el archivo de A responde 404 y
 * no confirma nada (el archivo de A sigue igual en la foto de la matriz).
 */
interface Datos {
  jobId: string;
  fileId: string;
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

export const casos: Caso[] = [
  {
    clave: "POST jobs/:id/files/:archivo/confirm-identity",
    tipo: "ajeno",
    peticion: ({ A }) => ({ path: `jobs/${A.jobId}/files/${A.fileId}/confirm-identity`, body: { reason: "Motivo de prueba" } }),
  },
];
