"use client";

import type { PackLegal } from "@capabase/core/client";

import { Badge } from "../ui/badge";
import { formatoFechaLarga } from "../lib/formato";
import { CabeceraPublica } from "./cabecera-publica";
import { PiePublico } from "./pie-publico";

/** Cuál de los dos textos del nicho se muestra */
export type DocumentoCondiciones = "terminos" | "privacidad";

const TITULOS: Record<DocumentoCondiciones, string> = {
  terminos: "Términos de servicio",
  privacidad: "Política de privacidad",
};

export interface PaginaCondicionesProps {
  documento: DocumentoCondiciones;
  productName: string;
  /** Los textos del nicho con su versión y fecha (RF-55) */
  textos: PackLegal;
}

/**
 * Página pública de los términos de servicio o de la política de privacidad (RF-55): título, «Versión {version} ·
 * {fecha}», el aviso «Versión preliminar» mientras el responsable no los apruebe y las secciones del nicho. Mismo marco
 * y ancho que `/precios`.
 */
export function PaginaCondiciones({ documento, productName, textos }: PaginaCondicionesProps) {
  const secciones = documento === "privacidad" ? textos.privacidad : textos.terminos;

  return (
    <div className="flex min-h-dvh flex-col">
      <CabeceraPublica productName={productName} hrefInicio="/" hrefEntrar="/entrar" hrefCrearCuenta="/crear-cuenta" />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex max-w-3xl flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{TITULOS[documento]}</h1>
          <p className="text-sm text-muted-foreground">{`Versión ${textos.version} · ${formatoFechaLarga(textos.fecha)}`}</p>
          {textos.preliminar ? (
            <Badge variant="outline" className="h-auto">
              Versión preliminar
            </Badge>
          ) : null}
        </div>

        <div className="flex max-w-3xl flex-col gap-8">
          {secciones.map((seccion, i) => (
            <section key={i} aria-labelledby={`condiciones-${i}`} className="flex flex-col gap-3">
              <h2 id={`condiciones-${i}`} className="text-lg font-semibold tracking-tight text-balance">
                {seccion.titulo}
              </h2>
              {seccion.parrafos.map((parrafo, j) => (
                <p key={j} className="text-pretty text-sm leading-relaxed text-foreground sm:text-base">
                  {parrafo}
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>

      <PiePublico productName={productName} />
    </div>
  );
}
