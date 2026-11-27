import pg from "pg";
import { PostgresStore } from "./postgres-store";

type Env = Record<string, string | undefined>;

export type PostgresSsl = false | { rejectUnauthorized: boolean; ca?: string };

let avisoSinVerificar = false;

/**
 * Decide el SSL de la conexión. `DATABASE_SSL=true|false` manda; si falta, se usa SSL salvo que el host sea local.
 * Con `DATABASE_SSL_CA` (el certificado PEM de la CA del servidor: el contenido, o con `\n` escapados) la conexión se
 * cifra **y se verifica**: es lo que debe usarse en producción (Supabase publica su CA en Project Settings → Database).
 * Sin ella se cifra sin verificar el certificado (`rejectUnauthorized: false`) y se avisa una vez en el log, porque
 * así no se detecta a un intermediario que se haga pasar por la base.
 * No pongas `sslmode` en la URL: node-postgres lo antepone a esta configuración.
 */
export function postgresSslFromEnv(env: Env = process.env): PostgresSsl {
  const flag = env.DATABASE_SSL?.trim().toLowerCase();
  if (flag === "false" || flag === "0") return false;
  const usar = flag === "true" || flag === "1" || !isLocalUrl(env.DATABASE_URL ?? "");
  if (!usar) return false;
  const ca = env.DATABASE_SSL_CA?.trim().replace(/\\n/g, "\n");
  if (ca) return { rejectUnauthorized: true, ca };
  if (!avisoSinVerificar) {
    avisoSinVerificar = true;
    console.warn("[capabase] Postgres con SSL sin verificar el certificado: define DATABASE_SSL_CA en producción.");
  }
  return { rejectUnauthorized: false };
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
