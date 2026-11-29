import { TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

/** Aviso ámbar: borradores, confirmaciones pendientes y advertencias que no son errores */
export function WarningAlert({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <Alert className={cn("border-warning/30 bg-warning-surface text-warning-foreground [&>svg]:text-warning", className)}>
      <TriangleAlertIcon aria-hidden />
      {title ? <AlertTitle className="text-warning-foreground">{title}</AlertTitle> : null}
      <AlertDescription className="text-warning-foreground/90">{children}</AlertDescription>
    </Alert>
  );
}
