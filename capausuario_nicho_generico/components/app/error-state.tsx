import { RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  /** Qué pasó, en lenguaje humano */
  title: string;
  /** Qué hacer o el motivo concreto */
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** Muestra "nada se perdió" */
  preserved?: boolean;
  action?: React.ReactNode;
  className?: string;
}

export function ErrorState({ title, description, onRetry, retryLabel = "Reintentar", preserved, action, className }: ErrorStateProps) {
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-card px-6 py-12 text-center", className)}>
      <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive" aria-hidden>
        <TriangleAlertIcon className="size-6" />
      </div>
      <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">{title}</h2>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {preserved && <p className="text-sm font-medium text-foreground">Nada se perdió: tus archivos y documentos siguen guardados.</p>}
      {(onRetry || action) && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {onRetry && (
            <Button onClick={onRetry} size="lg">
              <RefreshCwIcon data-icon="inline-start" aria-hidden />
              {retryLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
