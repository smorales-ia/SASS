"use client";

/**
 * Marco de la consola del operador (desde `v0/plataforma`): la marca del producto, las 8 secciones, el nombre y el correo
 * del operador de la sesión (respuesta RF-41 · P1) y «Salir»; en móvil, el menú en una hoja lateral.
 */
import * as React from "react";
import Link from "next/link";
import { BellRing, Building2, LayoutDashboard, LogOut, Mail, Menu, Receipt, ScrollText, ShieldCheck, Tags, type LucideIcon } from "lucide-react";
import type { OperadorActual } from "@capabase/core/client";

import { BotonAccion } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { cn } from "../lib/utils";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "../ui/sheet";
import { MarcaPlataforma } from "./comunes";
import { hrefPlataforma, SECCIONES, type PantallaPlataforma, type SeccionPlataforma } from "./secciones";

const iconos: Record<SeccionPlataforma, LucideIcon> = {
  resumen: LayoutDashboard,
  empresas: Building2,
  planes: Tags,
  cobros: Receipt,
  avisos: BellRing,
  bitacora: ScrollText,
  operadores: ShieldCheck,
  contactos: Mail,
};

export interface ConsolaPlataformaProps {
  productName: string;
  seccionActiva?: SeccionPlataforma;
  operador: OperadorActual;
  onSalir: () => Promise<void>;
  children: React.ReactNode;
}

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function Navegacion({ seccionActiva, alNavegar }: { seccionActiva?: SeccionPlataforma; alNavegar?: () => void }) {
  return (
    <nav aria-label="Secciones de la plataforma" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="flex flex-col gap-0.5">
        {SECCIONES.map(({ id, etiqueta }) => {
          const Icono = iconos[id];
          const activa = seccionActiva === id;
          return (
            <li key={id}>
              <Link
                href={hrefPlataforma({ tipo: id } as PantallaPlataforma)}
                onClick={alNavegar}
                aria-current={activa ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors outline-none",
                  "focus-visible:ring-2 focus-visible:ring-background/70",
                  activa ? "bg-background/15 font-medium text-background" : "text-background/70 hover:bg-background/10 hover:text-background",
                )}
              >
                <Icono className="size-4 shrink-0" aria-hidden="true" />
                {etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PieOperador({ operador, onSalir }: { operador: OperadorActual; onSalir: () => Promise<void> }) {
  const { ejecutar, pendiente, error } = useAccion<void>(onSalir, { mantenerTrasExito: true });
  return (
    <div className="flex flex-col gap-3 border-t border-background/15 px-4 py-4">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background/15 text-xs font-semibold" aria-hidden="true">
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
        className="h-8 justify-start text-background/80 hover:bg-background/10 hover:text-background focus-visible:ring-background/60"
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
  );
}

export function ConsolaPlataforma({ productName, seccionActiva, operador, onSalir, children }: ConsolaPlataformaProps) {
  const [menuAbierto, setMenuAbierto] = React.useState(false);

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
        <Navegacion seccionActiva={seccionActiva} />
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
          <SheetContent side="left" className="flex w-72 max-w-[85vw] flex-col gap-0 border-0 bg-foreground p-0 text-background">
            <SheetHeader className="h-14 justify-center border-b border-background/15 px-5 py-0">
              <SheetTitle className="text-background">
                <MarcaPlataforma productName={productName} />
              </SheetTitle>
              <SheetDescription className="sr-only">Menú de secciones de la plataforma</SheetDescription>
            </SheetHeader>
            <Navegacion seccionActiva={seccionActiva} alNavegar={() => setMenuAbierto(false)} />
            <PieOperador operador={operador} onSalir={onSalir} />
          </SheetContent>
        </Sheet>
      </header>

      <main id="contenido" tabIndex={-1} className="outline-none lg:pl-60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
