import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface WizardStepperProps {
  steps: readonly string[];
  /** Paso activo, desde 1 */
  current: number;
  /** Último paso al que se puede saltar con un clic */
  maxReachable: number;
  onSelect: (step: number) => void;
}

/** Píldoras de pasos: la activa rellena, las hechas con marca, el resto apagadas */
export function WizardStepper({ steps, current, maxReachable, onSelect }: WizardStepperProps) {
  return (
    <nav aria-label="Pasos para crear el documento">
      <ol className="flex items-center gap-1 overflow-x-auto pb-1">
        {steps.map((label, index) => {
          const n = index + 1;
          const done = n < current;
          const active = n === current;
          const reachable = n <= maxReachable && !active;
          return (
            <li key={label} className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => reachable && onSelect(n)}
                disabled={!reachable}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                  active && "bg-primary text-primary-foreground",
                  done && "text-primary hover:bg-accent",
                  !active && !done && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                    active && "border-primary-foreground/40 bg-primary-foreground/15",
                    done && "border-primary bg-primary text-primary-foreground",
                    !active && !done && "border-border",
                  )}
                  aria-hidden
                >
                  {done ? <CheckIcon className="size-3" /> : n}
                </span>
                <span className="text-sm font-medium whitespace-nowrap">
                  <span className="sr-only">Paso {n}: </span>
                  {label}
                  {done && <span className="sr-only"> (completado)</span>}
                </span>
              </button>
              {index < steps.length - 1 ? <span className={cn("mx-1 h-px w-4 shrink-0 sm:w-6", done ? "bg-primary" : "bg-border")} aria-hidden /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
