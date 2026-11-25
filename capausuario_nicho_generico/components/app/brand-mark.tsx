import { FilesIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marca visual: solo un ícono abstracto de documentos */
export function BrandMark({ className, withName = true }: { className?: string; withName?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-bold", className)}>
      <span className="flex size-8 items-center justify-center rounded-md bg-accent text-accent-foreground" aria-hidden>
        <FilesIcon className="size-4.5" />
      </span>
      {withName && <span className="text-sm leading-tight">Generador de documentos</span>}
    </span>
  );
}
