"use client";

import Link from "next/link";

import { Checkbox } from "../ui/checkbox";

/** Texto del 400 del núcleo y del error de la casilla sin marcar (RF-55, respuesta RF-55 · P2) */
export const ACEPTAR_TERMINOS = "Para crear la cuenta debes aceptar los términos y la política de privacidad.";

export interface CasillaTerminosProps {
  id: string;
  marcada: boolean;
  onCambio: (marcada: boolean) => void;
  /** Rutas de los dos textos del nicho, que se abren desde la etiqueta */
  hrefTerminos: string;
  hrefPrivacidad: string;
  error?: string;
}

const claseEnlace =
  "rounded-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

/**
 * Casilla «Acepto los términos y la política de privacidad» (RF-55, desde `v0/acceso`): «términos» y «política de
 * privacidad» enlazan a los textos del nicho; el error va bajo la casilla.
 */
export function CasillaTerminos({ id, marcada, onCambio, hrefTerminos, hrefPrivacidad, error }: CasillaTerminosProps) {
  const idError = error ? `${id}-error` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-3">
        <Checkbox
          id={id}
          className="mt-0.5"
          checked={marcada}
          onCheckedChange={(v) => onCambio(v === true)}
          aria-invalid={error ? true : undefined}
          aria-describedby={idError}
        />
        <label htmlFor={id} className="text-sm leading-relaxed text-pretty">
          Acepto los{" "}
          <Link href={hrefTerminos} target="_blank" rel="noopener noreferrer" className={claseEnlace}>
            términos
          </Link>{" "}
          y la{" "}
          <Link href={hrefPrivacidad} target="_blank" rel="noopener noreferrer" className={claseEnlace}>
            política de privacidad
          </Link>
        </label>
      </div>
      {error ? (
        <p id={idError} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
