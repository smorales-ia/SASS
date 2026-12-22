"use client";

import * as React from "react";
import Link from "next/link";
import type { PackVenta, Plan, SeccionVenta } from "@capabase/core/client";

import { Button } from "../ui/button";
import { ListaError } from "../comun/estados-lista";
import { CabeceraPublica } from "./cabecera-publica";
import { PiePublico } from "./pie-publico";
import { PreguntasFrecuentes } from "./preguntas-frecuentes";
import { TarjetaPlan, TarjetaPlanSkeleton } from "./tarjeta-plan";

const HREF_CREAR_CUENTA = "/crear-cuenta";
const HREF_CONTACTO = "/contacto";

export interface PaginaVentaProps {
  productName: string;
  /** Lema del pack: solo se muestra cuando el pack no trae textos de venta */
  tagline?: string;
  /** Textos de venta del pack (`pack.branding.venta`, RF-53); sin ellos, la portada muestra solo lo genérico */
  venta?: PackVenta;
  planes: Plan[];
  /** Los planes se están leyendo */
  cargando?: boolean;
  /** Mensaje de error al leer los planes, tal como viene */
  error?: string;
  onReintentar?: () => Promise<void>;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56) */
  jobNounPlural?: string;
  /** Rutas de los términos y de la privacidad del nicho (RF-55); con las dos, el pie las enlaza */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

/**
 * Portada pública de venta (RF-53): título y botones «Crear cuenta» y «Contactar», entregables, cómo funciona, la regla
 * del producto, el resguardo de datos, los planes visibles y las preguntas frecuentes. Todos los textos llegan del pack;
 * la pantalla solo pone los títulos «Planes» y «Preguntas frecuentes».
 */
export function PaginaVenta({
  productName,
  tagline,
  venta,
  planes,
  cargando = false,
  error,
  onReintentar,
  jobNounPlural,
  hrefTerminos,
  hrefPrivacidad,
}: PaginaVentaProps) {
  const planesVisibles = React.useMemo(() => planes.filter((plan) => plan.visible).sort((a, b) => a.orden - b.orden), [planes]);
  const conPlanes = cargando || Boolean(error) || planesVisibles.length > 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <CabeceraPublica productName={productName} hrefInicio="/" hrefEntrar="/entrar" hrefCrearCuenta={HREF_CREAR_CUENTA} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-12 sm:px-6 sm:py-16">
        <section className="flex max-w-3xl flex-col gap-6">
          <div className="flex flex-col gap-4">
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{venta ? venta.titulo : productName}</h1>
            {venta ? (
              <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{venta.bajada}</p>
            ) : tagline ? (
              <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">{tagline}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild className="h-10 sm:w-auto">
              <Link href={HREF_CREAR_CUENTA}>Crear cuenta</Link>
            </Button>
            <Button asChild variant="outline" className="h-10 sm:w-auto">
              <Link href={HREF_CONTACTO}>Contactar</Link>
            </Button>
          </div>
        </section>

        {venta ? (
          <>
            <SeccionItems id="venta-entregables" seccion={venta.entregables} />
            <SeccionPasos seccion={venta.pasos} />
            <p className="rounded-lg border bg-muted px-5 py-4 text-pretty text-base font-medium leading-relaxed sm:text-lg">{venta.regla}</p>
            <SeccionItems id="venta-resguardo" seccion={venta.resguardo} />
          </>
        ) : null}

        {conPlanes ? (
          <section aria-labelledby="venta-planes-titulo" aria-busy={cargando || undefined} className="flex flex-col gap-6">
            <h2 id="venta-planes-titulo" className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
              Planes
            </h2>
            {cargando ? (
              <PlanesCargando />
            ) : error ? (
              <ListaError titulo="No pudimos mostrar los planes" mensaje={error} onReintentar={onReintentar} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {planesVisibles.map((plan) => (
                  <TarjetaPlan key={plan.id} plan={plan} hrefCrearCuenta={HREF_CREAR_CUENTA} hrefContacto={HREF_CONTACTO} jobNounPlural={jobNounPlural} />
                ))}
              </div>
            )}
          </section>
        ) : null}

        {venta ? <PreguntasFrecuentes preguntas={venta.preguntas} /> : null}
      </main>

      <PiePublico productName={productName} hrefTerminos={hrefTerminos} hrefPrivacidad={hrefPrivacidad} />
    </div>
  );
}

/** Una sección de la portada con su título y sus ítems en tarjetas */
function SeccionItems({ id, seccion }: { id: string; seccion: SeccionVenta }) {
  return (
    <section aria-labelledby={`${id}-titulo`} className="flex flex-col gap-6">
      <h2 id={`${id}-titulo`} className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
        {seccion.titulo}
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {seccion.items.map((item, i) => (
          <li key={i} className="flex flex-col gap-2 rounded-lg border bg-card p-5 text-card-foreground">
            <h3 className="text-base font-semibold">{item.titulo}</h3>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{item.texto}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** «Cómo funciona»: los pasos en una lista ordenada */
function SeccionPasos({ seccion }: { seccion: SeccionVenta }) {
  return (
    <section aria-labelledby="venta-pasos-titulo" className="flex flex-col gap-6">
      <h2 id="venta-pasos-titulo" className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
        {seccion.titulo}
      </h2>
      <ol className="flex flex-col gap-4">
        {seccion.items.map((item, i) => (
          <li key={i} className="flex items-start gap-4">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-base font-semibold">{item.titulo}</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{item.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PlanesCargando() {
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
