/**
 * Trabajo de muestra (Spec RF-32 · respuestas RF-32 · P1 y P2): `POST onboarding/sample-job` crea un trabajo con los
 * documentos ficticios que declara el pack (`pack.muestras`) para probar el producto sin subir documentos propios.
 *
 * - Sin `muestras` en el pack: 404 «Este producto no tiene documentos de muestra» y no se crea nada.
 * - Lee todos los archivos antes de crear el trabajo: si uno falta, sale el 500 genérico del handler sin trabajo a medias.
 * - Crea el trabajo con `createJob` (cuenta activa, rol editor o admin y cupo del mes, como todo trabajo) eligiendo, por
 *   cada `requires` de la plantilla, el primer ítem del mantenedor de la empresa; después agrega los archivos con
 *   `addFiles`. Queda en `documentos_cargados` y sin `outputs`: procesarlo sigue siendo `POST jobs/:id/process`.
 * - Las rutas de los archivos salen solo del pack (código del repo), nunca de la petición, y no salen en la respuesta.
 */
import path from "node:path";
import { promises as fs } from "node:fs";
import type { Capabase } from "../engine/capabase";
import type { Session } from "../types";
import { HttpError } from "../util/misc";

/** El 404 de un pack sin documentos de muestra (respuesta RF-32 · P1) */
export const SIN_MUESTRAS = "Este producto no tiene documentos de muestra";

type MotorMuestra = Pick<Capabase, "pack" | "listCatalog" | "createJob" | "addFiles">;

/** Crea el trabajo de muestra en la empresa de la sesión y devuelve su id */
export async function crearTrabajoDeMuestra(app: MotorMuestra, s: Session): Promise<{ id: string }> {
  const muestras = app.pack.muestras;
  if (!muestras) throw new HttpError(404, SIN_MUESTRAS);
  const archivos = await Promise.all(muestras.files.map(async (ruta) => ({ name: path.basename(ruta), data: await fs.readFile(ruta) })));
  const plantilla = app.pack.templates.find((t) => t.id === muestras.templateId);
  const selections: Record<string, string> = {};
  for (const req of plantilla?.requires ?? []) {
    const [primero] = await app.listCatalog(s, req.catalog);
    if (primero) selections[req.catalog] = primero.id;
  }
  // la marca de muestra la pone solo el servidor (RF-58 · S7): con ella, sin matriz vigente se usa el modelo de ejemplo
  const job = await app.createJob(s, { templateId: muestras.templateId, selections }, { sample: true });
  await app.addFiles(s, job.id, archivos);
  return { id: job.id };
}
