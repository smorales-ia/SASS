import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Archivos", "Plantilla", "Parámetros"] as const;

export function Stepper({ current, maxReachable, onSelect }: { current: 1 | 2 | 3; maxReachable: number; onSelect: (step: 1 | 2 | 3) => void }) {
  return (
    <nav aria-label="Pasos para crear el documento">
      <ol className="flex items-center gap-2">
        {STEPS.map((label, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const done = n < current;
          const active = n === current;
          const reachable = n <= maxReachable && !active;
          return (
            <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
              <button
                type="button"
                onClick={() => reachable && onSelect(n)}
                disabled={!reachable}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-md p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                  reachable && "hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold",
                    active && "border-accent bg-accent text-accent-foreground",
                    done && "border-primary bg-primary text-primary-foreground",
                    !active && !done && "border-border bg-card text-muted-foreground",
                  )}
                >
                  {done ? <CheckIcon className="size-4" aria-hidden /> : n}
                </span>
                <span className={cn("text-sm", active ? "font-semibold text-foreground" : "text-muted-foreground", !active && "hidden sm:inline")}>
                  <span className="sr-only">Paso {n}: </span>
                  {label}
                  {done && <span className="sr-only"> (completado)</span>}
                </span>
              </button>
              {i < STEPS.length - 1 && <span className={cn("h-0.5 flex-1 rounded-full", done ? "bg-primary" : "bg-border")} aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
