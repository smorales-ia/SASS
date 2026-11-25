import { normalizeText } from "@capabase/core";
import type { DocumentTypeDef, StoredFile } from "@capabase/core/client";

export const READ_STATUS: Record<StoredFile["readStatus"], { label: string; tone: "neutral" | "success" | "warning" | "danger" }> = {
  pendiente: { label: "Sin leer", tone: "neutral" },
  leido: { label: "Leído", tone: "success" },
  ilegible: { label: "Ilegible", tone: "danger" },
  no_soportado: { label: "Formato no soportado", tone: "danger" },
  no_se_lee: { label: "Se adjunta, no se lee", tone: "neutral" },
};

/** Tipo de documento: el que detectó el sistema o, antes de leer, una suposición por el nombre del archivo */
export function docTypeOf(file: Pick<StoredFile, "name" | "documentType">, types: DocumentTypeDef[]): { type?: DocumentTypeDef; guessed: boolean } {
  if (file.documentType) return { type: types.find((t) => t.id === file.documentType), guessed: false };
  const n = normalizeText(file.name.replace(/[_\-.]+/g, " "));
  const compact = n.replace(/\s+/g, "");
  const hit = types.find((t) =>
    (t.keywords ?? []).some((k) => {
      const nk = normalizeText(k);
      return nk.length <= 4 ? new RegExp(`(^|[^a-z])${nk}([^a-z]|$)`).test(n) : n.includes(nk) || compact.includes(nk.replace(/\s+/g, ""));
    }),
  );
  return { type: hit, guessed: true };
}

export const ACCEPTED_FILES = ".pdf,.docx,.xls,.xlsx,.csv,.txt,.md,.json,.png,.jpg,.jpeg,.webp";
