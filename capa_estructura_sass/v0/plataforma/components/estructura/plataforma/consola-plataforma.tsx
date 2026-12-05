"use client"

import * as React from "react"
import Link from "next/link"
import {
  BellRing,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  ScrollText,
  ShieldCheck,
  Tags,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { OperadorActual, SeccionPlataforma } from "@/lib/tipos-plataforma"
import { cn } from "@/lib/utils"
import { BotonAccion, useAccion } from "./accion"
import { MarcaPlataforma } from "./comunes"

const secciones: { id: SeccionPlataforma; etiqueta: string; icono: React.ComponentType<{ className?: string }> }[] = [
  { id: "resumen", etiqueta: "Resumen", icono: LayoutDashboard },
  { id: "empresas", etiqueta: "Empresas", icono: Building2 },
  { id: "planes", etiqueta: "Planes", icono: Tags },
  { id: "cobros", etiqueta: "Cobros", icono: Receipt },
  { id: "avisos", etiqueta: "Avisos", icono: BellRing },
  { id: "bitacora", etiqueta: "Bitácora", icono: ScrollText },
  { id: "operadores", etiqueta: "Operadores", icono: ShieldCheck },
]

export interface ConsolaPlataformaProps {
  productName: string
  seccionActiva?: SeccionPlataforma
  rutas: Record<SeccionPlataforma, string>
  operador: OperadorActual
  onSalir: () => Promise<void>
  children: React.ReactNode
}

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("")
}

function Navegacion({
  seccionActiva,
  rutas,
  alNavegar,
}: {
  seccionActiva?: SeccionPlataforma
  rutas: Record<SeccionPlataforma, string>
  alNavegar?: () => void
}) {
  return (
    <nav aria-label="Secciones de la plataforma" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="flex flex-col gap-0.5">
        {secciones.map(({ id, etiqueta, icono: Icono }) => {
          const activa = seccionActiva === id
          return (
            <li key={id}>
              <Link
                href={rutas[id]}
                onClick={alNavegar}
                aria-current={activa ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors outline-none",
                  "focus-visible:ring-2 focus-visible:ring-background/70",
                  activa
                    ? "bg-background/15 font-medium text-background"
                    : "text-background/70 hover:bg-background/10 hover:text-background",
                )}
              >
                <Icono className="size-4 shrink-0" aria-hidden="true" />
                {etiqueta}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function PieOperador({ operador, onSalir }: { operador: OperadorActual; onSalir: () => Promise<void> }) {
  const { ejecutar, pendiente, error } = useAccion(onSalir)
  return (
    <div className="flex flex-col gap-3 border-t border-background/15 px-4 py-4">
      <div className="flex items-center gap-3">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background/15 text-xs font-semibold"
          aria-hidden="true"
        >
          {iniciales(operador.nombre)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{operador.nombre}</p>
          <p className="truncate text-xs text-background/65">{operador.email}</p>
        </div>
      </div>
      <BotonAccion
        variant="ghost"
        size="sm"
        className="justify-start text-background/80 hover:bg-background/10 hover:text-background focus-visible:ring-background/60"
        pendiente={pendiente}
        textoPendiente="Saliendo…"
        onClick={() => ejecutar()}
      >
        <LogOut aria-hidden="true" />
        Salir
      </BotonAccion>
      {error ? (
        <p role="alert" className="text-xs leading-relaxed text-background">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ConsolaPlataforma({ productName, seccionActiva, rutas, operador, onSalir, children }: ConsolaPlataformaProps) {
  const [menuAbierto, setMenuAbierto] = React.useState(false)

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:ring-[3px] focus:ring-ring/50"
      >
        Ir al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-foreground text-background lg:flex">
        <div className="flex h-14 items-center border-b border-background/15 px-5">
          <MarcaPlataforma productName={productName} />
        </div>
        <Navegacion seccionActiva={seccionActiva} rutas={rutas} />
        <PieOperador operador={operador} onSalir={onSalir} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-foreground px-4 text-background lg:hidden">
        <MarcaPlataforma productName={productName} />
        <Sheet open={menuAbierto} onOpenChange={setMenuAbierto}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-background hover:bg-background/10 hover:text-background focus-visible:ring-background/60"
              aria-label="Abrir menú"
            >
              <Menu aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-72 flex-col gap-0 border-0 bg-foreground p-0 text-background">
            <SheetHeader className="h-14 justify-center border-b border-background/15 px-5 py-0">
              <SheetTitle className="text-background">
                <MarcaPlataforma productName={productName} />
              </SheetTitle>
              <SheetDescription className="sr-only">Menú de secciones de la plataforma</SheetDescription>
            </SheetHeader>
            <Navegacion seccionActiva={seccionActiva} rutas={rutas} alNavegar={() => setMenuAbierto(false)} />
            <PieOperador operador={operador} onSalir={onSalir} />
          </SheetContent>
        </Sheet>
      </header>

      <main id="contenido" className="lg:pl-60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  )
}
