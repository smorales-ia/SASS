import type { LucideIcon } from "lucide-react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/format";

/** Estado vacío: tarjeta punteada que explica qué falta y ofrece la acción siguiente */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("border border-dashed border-border bg-card py-0 ring-0", className)}>
      <CardContent className="flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center">
        <span className="mb-4 grid size-14 place-items-center rounded-full bg-muted text-primary">
          <Icon className="size-6" aria-hidden />
        </span>
        <h2 className="text-lg font-bold text-primary">{title}</h2>
        {description ? <div className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</div> : null}
        {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
      </CardContent>
    </Card>
  );
}

/** Error en lenguaje humano con opción de reintentar; `safe` recuerda que nada se perdió */
export function ErrorState({
  title = "No pudimos cargar esta información",
  error,
  description,
  onRetry,
  safe = false,
  className,
}: {
  title?: string;
  error?: unknown;
  description?: string;
  onRetry?: () => void;
  safe?: boolean;
  className?: string;
}) {
  const detail = description ?? (error ? errorMessage(error) : undefined);
  return (
    <Card role="alert" className={cn("border border-brand/40 bg-card py-0 ring-0", className)}>
      <CardContent className="flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center">
        <span className="mb-4 grid size-14 place-items-center rounded-full bg-muted text-brand">
          <RotateCcw className="size-6" aria-hidden />
        </span>
        <h2 className="text-lg font-bold text-primary">{title}</h2>
        {detail ? <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{detail}</p> : null}
        {safe ? <p className="mt-2 text-xs font-medium text-muted-foreground">Nada se perdió. Tus archivos siguen a salvo.</p> : null}
        {onRetry ? (
          <Button className="mt-5" variant="outline" onClick={onRetry}>
            <RotateCcw data-icon="inline-start" aria-hidden /> Reintentar
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** Carga que dice qué está pasando (nunca un spinner solo) */
export function LoadingState({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" className={cn("flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground", className)}>
      <Loader2 className="size-4 animate-spin" aria-hidden />
      <span>{label}</span>
    </div>
  );
}
