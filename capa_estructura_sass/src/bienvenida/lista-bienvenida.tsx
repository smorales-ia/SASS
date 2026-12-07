"use client";

/**
 * Contenedor de la tarjeta «Primeros pasos» del inicio (RF-37): solo para un admin y mientras la lista no esté oculta.
 * La primera vez (respuesta RF-37 · P1) abre el asistente `/bienvenida`, una sola vez por persona y navegador.
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { api, type EstadoBienvenida, type PackInfo } from "@capabase/core/client";
import { mensajeDeError } from "../comun/use-accion";
import { ListaBienvenidaVista } from "./lista-bienvenida-vista";
import { esPrimeraVez, marcarVista } from "./primera-vez";
import { pasosConTexto } from "./textos";

export interface ListaBienvenidaProps {
  /** Pantalla del nicho para empezar un trabajo nuevo. */
  hrefNuevoTrabajo: string;
}

const HREF_BIENVENIDA = "/bienvenida";
const HREF_EMPRESA = "/configuracion/empresa";
const HREF_EQUIPO = "/configuracion/equipo";

type Carga =
  | { tipo: "cargando" }
  | { tipo: "error"; mensaje: string }
  | { tipo: "nada" }
  | { tipo: "listo"; pack: PackInfo; estado: EstadoBienvenida };

export function ListaBienvenida({ hrefNuevoTrabajo }: ListaBienvenidaProps) {
  const router = useRouter();
  const [carga, setCarga] = React.useState<Carga>({ tipo: "cargando" });
  const iniciada = React.useRef(false);

  /** Sesión primero: con otro rol no se pide nada más y la tarjeta no se dibuja. */
  async function cargarYAplicar() {
    try {
      const sesion = await api.me();
      if (sesion.user.role !== "admin") return setCarga({ tipo: "nada" });
      const [pack, estado] = await Promise.all([api.pack(), api.onboarding()]);
      if (estado.oculta) return setCarga({ tipo: "nada" });
      if (esPrimeraVez(sesion.user, estado)) {
        marcarVista(sesion.user.id);
        router.replace(HREF_BIENVENIDA);
      }
      setCarga({ tipo: "listo", pack, estado });
    } catch (e) {
      setCarga({ tipo: "error", mensaje: mensajeDeError(e) });
    }
  }

  // Una sola carga por montaje, también bajo <StrictMode>: la primera vez no redirige dos veces.
  React.useEffect(() => {
    if (iniciada.current) return;
    iniciada.current = true;
    void cargarYAplicar();
  }, []);

  if (carga.tipo === "nada") return null;

  const enlaces = { empresa: HREF_EMPRESA, equipo: HREF_EQUIPO, primer_trabajo: hrefNuevoTrabajo };
  const datos = carga.tipo === "listo" ? carga : null;

  return (
    <ListaBienvenidaVista
      productName={datos?.pack.branding.productName ?? ""}
      pasos={datos ? pasosConTexto(datos.estado) : []}
      jobNoun={datos?.pack.branding.jobNoun.singular ?? ""}
      enlaces={enlaces}
      cargando={carga.tipo === "cargando"}
      error={carga.tipo === "error" ? carga.mensaje : null}
      onReintentar={cargarYAplicar}
      onOcultar={async () => {
        await api.hideOnboarding();
        setCarga({ tipo: "nada" });
        toast("Ocultaste los primeros pasos");
      }}
    />
  );
}
