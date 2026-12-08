"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, Clock, CreditCard, Gauge, Headset, MailWarning, type LucideIcon } from "lucide-react";
import type { Franja } from "@capabase/core/client";

import { cn } from "../lib/utils";
import { BotonAccion } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";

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
    // Texto sobre `--destructive`: `text-background` (respuesta RF-34 · P1).
    accion: "border-transparent bg-destructive text-background hover:bg-destructive/90",
  },
  soporte: {
    icono: Headset,
    contenedor: "bg-foreground text-background border-transparent",
    icono_: "text-background",
    accion: "border-background/40 bg-transparent text-background hover:bg-background/10",
  },
};

const ENLACE_ENVIADO = "Te enviamos un enlace nuevo. Revisa también la carpeta de spam.";

export interface FranjaCuentaProps {
  /** Las franjas que arma el núcleo en `GET account`, en su orden. */
  franjas: Franja[];
  /** Envía otro enlace de confirmación; con él, la franja de correo sin verificar lleva «Reenviar». */
  onReenviar?: () => Promise<void>;
  className?: string;
}

/**
 * Franjas de estado de cuenta (RF-40, adaptadas de `v0/avisos`). Van justo después de la barra, como hermanas del
 * contenido de la página: la franja de soporte queda fija arriba al desplazarse. Cada franja dice lo que manda el
 * servidor y lleva su acción como enlace solo si el servidor la trae.
 */
export function FranjaCuenta({ franjas, onReenviar, className }: FranjaCuentaProps) {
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
            <FilaFranja key={`${franja.tipo}-${i}`} franja={franja} onReenviar={franja.tipo === "correo_sin_verificar" ? onReenviar : undefined} />
          ))}
        </section>
      )}
    </>
  );
}

function FilaFranja({ franja, className, onReenviar }: { franja: Franja; className?: string; onReenviar?: () => Promise<void> }) {
  const estilo = ESTILOS[franja.tipo] ?? ESTILOS.prueba;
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
        {onReenviar && <Reenviar onReenviar={onReenviar} clase={estilo.accion} />}
      </div>
    </div>
  );
}

/** «Reenviar» de la franja de correo sin verificar: el resultado (o el error del núcleo, tal cual) queda en la franja. */
function Reenviar({ onReenviar, clase }: { onReenviar: () => Promise<void>; clase: string }) {
  const [enviado, setEnviado] = useState(false);
  const reenviar = useAccion<void>(async () => {
    setEnviado(false);
    await onReenviar();
    setEnviado(true);
  });

  return (
    <div className="ml-6.5 flex flex-col gap-1.5 sm:ml-0 sm:items-end">
      <BotonAccion
        variant="outline"
        size="sm"
        className={cn("h-8 w-auto self-start sm:self-auto", clase)}
        pendiente={reenviar.pendiente}
        textoPendiente="Reenviando…"
        onClick={() => reenviar.ejecutar()}
      >
        Reenviar
      </BotonAccion>
      {enviado && (
        <p role="status" className="text-sm leading-relaxed">
          {ENLACE_ENVIADO}
        </p>
      )}
      {reenviar.error && (
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          {reenviar.error}
        </p>
      )}
    </div>
  );
}
