import { cn } from "@/lib/utils";

/**
 * Barra fija al pie del contenido, como la del asistente de v0: ocupa todo el ancho del área
 * principal (compensa el relleno de `main`) y se queda pegada abajo al desplazarse.
 */
export function BottomBar({ children, note, className }: { children: React.ReactNode; note?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("sticky bottom-0 z-10 -mx-4 -mb-6 mt-8 border-t border-border bg-card/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mb-9 lg:px-10", className)}>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">{children}</div>
      {note ? <div className="mx-auto mt-2 hidden max-w-[1440px] text-right text-[11px] text-muted-foreground sm:block">{note}</div> : null}
    </div>
  );
}
