"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Bell, Building2, CreditCard, Lock, ShieldCheck, SlidersHorizontal, User, Users } from "lucide-react";

import { cn } from "../../lib/utils";

/** Entrada propia de un nicho en el menú de Configuración (va después de las secciones fijas). */
export interface EntradaConfiguracion {
  etiqueta: string;
  href: string;
}

const SECCIONES: { etiqueta: string; href: string; icono: LucideIcon }[] = [
  { etiqueta: "Perfil", href: "/configuracion/perfil", icono: User },
  { etiqueta: "Empresa", href: "/configuracion/empresa", icono: Building2 },
  { etiqueta: "Equipo", href: "/configuracion/equipo", icono: Users },
  { etiqueta: "Seguridad", href: "/configuracion/seguridad", icono: ShieldCheck },
  { etiqueta: "Avisos", href: "/configuracion/avisos", icono: Bell },
  { etiqueta: "Plan", href: "/configuracion/plan", icono: CreditCard },
  { etiqueta: "Privacidad", href: "/configuracion/privacidad", icono: Lock },
];

/** Una entrada está activa si la ruta es su `href` o una ruta dentro de él. */
function estaActiva(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface ConfiguracionMarcoProps {
  /** Entradas propias del nicho, en el orden en que se muestran después de «Privacidad». */
  entradasExtra?: EntradaConfiguracion[];
  children: React.ReactNode;
}

/** Marco de Configuración: encabezado y menú de secciones (las 7 fijas más las del nicho), con la actual marcada. */
export function ConfiguracionMarco({ entradasExtra = [], children }: ConfiguracionMarcoProps) {
  const pathname = usePathname();
  const entradas = [...SECCIONES, ...entradasExtra.map((e) => ({ ...e, icono: SlidersHorizontal }))];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Configuración</h1>
      </header>

      <div className="flex min-w-0 flex-col gap-6 md:flex-row md:gap-10">
        <nav aria-label="Secciones de configuración" className="-mx-4 min-w-0 md:mx-0 md:w-48 md:shrink-0">
          <ul className="flex gap-1 overflow-x-auto border-b px-4 md:sticky md:top-6 md:flex-col md:overflow-visible md:border-b-0 md:px-0">
            {entradas.map(({ etiqueta, href, icono: Icono }) => {
              const activa = estaActiva(pathname, href);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={activa ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      "md:rounded-md md:border-b-0 md:py-2",
                      activa
                        ? "border-primary font-medium text-foreground md:bg-muted"
                        : "border-transparent text-muted-foreground hover:text-foreground md:hover:bg-muted/60",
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

        <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
      </div>
    </div>
  );
}

/** Aviso para quien no es administrador en una pantalla que solo un administrador puede cambiar. */
export function AvisoSoloAdmin() {
  return (
    <div role="note" className="flex items-start gap-3 rounded-lg border bg-muted px-4 py-3 text-sm leading-relaxed">
      <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p>
        <span className="font-medium">Solo un administrador puede cambiar esto.</span>{" "}
        <span className="text-muted-foreground">
          Puedes ver la información, pero no editarla. Si necesitas un cambio, pídeselo a quien administra tu empresa.
        </span>
      </p>
    </div>
  );
}
