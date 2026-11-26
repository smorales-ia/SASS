import pg from "pg";
import { PostgresStore } from "./postgres-store";

type Env = Record<string, string | undefined>;

/**
 * Decide el SSL de la conexión. `DATABASE_SSL=true|false` manda; si falta, se usa SSL salvo que el host sea local.
 * Con SSL se cifra sin verificar el certificado (`rejectUnauthorized: false`): Supabase firma con su propia CA, que
 * Node no trae. No pongas `sslmode` en la URL: node-postgres lo antepone a esta configuración.
 */
export function postgresSslFromEnv(env: Env = process.env): false | { rejectUnauthorized: false } {
  const flag = env.DATABASE_SSL?.trim().toLowerCase();
  if (flag === "true" || flag === "1") return { rejectUnauthorized: false };
  if (flag === "false" || flag === "0") return false;
  return isLocalUrl(env.DATABASE_URL ?? "") ? false : { rejectUnauthorized: false };
}

function isLocalUrl(url: string): boolean {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1" || host.endsWith(".localhost");
}

/** `PostgresStore` con un pool de node-postgres si `DATABASE_URL` está definida; si no, `undefined`. */
export function postgresStoreFromEnv(env: Env = process.env): PostgresStore | undefined {
  const url = env.DATABASE_URL?.trim();
  if (!url) return undefined;
  const pool = new pg.Pool({ connectionString: url, ssl: postgresSslFromEnv(env) });
  // Un error en una conexión ociosa (la base se reinicia) no debe botar el proceso: el pool abre otra
  pool.on("error", (e) => console.error("[capabase] conexión a Postgres:", e.message));
  return new PostgresStore(pool);
}
