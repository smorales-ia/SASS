import { promises as fs } from "node:fs";
import path from "node:path";
import { HttpError, safeSegment } from "../util/misc";

/**
 * Almacenamiento de archivos intercambiable. Rutas siempre relativas y con "/".
 * Implementaciones: `LocalStorage` (disco) y `S3Storage` (bucket compatible con S3, ADR-030); OneDrive (Microsoft
 * Graph) o Google Drive se agregan implementando esta misma interfaz.
 */
export interface FolderEntry {
  name: string;
  path: string;
  kind: "file" | "folder";
  size?: number;
  modifiedAt?: string;
}

export interface FileStorage {
  readonly kind: string;
  put(relPath: string, data: Uint8Array | Buffer): Promise<void>;
  get(relPath: string): Promise<Buffer>;
  exists(relPath: string): Promise<boolean>;
  list(relDir: string): Promise<FolderEntry[]>;
  remove(relPath: string): Promise<void>;
  ensureDir(relDir: string): Promise<boolean>; // true si la creó
}

export function joinRel(...parts: string[]): string {
  return parts
    .flatMap((p) => p.split(/[\\/]+/))
    .filter((p) => p && p !== ".")
    .map((p) => {
      if (p === "..") throw new HttpError(400, "Ruta no permitida");
      return p;
    })
    .join("/");
}

/** Arma una ruta de carpeta con segmentos saneados ("Mutuaria/Proyecto/...") */
export function folderPath(...segments: Array<string | undefined | null>): string {
  return segments.filter((s): s is string => !!s && !!s.trim()).map((s) => safeSegment(s)).join("/");
}

export class LocalStorage implements FileStorage {
  readonly kind = "local";
  constructor(private root: string) {}

  private abs(rel: string): string {
    const clean = joinRel(rel);
    const full = path.resolve(this.root, clean);
    if (!full.startsWith(path.resolve(this.root))) throw new HttpError(400, "Ruta no permitida");
    return full;
  }

  async put(rel: string, data: Uint8Array | Buffer) {
    const full = this.abs(rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }

  async get(rel: string) {
    try {
      return await fs.readFile(this.abs(rel));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new HttpError(404, "El archivo ya no está disponible");
      throw e;
    }
  }

  async exists(rel: string) {
    try {
      await fs.access(this.abs(rel));
      return true;
    } catch {
      return false;
    }
  }

  async list(relDir: string): Promise<FolderEntry[]> {
    const dir = this.abs(relDir);
    let entries: import("node:fs").Dirent[];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
    const out: FolderEntry[] = [];
    for (const e of entries) {
      if (e.name.startsWith(".")) continue;
      const p = joinRel(relDir, e.name);
      if (e.isDirectory()) out.push({ name: e.name, path: p, kind: "folder" });
      else if (e.isFile()) {
        const st = await fs.stat(path.join(dir, e.name));
        out.push({ name: e.name, path: p, kind: "file", size: st.size, modifiedAt: st.mtime.toISOString() });
      }
    }
    return out.sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, "es") : a.kind === "folder" ? -1 : 1));
  }

  async remove(rel: string) {
    await fs.rm(this.abs(rel), { force: true, recursive: true });
  }

  async ensureDir(relDir: string) {
    const full = this.abs(relDir);
    try {
      await fs.access(full);
      return false;
    } catch {
      await fs.mkdir(full, { recursive: true });
      return true;
    }
  }
}
