"use client";

import { AlertCircle, Clock, XIcon } from "lucide-react";

import { cn } from "../../lib/utils";

export interface AvisoVueltaPagoProps {
  /** Valor de `?pago=` al volver de la página de pago. Otros valores no muestran nada. */
  pago: string | null | undefined;
  onCerrar?: () => void;
}

const contenido = {
  confirmando: {
    texto: "Estamos confirmando tu pago. Activaremos tu plan apenas el procesador lo confirme; te avisaremos por correo.",
    Icono: Clock,
    caja: "border-primary/20 bg-primary/5",
    icono: "text-primary",
    rol: "status",
  },
  error: {
    texto: "No se pudo completar el pago. Intenta de nuevo o usa otro medio de pago.",
    Icono: AlertCircle,
    caja: "border-destructive/30 bg-destructive/5",
    icono: "text-destructive",
    rol: "alert",
  },
} as const;

/** Aviso al volver de la página de pago del proveedor (`?pago=confirmando` o `?pago=error`). */
export function AvisoVueltaPago({ pago, onCerrar }: AvisoVueltaPagoProps) {
  if (pago !== "confirmando" && pago !== "error") return null;
  const { texto, Icono, caja, icono, rol } = contenido[pago];
  return (
    <div role={rol} className={cn("flex items-start gap-3 rounded-lg border p-4 text-sm", caja)}>
      <Icono className={cn("mt-0.5 size-4 shrink-0", icono)} aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-relaxed text-pretty">{texto}</p>
      {onCerrar ? (
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar aviso"
          className="-m-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <XIcon className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
