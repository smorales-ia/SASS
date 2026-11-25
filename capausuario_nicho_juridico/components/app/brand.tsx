import { Scale } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md bg-brand text-brand-foreground", className)} aria-hidden>
      <Scale className="size-4" />
    </span>
  );
}

export function BrandName({ className }: { className?: string }) {
  return <span className={cn("font-heading text-base font-semibold tracking-tight", className)}>Escritura en un clic</span>;
}
