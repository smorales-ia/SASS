import { Scale } from "lucide-react";
import { cn } from "@/lib/utils";

/** Cuadro azul marino con la balanza: la marca del producto en el menú, el ingreso y los mensajes de sesión */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-md bg-ink text-ink-foreground", className)} aria-hidden>
      <Scale className="size-5" />
    </span>
  );
}

export function BrandName({ className }: { className?: string }) {
  return <span className={cn("text-sm font-bold tracking-tight text-primary", className)}>Escritura en un clic</span>;
}
