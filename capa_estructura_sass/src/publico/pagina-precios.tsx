"use client";

import * as React from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import type { Plan } from "@capabase/core/client";

import { Button } from "../ui/button";
import { ListaError } from "../comun/estados-lista";
import { CabeceraPublica } from "./cabecera-publica";
import { PiePublico } from "./pie-publico";
import { PreguntasFrecuentes } from "./preguntas-frecuentes";
import { TarjetaPlan, TarjetaPlanSkeleton } from "./tarjeta-plan";

export interface PaginaPreciosProps {
  productName: string;
  /** Días de prueba que entrega el núcleo; con 0 la línea de prueba no se muestra (Respuesta RF-42 · P2). */
  diasPrueba: number;
  planes: Plan[];
  hrefInicio: string;
  hrefEntrar: string;
  hrefCrearCuenta: string;
  /** Destino de «Contactar»: la página de contacto (RF-54). */
  hrefContacto: string;
  /** Muestra la lista de planes en estado de carga. */
  cargando?: boolean;
  /** Mensaje de error al leer los planes, tal como viene. Si existe, reemplaza la lista. */
  error?: string;
  onReintentar?: () => Promise<void>;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56). */
  jobNounPlural?: string;
  /** Rutas de los términos y de la privacidad del nicho (RF-55); con las dos, el pie las enlaza. */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

/** Página pública de precios (RF-42): los planes visibles por orden, la línea de prueba y las preguntas frecuentes. */
export function PaginaPrecios({
  productName,
  diasPrueba,
  planes,
  hrefInicio,
  hrefEntrar,
  hrefCrearCuenta,
  hrefContacto,
  cargando = false,
  error,
  onReintentar,
  jobNounPlural,
  hrefTerminos,
  hrefPrivacidad,
}: PaginaPreciosProps) {
  const planesVisibles = React.useMemo(() => planes.filter((plan) => plan.visible).sort((a, b) => a.orden - b.orden), [planes]);

  return (
    <div className="flex min-h-dvh flex-col">
      <CabeceraPublica productName={productName} hrefInicio={hrefInicio} hrefEntrar={hrefEntrar} hrefCrearCuenta={hrefCrearCuenta} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Planes</h1>
          {diasPrueba > 0 ? (
            <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              {`Empieza con ${diasPrueba} ${diasPrueba === 1 ? "día" : "días"} de prueba con todas las funciones. No pedimos tarjeta.`}
            </p>
          ) : null}
        </div>

        <section aria-label="Planes disponibles" aria-busy={cargando || undefined}>
          {cargando ? (
            <ListaPlanesCargando />
          ) : error ? (
            <ListaError titulo="No pudimos mostrar los planes" mensaje={error} onReintentar={onReintentar} />
          ) : planesVisibles.length === 0 ? (
            <ListaPlanesVacia hrefContacto={hrefContacto} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {planesVisibles.map((plan) => (
                <TarjetaPlan key={plan.id} plan={plan} hrefCrearCuenta={hrefCrearCuenta} hrefContacto={hrefContacto} jobNounPlural={jobNounPlural} />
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

export function ListaPlanesCargando() {
  return (
    <>
      <div role="status" aria-live="polite">
        <span className="sr-only">Cargando planes</span>
      </div>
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
      <Button asChild variant="outline" className="h-10">
        <Link href={hrefContacto}>Contactar</Link>
      </Button>
    </div>
  );
}
