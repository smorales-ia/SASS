import { S3Storage } from "./s3-storage";

type Env = Record<string, string | undefined>;

/**
 * `S3Storage` si `STORAGE_S3_BUCKET` está definida; si no, `undefined` (y el motor usa `LocalStorage`).
 * Variables: `STORAGE_S3_ENDPOINT`, `STORAGE_S3_REGION` (por defecto `us-east-1`), `STORAGE_S3_ACCESS_KEY_ID`,
 * `STORAGE_S3_SECRET_ACCESS_KEY`, `STORAGE_S3_PREFIX` (opcional) y `STORAGE_S3_FORCE_PATH_STYLE` (`true` por defecto;
 * `false` para direcciones `bucket.endpoint`). Con el bucket definido y sin credenciales falla al arrancar: mejor eso
 * que guardar archivos en un disco efímero sin darse cuenta.
 */
export function s3StorageFromEnv(env: Env = process.env): S3Storage | undefined {
  const bucket = env.STORAGE_S3_BUCKET?.trim();
  if (!bucket) return undefined;
  const accessKeyId = env.STORAGE_S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.STORAGE_S3_SECRET_ACCESS_KEY?.trim();
  if (!accessKeyId || !secretAccessKey) {
    throw new Error("STORAGE_S3_BUCKET está definida pero faltan STORAGE_S3_ACCESS_KEY_ID o STORAGE_S3_SECRET_ACCESS_KEY");
  }
  const flag = env.STORAGE_S3_FORCE_PATH_STYLE?.trim().toLowerCase();
  return new S3Storage({
    endpoint: env.STORAGE_S3_ENDPOINT?.trim() || undefined,
    region: env.STORAGE_S3_REGION?.trim() || "us-east-1",
    bucket,
    accessKeyId,
    secretAccessKey,
    prefix: env.STORAGE_S3_PREFIX?.trim() || undefined,
    forcePathStyle: !(flag === "false" || flag === "0"),
  });
}
