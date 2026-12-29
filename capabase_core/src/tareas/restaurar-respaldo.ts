/**
 * Comando de restauración de un respaldo (Spec RF-49). Lo corre una persona, antes de arrancar el servicio y sobre una
 * base vacía (ADR-010; plan de cierre §5.E):
 *
 *   pnpm --filter capausuario_nicho_juridico exec tsx ../capabase_core/src/tareas/restaurar-respaldo.ts respaldo-AAAA-MM-DD.json.gz
 *
 * Arma la base y el almacenamiento con las mismas variables que `server.ts` (`DATABASE_URL`, `STORAGE_S3_BUCKET`,
 * `CAPABASE_DATA_DIR`), sin arrancar el motor (el arranque siembra planes y operadores y la base deja de estar vacía).
 * Se niega si la base tiene alguna colección con registros; no hay opción de «forzar». No imprime variables de entorno.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Store } from "../store/store";
import { FileStore } from "../store/file-store";
import { postgresStoreFromEnv } from "../store/postgres-env";
import { type FileStorage, LocalStorage } from "../storage/storage";
import { s3StorageFromEnv } from "../storage/storage-env";
import { CARPETA_RESPALDOS, carpetaArchivos, carpetaBase, esNombreRespaldo, restaurar } from "./respaldo";

type Env = Record<string, string | undefined>;

const EJEMPLO = "respaldo-2026-12-11.json.gz";
export const TEXTOS_RESTAURAR = {
  sinArchivo: `Indica el archivo del respaldo, por ejemplo ${EJEMPLO}.`,
  noExiste: (ruta: string) => `No encontramos el respaldo ${ruta}.`,
  conDatos: "La base tiene datos: la restauración solo corre sobre una base vacía. No se cambió nada.",
  listo: (registros: number, colecciones: number, ruta: string) => `Restauramos ${registros} registros de ${colecciones} colecciones desde ${ruta}.`,
} as const;

/** La base y el almacenamiento como los arma `defineCapabase` (`server.ts`) */
function armar(env: Env): { store: Store; storage: FileStorage; cerrar: () => Promise<void> } {
  const dataDir = env.CAPABASE_DATA_DIR ?? path.join(process.cwd(), ".data");
  const pg = postgresStoreFromEnv(env);
  const store: Store = pg ?? new FileStore(carpetaBase(dataDir));
  const storage = s3StorageFromEnv(env) ?? new LocalStorage(carpetaArchivos(dataDir));
  const cerrar = async () => {
    const pool = pg?.client as { end?: () => Promise<void> } | undefined;
    await pool?.end?.().catch(() => undefined);
  };
  return { store, storage, cerrar };
}

/** Restaura el respaldo `argv[0]` (solo el nombre; se acepta con `respaldos/` delante). Devuelve el código de salida */
export async function main(argv: string[], env: Env = process.env): Promise<number> {
  const archivo = (argv[0] ?? "").trim().replace(new RegExp(`^${CARPETA_RESPALDOS}/`), "");
  if (!archivo) {
    console.error(TEXTOS_RESTAURAR.sinArchivo);
    return 1;
  }
  const ruta = `${CARPETA_RESPALDOS}/${archivo}`;
  if (!esNombreRespaldo(archivo)) {
    console.error(TEXTOS_RESTAURAR.noExiste(ruta));
    return 1;
  }
  let armado: ReturnType<typeof armar> | undefined;
  try {
    armado = armar(env);
    const { store, storage } = armado;
    if (!(await storage.exists(ruta))) {
      console.error(TEXTOS_RESTAURAR.noExiste(ruta));
      return 1;
    }
    if ((await store.colecciones()).length > 0) {
      console.error(TEXTOS_RESTAURAR.conDatos);
      return 1;
    }
    const r = await restaurar({ store, storage }, archivo);
    console.log(TEXTOS_RESTAURAR.listo(r.registros, r.colecciones, ruta));
    return 0;
  } catch (e) {
    // lo inesperado (archivo dañado, base sin conexión) va al log con su mensaje, como el resto del núcleo
    console.error(`[capabase] restaurar-respaldo: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  } finally {
    await armado?.cerrar();
  }
}

// Corre solo como comando (`tsx …/restaurar-respaldo.ts <archivo>`), nunca al importarse
const esComando = (() => {
  try {
    return Boolean(process.argv[1]) && path.resolve(process.argv[1]!) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
})();
if (esComando) {
  void main(process.argv.slice(2), process.env).then((codigo) => {
    process.exitCode = codigo;
  });
}
