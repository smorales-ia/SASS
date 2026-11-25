export type * from "./types";
export interface FolderEntryInfo {
  name: string;
  path: string;
  kind: "file" | "folder";
  size?: number;
  modifiedAt?: string;
}
