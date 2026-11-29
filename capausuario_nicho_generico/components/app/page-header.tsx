export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: React.ReactNode; title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-sm text-muted-foreground">{eyebrow}</div>}
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground md:text-3xl">{title}</h1>
        {description && <div className="mt-1 text-sm text-muted-foreground text-pretty md:text-base">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
      {children}
    </p>
  );
}
