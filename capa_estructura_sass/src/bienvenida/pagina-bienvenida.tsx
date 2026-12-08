"use client";

/**
 * Contenedor de `/bienvenida` (RF-37): con sesión de admin carga sesión, producto y estado con el SDK del núcleo y
 * muestra el asistente; con otro rol vuelve al inicio del nicho. Los errores del núcleo se muestran tal como vienen.
 */
import * as React from "react";
import { useRouter } from "next/navigation";

import { ApiError, api, type EstadoBienvenida, type PackInfo, type Session } from "@capabase/core/client";
import { BotonAccion, MensajeError } from "../comun/piezas";
import { mensajeDeError, useAccion } from "../comun/use-accion";
import { Skeleton } from "../ui/skeleton";
import { AsistenteBienvenida } from "./asistente-bienvenida";
import { ErrorInvitacionParcial } from "./errores";
import type { InvitacionNueva } from "./paso-equipo";
import { marcarVista } from "./primera-vez";
import { pasosConTexto } from "./textos";

export interface PaginaBienvenidaProps {
  /** Inicio del nicho. */
  hrefInicio: string;
  /** Pantalla del nicho para empezar un trabajo nuevo. */
  hrefNuevoTrabajo: string;
}

type Carga =
  | { tipo: "cargando" }
  | { tipo: "error"; mensaje: string }
  | { tipo: "otro-rol" }
  | { tipo: "listo"; sesion: Session; pack: PackInfo; estado: EstadoBienvenida };

/** Sesión primero: con otro rol no se pide nada más. */
async function cargar(): Promise<Carga> {
  const sesion = await api.me();
  if (sesion.user.role !== "admin") return { tipo: "otro-rol" };
  const [pack, estado] = await Promise.all([api.pack(), api.onboarding()]);
  return { tipo: "listo", sesion, pack, estado };
}

async function cargarSinLanzar(): Promise<Carga> {
  try {
    return await cargar();
  } catch (e) {
    return { tipo: "error", mensaje: mensajeDeError(e) };
  }
}

/** Invita fila por fila; si fallan todas, el mensaje del núcleo de la primera; si fallan algunas, cada una con el suyo. */
async function invitar(lista: InvitacionNueva[]): Promise<void> {
  const fallidas: Record<string, string> = {};
  let primerError: unknown = null;
  for (const { email, rol } of lista) {
    try {
      await api.invite({ email, role: rol });
    } catch (e) {
      fallidas[email] = mensajeDeError(e);
      primerError ??= e;
    }
  }
  const nFallidas = Object.keys(fallidas).length;
  if (nFallidas === 0) return;
  if (nFallidas === lista.length) throw primerError;
  throw new ErrorInvitacionParcial(fallidas);
}

export function PaginaBienvenida({ hrefInicio, hrefNuevoTrabajo }: PaginaBienvenidaProps) {
  const router = useRouter();
  const [carga, setCarga] = React.useState<Carga>({ tipo: "cargando" });
  const iniciada = React.useRef(false);

  /** Carga y aplica el resultado: otro rol vuelve al inicio; el admin deja la marca de que ya vio el asistente. */
  async function cargarYAplicar() {
    const resultado = await cargarSinLanzar();
    if (resultado.tipo === "otro-rol") router.replace(hrefInicio);
    if (resultado.tipo === "listo") marcarVista(resultado.sesion.user.id);
    setCarga(resultado);
  }

  const reintentar = useAccion<void>(cargarYAplicar);

  // Una sola carga por montaje, también bajo <StrictMode>.
  React.useEffect(() => {
    if (iniciada.current) return;
    iniciada.current = true;
    void cargarYAplicar();
  }, []);

  if (carga.tipo === "cargando" || carga.tipo === "otro-rol") {
    return (
      <div aria-busy="true" className="flex min-h-dvh flex-col bg-background">
        <span className="sr-only">Cargando la bienvenida…</span>
        <div className="border-b border-border bg-card px-4 py-4 sm:px-6">
          <Skeleton className="h-5 w-40" />
        </div>
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-10 sm:px-6 sm:py-16">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (carga.tipo === "error") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-4">
        <div className="flex w-full max-w-md flex-col gap-4">
          <MensajeError mensaje={carga.mensaje} />
          <BotonAccion
            variant="outline"
            className="w-auto self-start"
            pendiente={reintentar.pendiente}
            textoPendiente="Reintentando…"
            onClick={() => reintentar.ejecutar()}
          >
            Reintentar
          </BotonAccion>
        </div>
      </div>
    );
  }

  const { sesion, pack, estado } = carga;
  return (
    <AsistenteBienvenida
      productName={pack.branding.productName}
      pasos={pasosConTexto(estado)}
      empresaNombre={sesion.org.name}
      jobNoun={pack.branding.jobNoun.singular}
      hrefNuevoTrabajo={hrefNuevoTrabajo}
      hrefInicio={hrefInicio}
      onGuardarEmpresa={async (nombre) => {
        await api.updateSettings({ orgName: nombre });
      }}
      onInvitar={invitar}
      onOmitir={async () => {
        await api.skipOnboardingStep("equipo");
      }}
      onProbarMuestra={async () => {
        try {
          await api.createSampleJob();
          return true;
        } catch (e) {
          // Sin muestras en el producto (RF-32): se lleva a crear un trabajo nuevo, sin error en pantalla.
          if (e instanceof ApiError && e.status === 404) {
            router.push(hrefNuevoTrabajo);
            return false;
          }
          throw e;
        }
      }}
    />
  );
}
