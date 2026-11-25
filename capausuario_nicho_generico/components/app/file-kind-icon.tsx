import { FileCodeIcon, FileIcon, FileImageIcon, FileSpreadsheetIcon, FileTextIcon, FileTypeIcon } from "lucide-react";
import { extensionOf } from "@/lib/jobs";

export function FileKindIcon({ name, className }: { name: string; className?: string }) {
  const ext = extensionOf(name);
  const Icon =
    ext === "pdf"
      ? FileTextIcon
      : ext === "docx" || ext === "doc"
        ? FileTypeIcon
        : ["xlsx", "xls", "csv"].includes(ext)
          ? FileSpreadsheetIcon
          : ["png", "jpg", "jpeg", "webp"].includes(ext)
            ? FileImageIcon
            : ["json", "md"].includes(ext)
              ? FileCodeIcon
              : ext === "txt"
                ? FileTextIcon
                : FileIcon;
  return <Icon className={className} aria-hidden />;
}

export function formatLabel(name: string): string {
  const ext = extensionOf(name);
  const map: Record<string, string> = { pdf: "PDF", docx: "Word", doc: "Word", xlsx: "Excel", xls: "Excel", csv: "CSV", png: "Imagen", jpg: "Imagen", jpeg: "Imagen", webp: "Imagen", txt: "Texto", md: "Texto", json: "JSON" };
  return map[ext] ?? (ext ? ext.toUpperCase() : "Archivo");
}
