export type * from "./types";
/** Una fila de `GET notifications/preferences` (RF-27) */
export type { PreferenciaAviso } from "./avisos/preferencias";
export interface FolderEntryInfo {
  name: string;
  path: string;
  kind: "file" | "folder";
  size?: number;
  modifiedAt?: string;
}
