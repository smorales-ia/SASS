import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepperStep {
  id: string;
  label: string;
  href?: string;
  /** Se puede navegar a este paso */
  enabled?: boolean;
  /** El paso ya quedó atrás con éxito */
  done?: boolean;
}

/** Pasos del flujo, como en el asistente de v0: segmentos con borde inferior y un círculo numerado */
export function Stepper({ steps, current, className }: { steps: StepperStep[]; current: string; className?: string }) {
  const currentIndex = Math.max(
    0,
    steps.findIndex((s) => s.id === current),
  );
  return (
    <ol className={cn("grid gap-2", className)} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label={`Paso ${currentIndex + 1} de ${steps.length}`}>
      {steps.map((s, i) => {
        const isCurrent = s.id === current;
        const reached = i <= currentIndex || !!s.done;
        const inner = (
          <>
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                s.done ? "bg-primary text-primary-foreground" : isCurrent ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground",
              )}
              aria-hidden
            >
              {s.done ? <Check className="size-4" /> : i + 1}
            </span>
            <span className="hidden truncate text-sm font-semibold sm:inline">{s.label}</span>
            <span className="sr-only">
              {s.label}
              {s.done ? " (completado)" : isCurrent ? " (paso actual)" : ""}
            </span>
          </>
        );
        const cls = cn("flex min-w-0 items-center gap-2 border-b-2 pb-3", reached ? "border-brand text-primary" : "border-border text-muted-foreground");
        return (
          <li key={s.id} aria-current={isCurrent ? "step" : undefined} className="min-w-0">
            {s.href && s.enabled && !isCurrent ? (
              <Link href={s.href} className={cn(cls, "rounded-sm outline-none hover:text-link focus-visible:ring-2 focus-visible:ring-ring")}>
                {inner}
              </Link>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
