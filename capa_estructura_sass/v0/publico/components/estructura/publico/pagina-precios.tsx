"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, FileText, Loader2, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Plan } from "@/lib/tipos-estructura";
import { CabeceraPublica } from "./cabecera-publica";
import { PiePublico } from "./pie-publico";
import { PreguntasFrecuentes } from "./preguntas-frecuentes";
import { TarjetaPlan, TarjetaPlanSkeleton } from "./tarjeta-plan";

export interface PaginaPreciosProps {
  productName: string;
  diasPrueba: number;
  planes: Plan[];
  hrefEntrar: string;
  hrefCrearCuenta: string;
  hrefContacto: string;
  hrefTerminos: string;
  hrefPrivacidad: string;
  hrefInicio?: string;
  /** Permite enlazar cada plan a un registro distinto (por ejemplo, con ?plan=id). */
  hrefCrearCuentaPlan?: (plan: Plan) => string;
  /** Muestra la lista de planes en estado de carga. */
  cargando?: boolean;
  /** Mensaje de error al cargar los planes. Si existe, reemplaza la lista. */
  error?: string;
  onReintentar?: () => Promise<void>;
}

export function PaginaPrecios({
  productName,
  diasPrueba,
  planes,
  hrefEntrar,
  hrefCrearCuenta,
  hrefContacto,
  hrefTerminos,
  hrefPrivacidad,
  hrefInicio,
  hrefCrearCuentaPlan,
  cargando = false,
  error,
  onReintentar,
}: PaginaPreciosProps) {
  const planesVisibles = React.useMemo(
    () => planes.filter((plan) => plan.visible).sort((a, b) => a.orden - b.orden),
    [planes],
  );

  const textoDias = diasPrueba === 1 ? "día" : "días";

  return (
    <div className="flex min-h-dvh flex-col">
      <CabeceraPublica
        productName={productName}
        hrefInicio={hrefInicio}
        hrefEntrar={hrefEntrar}
        hrefCrearCuenta={hrefCrearCuenta}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Planes</h1>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Empieza con {diasPrueba} {textoDias} de prueba con todas las funciones. No pedimos tarjeta.
          </p>
        </div>

        <section aria-label="Planes disponibles" aria-busy={cargando || undefined}>
          {cargando ? (
            <ListaPlanesCargando />
          ) : error ? (
            <ListaPlanesError mensaje={error} onReintentar={onReintentar} />
          ) : planesVisibles.length === 0 ? (
            <ListaPlanesVacia hrefContacto={hrefContacto} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {planesVisibles.map((plan) => (
                <TarjetaPlan
                  key={plan.id}
                  plan={plan}
                  hrefCrearCuenta={hrefCrearCuentaPlan ? hrefCrearCuentaPlan(plan) : hrefCrearCuenta}
                  hrefContacto={hrefContacto}
                />
              ))}
            </div>
          )}
        </section>

        <PreguntasFrecuentes />
      </main>

      <PiePublico productName={productName} hrefTerminos={hrefTerminos} hrefPrivacidad={hrefPrivacidad} />
    </div>
  );
}

function ListaPlanesCargando() {
  return (
    <>
      <p className="sr-only" role="status">
        Cargando planes
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <TarjetaPlanSkeleton />
        <TarjetaPlanSkeleton />
        <TarjetaPlanSkeleton />
      </div>
    </>
  );
}

function ListaPlanesVacia({ hrefContacto }: { hrefContacto: string }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed bg-card p-6 sm:items-center sm:p-10 sm:text-center">
      <span className="flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <FileText aria-hidden="true" className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">No hay planes publicados en este momento</h2>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Si necesitas una cotización para tu empresa, contáctanos y te respondemos por correo.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href={hrefContacto}>Contactar</Link>
      </Button>
    </div>
  );
}

function ListaPlanesError({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => Promise<void> }) {
  const [reintentando, setReintentando] = React.useState(false);
  const [errorReintento, setErrorReintento] = React.useState<string | null>(null);

  async function reintentar() {
    if (!onReintentar) return;
    setReintentando(true);
    setErrorReintento(null);
    try {
      await onReintentar();
    } catch (e) {
      setErrorReintento(e instanceof Error ? e.message : String(e));
    } finally {
      setReintentando(false);
    }
  }

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-lg border border-destructive/30 bg-card p-6 sm:p-8"
    >
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold">No pudimos mostrar los planes</h2>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{errorReintento ?? mensaje}</p>
        </div>
      </div>
      {onReintentar && (
        <Button variant="outline" onClick={reintentar} disabled={reintentando} className="sm:ml-8">
          {reintentando ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <RotateCw aria-hidden="true" />
          )}
          {reintentando ? "Reintentando…" : "Reintentar"}
        </Button>
      )}
    </div>
  );
}
