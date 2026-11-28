import { FileTextIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Marca visual: cuadro primario con un documento y el nombre del producto.
 * El nombre llega del pack (`branding.productName`); la primera palabra va en tinta y el resto en primario.
 */
export function BrandLogo({ name, className, withName = true }: { name: string; className?: string; withName?: boolean }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
        <FileTextIcon className="size-4.5" strokeWidth={2.25} />
      </span>
      {withName && name && (
        <span className="font-heading text-base font-semibold tracking-tight text-foreground">
          {first}
          {rest.length > 0 && <span className="text-primary"> {rest.join(" ")}</span>}
        </span>
      )}
    </span>
  );
}
