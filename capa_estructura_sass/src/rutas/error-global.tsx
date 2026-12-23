"use client";

import * as React from "react";
import { AlertCircle, RotateCw } from "lucide-react";

import { Button } from "../ui/button";

export interface ErrorGlobalProps {
  /** El error que llegó al límite global; nunca se muestra (solo se avisa) */
  error: Error;
  /** Vuelve a dibujar la pantalla (el `reset` de Next) */
  reset: () => void;
  /** Avisa el error al registro de errores del nicho (RF-48); un fallo suyo no rompe la pantalla */
  avisar?: (error: unknown) => unknown;
}

/** Mensaje canónico del error sin detalle (skill `reglas-proyecto` §Mensajes) */
const ALGO_NO_SALIO = "Algo no salió bien. Inténtalo de nuevo.";

/**
 * Pantalla de error global (RF-48): la monta `app/global-error.tsx` de cada nicho. Al montarse avisa el error una vez
 * y muestra el mensaje canónico con «Reintentar»; ningún texto técnico del error llega a la pantalla.
 */
export default function ErrorGlobal({ error, reset, avisar }: ErrorGlobalProps) {
  const avisado = React.useRef(false);
  React.useEffect(() => {
    if (avisado.current) return;
    avisado.current = true;
    try {
      const r = avisar?.(error);
      if (r && typeof (r as PromiseLike<unknown>).then === "function") Promise.resolve(r).catch(() => undefined);
    } catch {
      // un aviso que falla no cambia lo que ve la persona
    }
  }, [error, avisar]);

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-10 text-foreground">
      <div role="alert" className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
        <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
        <p className="text-base leading-relaxed text-pretty">{ALGO_NO_SALIO}</p>
        <Button type="button" variant="outline" onClick={() => reset()}>
          <RotateCw aria-hidden="true" />
          Reintentar
        </Button>
      </div>
    </main>
  );
}
