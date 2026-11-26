import type { Collection, Entity, Store } from "./store";
import { HttpError } from "../util/misc";

/**
 * Cliente SQL mínimo que necesita el store. Lo cumplen tal cual:
 * - `pg.Pool` de node-postgres (producción / Supabase): tiene `connect()` para transacciones con conexión dedicada.
 * - `PGlite` de `@electric-sql/pglite` (pruebas, Postgres embebido): tiene `transaction()`.
 * Un cliente con una sola conexión y sin ninguno de los dos métodos también sirve: las transacciones se serializan.
 * Ojo: con node-postgres se pasa un `Pool`, no un `Client` (su `connect()` no entrega una conexión).
 */
export interface SqlClient {
  query(text: string, params?: unknown[]): Promise<{ rows: any[] }>;
}
interface PooledSqlClient extends SqlClient {
  connect(): Promise<SqlClient & { release(err?: Error | boolean): void }>;
}
interface TransactionalSqlClient extends SqlClient {
  transaction<R>(fn: (tx: SqlClient) => Promise<R>): Promise<R>;
}

export const POSTGRES_TABLE = "capabase_entities";
const T = POSTGRES_TABLE;

/**
 * Store sobre Postgres (Supabase en producción, PGlite en pruebas): una sola tabla `capabase_entities` con la entidad
 * completa en `data jsonb`, clave `(collection, id)`. El esquema se crea solo, de forma perezosa, antes de la primera
 * operación (`ensureSchema()` es idempotente y también se puede llamar a mano al desplegar).
 *
 * Volumen: `find`/`findOne` reciben un predicado de JavaScript, así que cargan la colección completa y filtran en
 * memoria. Alcanza para el volumen actual (miles de filas por colección). Cuando no alcance, el punto de cambio es
 * `PostgresCollection.loadAll`: agregar a la interfaz `Collection` un filtro declarativo (por ejemplo `{ orgId }`) y
 * traducirlo a `where data->>'orgId' = $n` con un índice de expresión.
 */
export class PostgresStore implements Store {
  private cols = new Map<string, PostgresCollection<Entity>>();
  private schema: Promise<void> | null = null;
  private chain: Promise<unknown> = Promise.resolve();

  constructor(readonly client: SqlClient) {}

  collection<U extends Entity>(name: string): Collection<U> {
    let c = this.cols.get(name);
    if (!c) {
      c = new PostgresCollection<Entity>(this, name);
      this.cols.set(name, c);
    }
    return c as unknown as Collection<U>;
  }

  /** Crea la tabla y su índice si no existen. Idempotente; se ejecuta solo una vez por instancia si sale bien. */
  ensureSchema(): Promise<void> {
    if (!this.schema) {
      this.schema = this.createSchema().catch((e) => {
        this.schema = null; // reintenta en la próxima operación (p. ej. la base aún no aceptaba conexiones)
        throw e;
      });
    }
    return this.schema;
  }

  private async createSchema() {
    const q = (sql: string) => ignoreCodes(this.client.query(sql), ["42P07", "23505"]); // carrera entre dos procesos
    await q(`create table if not exists ${T} (
      collection text not null,
      id text not null,
      data jsonb not null,
      created_at timestamptz not null default clock_timestamp(),
      updated_at timestamptz not null default now(),
      primary key (collection, id)
    )`);
    await q(`create index if not exists ${T}_collection_idx on ${T} (collection, created_at)`);
    // En Supabase el esquema public queda expuesto por la API de datos: RLS sin políticas lo cierra a anon/authenticated.
    // El dueño de la tabla (la conexión del servidor) no queda afectado. Si no somos dueños, se omite.
    await ignoreCodes(this.client.query(`alter table ${T} enable row level security`), ["42501"]);
  }

  /** Ejecuta `fn` dentro de una transacción (BEGIN/COMMIT, ROLLBACK si falla) con la conexión que corresponda. */
  async transaction<R>(fn: (tx: SqlClient) => Promise<R>): Promise<R> {
    const c = this.client as Partial<PooledSqlClient & TransactionalSqlClient> & SqlClient;
    if (typeof c.transaction === "function") return c.transaction(fn);
    if (typeof c.connect === "function") {
      const conn = await c.connect();
      if (!conn || typeof conn.query !== "function") throw new Error("PostgresStore necesita un pool (pg.Pool), no un cliente suelto");
      try {
        const r = await runInTransaction(conn, fn);
        conn.release();
        return r;
      } catch (e) {
        conn.release(e instanceof Error ? e : true);
        throw e;
      }
    }
    // Una sola conexión: se serializan las transacciones de esta instancia
    const run = this.chain.then(
      () => runInTransaction(this.client, fn),
      () => runInTransaction(this.client, fn),
    );
    this.chain = run.catch(() => undefined);
    return run;
  }
}

async function runInTransaction<R>(conn: SqlClient, fn: (tx: SqlClient) => Promise<R>): Promise<R> {
  await conn.query("begin");
  try {
    const r = await fn(conn);
    await conn.query("commit");
    return r;
  } catch (e) {
    await conn.query("rollback").catch(() => undefined);
    throw e;
  }
}

async function ignoreCodes(p: Promise<unknown>, codes: string[]) {
  try {
    await p;
  } catch (e) {
    if (!codes.includes((e as { code?: string }).code ?? "")) throw e;
  }
}

/** Serializa para jsonb. Postgres rechaza el carácter nulo (\u0000) en jsonb: se quita (texto extraído de PDFs). */
function toJson(item: unknown): string {
  return JSON.stringify(item).replace(/(?<!\\)((?:\\\\)*)\\u0000/g, "$1");
}

function fromRow<U>(row: { data: unknown }): U {
  // pg y PGlite entregan jsonb ya interpretado (un objeto nuevo por consulta: no hay referencias compartidas)
  return (typeof row.data === "string" ? JSON.parse(row.data) : row.data) as U;
}

class PostgresCollection<U extends Entity> implements Collection<U> {
  constructor(
    private store: PostgresStore,
    private name: string,
  ) {}

  private async db(): Promise<SqlClient> {
    await this.store.ensureSchema();
    return this.store.client;
  }

  /** Punto único de lectura masiva: aquí se agregaría el filtro en SQL cuando el volumen lo pida. */
  private async loadAll(): Promise<U[]> {
    const db = await this.db();
    const { rows } = await db.query(`select data from ${T} where collection = $1 order by created_at, id`, [this.name]);
    return rows.map((r) => fromRow<U>(r));
  }

  async get(id: string) {
    const db = await this.db();
    const { rows } = await db.query(`select data from ${T} where collection = $1 and id = $2`, [this.name, id]);
    return rows[0] ? fromRow<U>(rows[0]) : undefined;
  }

  async find(pred?: (item: U) => boolean) {
    const all = await this.loadAll();
    return pred ? all.filter(pred) : all;
  }

  async findOne(pred: (item: U) => boolean) {
    return (await this.loadAll()).find(pred);
  }

  async insert(item: U) {
    const db = await this.db();
    const json = toJson(item);
    const { rows } = await db.query(
      `insert into ${T} (collection, id, data) values ($1, $2, $3::jsonb) on conflict (collection, id) do nothing returning id`,
      [this.name, item.id, json],
    );
    if (rows.length === 0) throw new Error(`Duplicado: ${item.id}`);
    return JSON.parse(json) as U;
  }

  async update(id: string, mutate: (item: U) => U | void) {
    await this.store.ensureSchema();
    return this.store.transaction(async (tx) => {
      // FOR UPDATE bloquea la fila hasta el COMMIT: dos update concurrentes sobre el mismo id se ejecutan en orden
      const { rows } = await tx.query(`select data from ${T} where collection = $1 and id = $2 for update`, [this.name, id]);
      if (!rows[0]) throw new HttpError(404, "No encontramos lo que buscas");
      const copy = fromRow<U>(rows[0]);
      const res = mutate(copy) ?? copy;
      const json = toJson(res);
      await tx.query(`update ${T} set data = $3::jsonb, updated_at = now() where collection = $1 and id = $2`, [this.name, id, json]);
      return JSON.parse(json) as U;
    });
  }

  async remove(id: string) {
    const db = await this.db();
    const { rows } = await db.query(`delete from ${T} where collection = $1 and id = $2 returning id`, [this.name, id]);
    return rows.length > 0;
  }
}
