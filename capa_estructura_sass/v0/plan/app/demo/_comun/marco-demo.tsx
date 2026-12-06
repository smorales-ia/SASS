import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export function MarcoDemo({
  titulo,
  descripcion,
  children,
}: {
  titulo: string
  descripcion?: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-3">
        <Link
          href="/demo"
          className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Todas las demos
        </Link>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Demo · Configuración · Plan</p>
          <h1 className="text-2xl font-semibold text-balance">{titulo}</h1>
          {descripcion && <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{descripcion}</p>}
        </div>
      </header>
      {children}
    </main>
  )
}

export const esperar = (ms = 600) => new Promise<void>((resolver) => setTimeout(resolver, ms))
