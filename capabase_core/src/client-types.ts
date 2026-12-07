export type * from "./types";
/** Una fila de `GET notifications/preferences` (RF-27) */
export type { PreferenciaAviso } from "./avisos/preferencias";
/** Un aviso de la app en `GET notifications` (RF-25) */
export type { AvisoApp } from "./avisos/avisos";
export interface FolderEntryInfo {
  name: string;
  path: string;
  kind: "file" | "folder";
  size?: number;
  modifiedAt?: string;
}
