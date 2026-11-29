import { cn } from "@/lib/utils";

/** Cabecera de página: antetítulo en azul enlace, título grande en azul marino, descripción y acción a la derecha */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow = "Espacio de trabajo",
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-link uppercase">{eyebrow}</p> : null}
        <h1 className="text-3xl font-extrabold tracking-tight text-balance text-primary sm:text-4xl">{title}</h1>
        {description ? <div className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">{description}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
