/**
 * Carpeta `interna` (Spec RF-77): la carpeta de entrega de siempre, `orgs/<org>/carpeta` sobre el almacenamiento
 * interno (`FileStorage`), con las mismas rutas y nombres que antes del conector. No devuelve ítem ni borra por id: lo
 * que deja aquí lo sigue borrando la limpieza de la baja y la retención (RF-75).
 */
import { type FileStorage, joinRel } from "../storage/storage";
import { HttpError, textoTope } from "../util/misc";
import { type ArchivoCarpeta, type CarpetaCliente, type Guardado, MAX_NOMBRES_LIBRES, nombreNumerado, nombreSeguro, segmentos } from "./contrato";

/** La raíz de la carpeta de entrega interna de una empresa */
export function raizInterna(orgId: string): string {
  return joinRel("orgs", orgId, "carpeta");
}

export function carpetaInterna(storage: FileStorage, orgId: string): CarpetaCliente {
  const raiz = raizInterna(orgId);
  const absoluta = (ruta: string) => joinRel(raiz, ...segmentos(ruta));
  return {
    kind: "interna",
    async guardar(carpeta: string, nombre: string, bytes: Uint8Array): Promise<Guardado> {
      const dir = segmentos(carpeta);
      const base = nombreSeguro(nombre);
      for (let n = 1; n <= MAX_NOMBRES_LIBRES; n++) {
        const candidato = nombreNumerado(base, n);
        const ruta = joinRel(...dir, candidato);
        if (await storage.exists(joinRel(raiz, ruta))) continue;
        await storage.put(joinRel(raiz, ruta), bytes);
        return { ruta };
      }
      throw new HttpError(409, "No hay un nombre libre en la carpeta");
    },
    async existe(ruta: string) {
      return storage.exists(absoluta(ruta));
    },
    async listar(ruta: string): Promise<ArchivoCarpeta[]> {
      const dir = absoluta(ruta);
      const entradas = await storage.list(dir);
      return entradas.filter((e) => e.kind === "file").map((e) => ({ nombre: e.name, id: e.path.slice(raiz.length + 1), tamano: e.size ?? 0 }));
    },
    async leer(id: string, tope: number): Promise<Buffer> {
      const datos = await storage.get(absoluta(id));
      if (datos.length > tope) throw new HttpError(413, textoTope(tope));
      return datos;
    },
  };
}
