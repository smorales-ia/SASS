import * as React from "react";
import { ArrowLeft } from "lucide-react";

import { Button } from "../ui/button";

interface MarcoPasoProps {
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
  /** Botón principal del pie (Continuar, Ir al inicio…). */
  accionPrincipal: React.ReactNode;
  onAtras?: () => void;
  atrasDeshabilitado?: boolean;
  onSubmit?: (evento: React.FormEvent<HTMLFormElement>) => void;
}

/** Marco común de cada paso del asistente: título, contenido y pie fijo con Atrás y la acción principal. */
export function MarcoPaso({ titulo, descripcion, children, accionPrincipal, onAtras, atrasDeshabilitado, onSubmit }: MarcoPasoProps) {
  const contenido = (
    <>
      <div className="flex-1">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
          <div className="flex flex-col gap-2">
            <h1
              data-titulo-paso=""
              tabIndex={-1}
              className="text-2xl font-semibold tracking-tight text-balance outline-none sm:text-3xl"
            >
              {titulo}
            </h1>
            {descripcion && <p className="leading-relaxed text-pretty text-muted-foreground">{descripcion}</p>}
          </div>
          {children}
        </div>
      </div>
      <div className="sticky bottom-0 border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {onAtras ? (
            <Button type="button" variant="ghost" onClick={onAtras} disabled={atrasDeshabilitado}>
              <ArrowLeft aria-hidden="true" />
              Atrás
            </Button>
          ) : (
            <span />
          )}
          {accionPrincipal}
        </div>
      </div>
    </>
  );

  if (onSubmit) {
    return (
      <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
        {contenido}
      </form>
    );
  }
  return <div className="flex flex-1 flex-col">{contenido}</div>;
}
