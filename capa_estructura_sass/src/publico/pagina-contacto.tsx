"use client";

import type { EntradaContacto } from "@capabase/core/client";

import { CabeceraPublica } from "./cabecera-publica";
import { FormContacto } from "./form-contacto";
import { PiePublico } from "./pie-publico";

export interface PaginaContactoProps {
  productName: string;
  /** Envía el mensaje; resuelve con el texto de confirmación del núcleo o lanza su error */
  onEnviar: (datos: EntradaContacto) => Promise<string | void>;
  /** Rutas de los términos y de la privacidad del nicho (RF-55); con las dos, el pie las enlaza */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

/** Página pública de contacto (RF-54): la cabecera, el título, el formulario y el pie, con el mismo marco que `/precios`. */
export function PaginaContacto({ productName, onEnviar, hrefTerminos, hrefPrivacidad }: PaginaContactoProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <CabeceraPublica productName={productName} hrefInicio="/" hrefEntrar="/entrar" hrefCrearCuenta="/crear-cuenta" />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Contacto</h1>
        <div className="w-full max-w-xl rounded-lg border bg-card p-6 text-card-foreground">
          <FormContacto onEnviar={onEnviar} />
        </div>
      </main>

      <PiePublico productName={productName} hrefTerminos={hrefTerminos} hrefPrivacidad={hrefPrivacidad} />
    </div>
  );
}
