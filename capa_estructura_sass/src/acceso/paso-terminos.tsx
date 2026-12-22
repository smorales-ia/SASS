"use client";

import type * as React from "react";
import Link from "next/link";

import { BotonAccion, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { Button } from "../ui/button";
import { EncabezadoTarjeta } from "./partes";

export type PasoTerminosProps = {
  /** Rutas de los dos textos del nicho; sin ellas, el texto va sin enlaces */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
} & (
  | {
      /** Entrar con contraseña: repite el ingreso con la aceptación; al resolver, quien monta el paso navega */
      onAceptar: () => Promise<void>;
      hrefGoogle?: never;
    }
  | {
      /** Entrar con Google: el inicio del ingreso con Google con `terminos=1` */
      hrefGoogle: string;
      onAceptar?: never;
    }
);

const claseEnlace =
  "rounded-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

function Texto({ href, children }: { href?: string; children: React.ReactNode }) {
  return href ? (
    <Link href={href} target="_blank" rel="noopener noreferrer" className={claseEnlace}>
      {children}
    </Link>
  ) : (
    <>{children}</>
  );
}

/**
 * Paso de Entrar cuando la versión de los términos cambió (RF-55): el aviso con los dos textos y «Aceptar y continuar».
 * Con contraseña, el botón queda en vuelo («Aceptando…») hasta que la pantalla cambie; con error vuelve a habilitarse
 * (Regla D). Con Google, es un enlace que repite el ingreso con la aceptación.
 */
export function PasoTerminos(props: PasoTerminosProps) {
  const { hrefTerminos, hrefPrivacidad } = props;
  const { pendiente, error, ejecutar } = useAccion<void>(props.onAceptar ?? (async () => {}), { mantenerTrasExito: true });

  return (
    <>
      <EncabezadoTarjeta
        titulo="Términos de servicio y política de privacidad"
        descripcion={
          <>
            Actualizamos los <Texto href={hrefTerminos}>términos de servicio</Texto> y la{" "}
            <Texto href={hrefPrivacidad}>política de privacidad</Texto>. Para continuar, revísalos y acéptalos.
          </>
        }
      />
      <div className="flex flex-col gap-5">
        <MensajeError mensaje={error} />
        {props.hrefGoogle ? (
          <Button asChild className="h-10 w-full">
            <a href={props.hrefGoogle}>Aceptar y continuar</a>
          </Button>
        ) : (
          <BotonAccion type="button" pendiente={pendiente} textoPendiente="Aceptando…" onClick={() => void ejecutar()}>
            Aceptar y continuar
          </BotonAccion>
        )}
      </div>
    </>
  );
}
