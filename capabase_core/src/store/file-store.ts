import { promises as fs } from "node:fs";
import path from "node:path";
import { type Collection, type Entity, type Filtro, type Predicado, type Store, cumpleFiltro, partirConsulta } from "./store";
import { HttpError } from "../util/misc";
import { paraEmpresa } from "../datos/para-empresa";

/**
 * Store en archivos JSON (uno por colección), con escrituras atómicas y
 * operaciones serializadas. Suficiente para desarrollo, demos y clientes de
 * bajo volumen; se reemplaza por un adaptador SQL implementando `Store`.
 */
class FileCollection<T extends Entity> implements Collection<T> {
  private cache: Map<string, T> | null = null;
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private file: string) {}

  private async load(): Promise<Map<string, T>> {
    if (this.cache) return this.cache;
    try {
      const raw = await fs.readFile(this.file, "utf8");
      const arr = JSON.parse(raw) as T[];
      this.cache = new Map(arr.map((x) => [x.id, x]));
    } catch (e: unknown) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      this.cache = new Map();
    }
    return this.cache;
  }

  private async persist(): Promise<void> {
    const map = await this.load();
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify([...map.values()], null, 1), "utf8");
    await renameWithRetry(tmp, this.file);
  }

  private serial<R>(fn: () => Promise<R>): Promise<R> {
    const run = this.chain.then(fn, fn);
    this.chain = run.catch(() => undefined);
    return run;
  }

  async get(id: string) {
    const m = await this.load();
    const v = m.get(id);
    return v ? structuredClone(v) : undefined;
  }

  async find(f?: Filtro | Predicado<T>, p?: Predicado<T>) {
    const { filtro, pred } = partirConsulta(f, p);
    const m = await this.load();
    return structuredClone([...m.values()].filter((x) => cumpleFiltro(x, filtro) && (!pred || pred(x))));
  }

  async findOne(f: Filtro | Predicado<T>, p?: Predicado<T>) {
    const { filtro, pred } = partirConsulta(f, p);
    const m = await this.load();
    for (const v of m.values()) if (cumpleFiltro(v, filtro) && (!pred || pred(v))) return structuredClone(v);
    return undefined;
  }

  insert(item: T) {
    return this.serial(async () => {
      const m = await this.load();
      if (m.has(item.id)) throw new Error(`Duplicado: ${item.id}`);
      m.set(item.id, structuredClone(item));
      await this.persist();
      return structuredClone(item);
    });
  }

  update(id: string, mutate: (item: T) => T | void) {
    return this.serial(async () => {
      const m = await this.load();
      const cur = m.get(id);
      if (!cur) throw new HttpError(404, "No encontramos lo que buscas");
      const copy = structuredClone(cur);
      const res = mutate(copy) ?? copy;
      m.set(id, res);
      await this.persist();
      return structuredClone(res);
    });
  }

  remove(id: string) {
    return this.serial(async () => {
      const m = await this.load();
      const had = m.delete(id);
      if (had) await this.persist();
      return had;
    });
  }

  /** Cuántos registros tiene (lee el archivo si aún no está en memoria) */
  async contar(): Promise<number> {
    return (await this.load()).size;
  }
}

async function renameWithRetry(from: string, to: string) {
  // En Windows un antivirus o un lector puede bloquear el archivo un instante
  for (let i = 0; i < 6; i++) {
    try {
      await fs.rename(from, to);
      return;
    } catch (e) {
      if (i === 5) throw e;
      await new Promise((r) => setTimeout(r, 40 * (i + 1)));
    }
  }
}

export class FileStore implements Store {
  private cols = new Map<string, FileCollection<Entity>>();
  constructor(private dir: string) {}
  private abrir(name: string): FileCollection<Entity> {
    let c = this.cols.get(name);
    if (!c) {
      c = new FileCollection<Entity>(path.join(this.dir, `${name}.json`));
      this.cols.set(name, c);
    }
    return c;
  }
  collection<T extends Entity>(name: string): Collection<T> {
    return this.abrir(name) as unknown as Collection<T>;
  }
  paraEmpresa(orgId: string) {
    return paraEmpresa(this, orgId);
  }
  /** Las colecciones con registros: las de los archivos `<nombre>.json` de la carpeta y las abiertas en este proceso */
  async colecciones(): Promise<string[]> {
    let archivos: string[] = [];
    try {
      archivos = await fs.readdir(this.dir);
    } catch (e: unknown) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
    const nombres = new Set([...archivos.filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -".json".length)), ...this.cols.keys()]);
    const con: string[] = [];
    for (const n of nombres) if ((await this.abrir(n).contar()) > 0) con.push(n);
    return con.sort();
  }
}

/** Store en memoria para pruebas */
export class MemoryStore implements Store {
  private cols = new Map<string, Map<string, Entity>>();
  collection<T extends Entity>(name: string): Collection<T> {
    if (!this.cols.has(name)) this.cols.set(name, new Map());
    const m = this.cols.get(name)! as Map<string, T>;
    return {
      get: async (id) => (m.has(id) ? structuredClone(m.get(id)!) : undefined),
      find: async (f, p) => {
        const { filtro, pred } = partirConsulta(f, p);
        return structuredClone([...m.values()].filter((x) => cumpleFiltro(x, filtro) && (!pred || pred(x))));
      },
      findOne: async (f, p) => {
        const { filtro, pred } = partirConsulta(f, p);
        for (const v of m.values()) if (cumpleFiltro(v, filtro) && (!pred || pred(v))) return structuredClone(v);
        return undefined;
      },
      insert: async (item) => {
        // mismo contrato que FileStore y PostgresStore: un id repetido no pisa el registro (RO-106)
        if (m.has(item.id)) throw new Error(`Duplicado: ${item.id}`);
        m.set(item.id, structuredClone(item));
        return structuredClone(item);
      },
      update: async (id, mutate) => {
        const cur = m.get(id);
        if (!cur) throw new HttpError(404, "No encontramos lo que buscas");
        const copy = structuredClone(cur);
        const res = mutate(copy) ?? copy;
        m.set(id, res);
        return structuredClone(res);
      },
      remove: async (id) => m.delete(id),
    };
  }
  paraEmpresa(orgId: string) {
    return paraEmpresa(this, orgId);
  }
  /** Las colecciones con al menos un registro, ordenadas */
  async colecciones(): Promise<string[]> {
    return [...this.cols].filter(([, m]) => m.size > 0).map(([n]) => n).sort();
  }
}
