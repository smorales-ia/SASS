import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Bell, Building2, CreditCard, Lock, ShieldCheck, User, Users } from "lucide-react";

import { cn } from "@/lib/utils";

export type SeccionConfiguracion =
  | "perfil"
  | "empresa"
  | "equipo"
  | "seguridad"
  | "avisos"
  | "plan"
  | "privacidad";

const SECCIONES: { id: SeccionConfiguracion; etiqueta: string; icono: LucideIcon }[] = [
  { id: "perfil", etiqueta: "Perfil", icono: User },
  { id: "empresa", etiqueta: "Empresa", icono: Building2 },
  { id: "equipo", etiqueta: "Equipo", icono: Users },
  { id: "seguridad", etiqueta: "Seguridad", icono: ShieldCheck },
  { id: "avisos", etiqueta: "Avisos", icono: Bell },
  { id: "plan", etiqueta: "Plan", icono: CreditCard },
  { id: "privacidad", etiqueta: "Privacidad", icono: Lock },
];

export interface ConfiguracionMarcoProps {
  productName: string;
  seccionActiva: SeccionConfiguracion;
  hrefs: Record<SeccionConfiguracion, string>;
  /** false muestra el aviso de solo administrador sobre el contenido. */
  puedeEditar?: boolean;
  children: React.ReactNode;
}

export function ConfiguracionMarco({
  productName,
  seccionActiva,
  hrefs,
  puedeEditar = true,
  children,
}: ConfiguracionMarcoProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-10">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{productName}</p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Configuración</h1>
      </header>

      <div className="flex min-w-0 flex-col gap-6 md:flex-row md:gap-10">
        <nav aria-label="Secciones de configuración" className="-mx-4 min-w-0 md:mx-0 md:w-48 md:shrink-0">
          <ul className="flex gap-1 overflow-x-auto border-b px-4 md:sticky md:top-6 md:flex-col md:overflow-visible md:border-b-0 md:px-0">
            {SECCIONES.map(({ id, etiqueta, icono: Icono }) => {
              const activa = id === seccionActiva;
              return (
                <li key={id} className="shrink-0">
                  <Link
                    href={hrefs[id]}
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

        <main className="flex min-w-0 flex-1 flex-col gap-6">
          {!puedeEditar ? (
            <div
              role="note"
              className="flex items-start gap-3 rounded-lg border bg-muted px-4 py-3 text-sm leading-relaxed"
            >
              <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <p>
                <span className="font-medium">Solo un administrador puede cambiar esto.</span>{" "}
                <span className="text-muted-foreground">
                  Puedes ver la información, pero no editarla. Si necesitas un cambio, pídeselo a
                  quien administra tu empresa.
                </span>
              </p>
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
