import Link from "next/link";
import { Ban, Clock, CreditCard, Gauge, Headset, MailWarning, type LucideIcon } from "lucide-react";

import type { Franja } from "@/lib/tipos-estructura";
import { cn } from "@/lib/utils";

const ESTILOS: Record<Franja["tipo"], { icono: LucideIcon; contenedor: string; icono_: string; accion: string }> = {
  prueba: {
    icono: Clock,
    contenedor: "bg-primary/10 text-foreground border-primary/20",
    icono_: "text-primary",
    accion: "border-primary/30 bg-card text-primary hover:bg-primary/5",
  },
  correo_sin_verificar: {
    icono: MailWarning,
    contenedor: "bg-primary/10 text-foreground border-primary/20",
    icono_: "text-primary",
    accion: "border-primary/30 bg-card text-primary hover:bg-primary/5",
  },
  cuota: {
    icono: Gauge,
    contenedor: "bg-warning/10 text-foreground border-warning/25",
    icono_: "text-warning",
    accion: "border-warning/35 bg-card text-warning hover:bg-warning/5",
  },
  pago_pendiente: {
    icono: CreditCard,
    contenedor: "bg-warning/10 text-foreground border-warning/25",
    icono_: "text-warning",
    accion: "border-warning/35 bg-card text-warning hover:bg-warning/5",
  },
  suspendida: {
    icono: Ban,
    contenedor: "bg-destructive/10 text-foreground border-destructive/25",
    icono_: "text-destructive",
    accion: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/90",
  },
  soporte: {
    icono: Headset,
    contenedor: "bg-foreground text-background border-transparent",
    icono_: "text-background",
    accion: "border-background/40 bg-transparent text-background hover:bg-background/10",
  },
};

export interface FranjaCuentaProps {
  franjas: Franja[];
  className?: string;
}

/**
 * Franjas de estado de cuenta. Ponla justo después de la barra de navegación, como hermana
 * directa del contenido de la página: la franja de soporte queda fija arriba al desplazarse.
 */
export function FranjaCuenta({ franjas, className }: FranjaCuentaProps) {
  if (franjas.length === 0) return null;
  const soporte = franjas.filter((f) => f.tipo === "soporte");
  const resto = franjas.filter((f) => f.tipo !== "soporte");

  return (
    <>
      {soporte.map((franja, i) => (
        <FilaFranja key={`soporte-${i}`} franja={franja} className="sticky top-0 z-50" />
      ))}
      {resto.length > 0 && (
        <section aria-label="Estado de tu cuenta" className={cn("flex flex-col", className)}>
          {resto.map((franja, i) => (
            <FilaFranja key={`${franja.tipo}-${i}`} franja={franja} />
          ))}
        </section>
      )}
    </>
  );
}

function FilaFranja({ franja, className }: { franja: Franja; className?: string }) {
  const estilo = ESTILOS[franja.tipo];
  const Icono = estilo.icono;
  const esUrgente = franja.tipo === "suspendida" || franja.tipo === "pago_pendiente";

  return (
    <div role={franja.tipo === "soporte" ? "status" : undefined} className={cn("border-b", estilo.contenedor, className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <Icono className={cn("mt-0.5 size-4 shrink-0", estilo.icono_)} aria-hidden="true" />
          <p className={cn("text-sm leading-relaxed text-pretty", franja.tipo === "soporte" && "font-medium")}>
            {esUrgente && <span className="sr-only">Importante: </span>}
            {franja.texto}
          </p>
        </div>
        {franja.accion && (
          <Link
            href={franja.accion.href}
            className={cn(
              "ml-6.5 inline-flex h-8 shrink-0 items-center self-start rounded-md border px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:ml-0 sm:self-auto",
              franja.tipo === "soporte" && "focus-visible:ring-background/60",
              estilo.accion,
            )}
          >
            {franja.accion.etiqueta}
          </Link>
        )}
      </div>
    </div>
  );
}
