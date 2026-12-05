import Link from "next/link";
import { ChevronLeft, FileStack } from "lucide-react";

/** Barra de navegación de ejemplo para mostrar los componentes en contexto. */
export function BarraDemo({ productName, children }: { productName: string; children?: React.ReactNode }) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <FileStack className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate">{productName}</span>
        </span>
        <div className="flex items-center gap-1">{children}</div>
      </div>
    </header>
  );
}

export function EncabezadoDemo({ titulo, descripcion, volver = "/demo" }: { titulo: string; descripcion?: string; volver?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Link
        href={volver}
        className="inline-flex items-center gap-1 self-start rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Demostraciones
      </Link>
      <h1 className="text-2xl font-semibold text-balance">{titulo}</h1>
      {descripcion && <p className="max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">{descripcion}</p>}
    </div>
  );
}

export function CasoDemo({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="flex scroll-mt-6 flex-col gap-3">
      <h2 id={`${id}-titulo`} className="text-sm font-semibold text-muted-foreground">
        {titulo}
      </h2>
      <div className="overflow-hidden rounded-lg border bg-background">{children}</div>
    </section>
  );
}

export function InterruptorError({ activo, onCambiar }: { activo: boolean; onCambiar: (valor: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 self-start rounded-md border bg-card px-3 py-2 text-sm">
      <input
        type="checkbox"
        checked={activo}
        onChange={(e) => onCambiar(e.target.checked)}
        className="size-4 accent-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      Simular error en las acciones
    </label>
  );
}
