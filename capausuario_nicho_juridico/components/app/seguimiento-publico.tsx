"use client";

import { ApiError, api } from "@capabase/core/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BrandMark, BrandName } from "@/components/app/brand";
import { ErrorState, LoadingState } from "@/components/app/states";
import { TEXTOS, vistaPublica } from "@/lib/seguimiento";
import { useResource } from "@/lib/use-resource";

/**
 * #66 RF-73 · vista pública de un enlace de seguimiento, sin sesión: la empresa, el código de la operación, la etapa, el
 * próximo paso y sus fechas. Vencido o anulado, el mensaje de la API; sin red, el canónico del SDK. A 375 px sin desborde
 */
export function SeguimientoPublico({ token }: { token: string }) {
  const vista = useResource(() => api.trackingView(token), [token]);
  // reintentar solo sirve sin conexión: un enlace vencido o anulado responde igual
  const sinRed = vista.error instanceof ApiError && vista.error.status === 0;

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex items-center gap-2">
        <BrandMark />
        <BrandName />
      </div>
      {vista.error ? (
        <ErrorState title={TEXTOS.publicoError} error={vista.error} onRetry={sinRed ? () => void vista.reload() : undefined} />
      ) : vista.loading || !vista.data ? (
        <LoadingState label={TEXTOS.publicoCargando} />
      ) : (
        <Vista datos={vistaPublica(vista.data)} />
      )}
    </main>
  );
}

function Vista({ datos }: { datos: ReturnType<typeof vistaPublica> }) {
  return (
    <Card className="py-0">
      <CardHeader className="p-5 pb-2">
        <CardTitle>
          <h1 className="text-xl font-bold text-primary">{datos.titulo}</h1>
        </CardTitle>
        <p className="text-sm break-words text-muted-foreground">{datos.empresa}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-5 pt-2 text-sm">
        <div className="space-y-1">
          <p className="font-semibold break-words text-primary">{datos.operacion}</p>
          <p className="break-words text-primary">{datos.etapaActual}</p>
          {datos.proximoPaso ? <p className="break-words text-primary">{datos.proximoPaso}</p> : null}
          <p className="text-muted-foreground">{datos.inicio}</p>
        </div>
        {datos.etapas.length ? (
          <ol className="space-y-1 border-l-2 border-border pl-3">
            {datos.etapas.map((e, i) => (
              <li key={i} className="break-words text-primary">
                {e}
              </li>
            ))}
          </ol>
        ) : null}
        <p className="text-xs text-muted-foreground">{datos.vence}</p>
      </CardContent>
    </Card>
  );
}
