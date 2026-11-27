/**
 * @capabase/core/server — motor y API. Solo para código de servidor.
 */
import path from "node:path";
import { Capabase, type CapabaseConfig } from "./engine/capabase";
import { createHandlers } from "./api/handler";
import { postgresStoreFromEnv } from "./store/postgres-env";

export { Capabase, UserFacingError, type CapabaseConfig } from "./engine/capabase";
export { createHandlers } from "./api/handler";
export { FileStore, MemoryStore } from "./store/file-store";
export { PostgresStore, POSTGRES_TABLE, type SqlClient } from "./store/postgres-store";
export { postgresStoreFromEnv, postgresSslFromEnv } from "./store/postgres-env";
export type { Store, Collection } from "./store/store";
export { LocalStorage, folderPath, joinRel, type FileStorage, type FolderEntry } from "./storage/storage";
export { gatewayFromEnv, OpenAICompatibleGateway, LocalGateway, type LlmGateway, type ChatMessage } from "./ai/gateway";
export { readDocument, isSupported, SUPPORTED_EXTENSIONS } from "./readers";
export { blocksToDocx, fillDocxTemplate, docxToBlocks } from "./render/docx";
export { blocksToPdf } from "./render/pdf";
export { blocksToMarkdown, blocksToHtml, markdownToBlocks, blocksToText } from "./render/blocks";
export { buildTemplateData, templateFields, validate } from "./engine/data";
export * from "./index";

/**
 * Crea (una sola vez por proceso) el motor y sus manejadores HTTP.
 * Sobrevive a las recargas en caliente de Next.js en desarrollo.
 * Persistencia: el `store` explícito manda; si no hay y `DATABASE_URL` está definida, Postgres (`PostgresStore`, con el
 * esquema creado solo antes de la primera operación); si tampoco, JSON en disco (`FileStore` en `dataDir/db`).
 */
export function defineCapabase(config: CapabaseConfig): { app: Capabase; handlers: ReturnType<typeof createHandlers> } {
  const key = `__capabase_${config.pack.id}`;
  const g = globalThis as unknown as Record<string, { app: Capabase; handlers: ReturnType<typeof createHandlers> } | undefined>;
  if (!g[key]) {
    const dataDir = config.dataDir ?? process.env.CAPABASE_DATA_DIR ?? path.join(process.cwd(), ".data");
    const store = config.store ?? postgresStoreFromEnv();
    const app = new Capabase({ ...config, dataDir, store });
    g[key] = { app, handlers: createHandlers(app) };
  }
  return g[key]!;
}
