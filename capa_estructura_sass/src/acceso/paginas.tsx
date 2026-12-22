"use client";

/**
 * Contenedores de las pantallas de acceso (RF-36): llaman al SDK del núcleo, navegan con `next/navigation` y se dibujan
 * dentro de `AccesoMarco`. Los errores del núcleo se muestran tal como vienen; un 410 pasa al aviso de enlace vencido.
 */
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2 } from "lucide-react";

import { ApiError, api, type DatosInvitacion } from "@capabase/core/client";
import { MensajeError } from "../comun/piezas";
import { mensajeDeError } from "../comun/use-accion";
import { AccesoMarco } from "./acceso-marco";
import { destinoTrasEntrar } from "./destino";
import { EstadoVerificacion } from "./estado-verificacion";
import { FormCrearCuenta } from "./form-crear-cuenta";
import { FormEntrar } from "./form-entrar";
import { FormOlvide } from "./form-olvide";
import { FormRestablecer } from "./form-restablecer";
import { EstadoMensaje } from "./partes";
import { TarjetaInvitacion } from "./tarjeta-invitacion";

/** Valores que cada nicho pasa a sus pantallas de acceso (desde `pack.branding` y su inicio). */
export type ValoresAcceso = {
  productName: string;
  hrefInicio: string;
  lineasAcceso?: string[];
  correoSoporte?: string;
};

const HREF_ENTRAR = "/entrar";
const HREF_CREAR_CUENTA = "/crear-cuenta";
const HREF_OLVIDE = "/acceso/olvide";

/** El enlace venció, ya se usó o la invitación fue anulada (RF-09). */
const esVencido = (e: unknown) => e instanceof ApiError && e.status === 410;

/**
 * Corre `efecto` una sola vez por montaje, también bajo `<StrictMode>` (que repite los efectos en desarrollo): un enlace
 * de un solo uso no se puede gastar dos veces.
 */
function useUnaVez(efecto: () => void) {
  const hecho = useRef(false);
  useEffect(() => {
    if (hecho.current) return;
    hecho.current = true;
    efecto();
  }, []);
}

function Marco({ valores, children }: { valores: ValoresAcceso; children: ReactNode }) {
  return (
    <AccesoMarco productName={valores.productName} lineasAcceso={valores.lineasAcceso} correoSoporte={valores.correoSoporte}>
      {children}
    </AccesoMarco>
  );
}

/** Aviso de Entrar cuando la sesión se cerró por inactividad (RF-52, texto literal de la Spec). */
const AVISO_INACTIVIDAD = "Tu sesión se cerró por inactividad.";

/**
 * `motivo` solo elige un aviso fijo: con `"inactividad"` (RF-52) se ve sobre el formulario; tras entrar se vuelve a
 * `volver` como siempre.
 */
export function PaginaEntrar({ volver, motivo, ...valores }: ValoresAcceso & { volver?: string; motivo?: string }) {
  const router = useRouter();
  return (
    <Marco valores={valores}>
      {motivo === "inactividad" ? (
        <div role="status" className="mb-6 flex items-start gap-2.5 rounded-md bg-warning/10 px-3 py-2.5 text-sm leading-relaxed text-warning">
          <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{AVISO_INACTIVIDAD}</p>
        </div>
      ) : null}
      <FormEntrar
        productName={valores.productName}
        hrefOlvide={HREF_OLVIDE}
        hrefCrearCuenta={HREF_CREAR_CUENTA}
        onEntrar={async ({ email, password }) => {
          await api.login(email, password);
          router.replace(destinoTrasEntrar(volver, valores.hrefInicio));
        }}
      />
    </Marco>
  );
}

export function PaginaCrearCuenta(valores: ValoresAcceso) {
  const router = useRouter();
  const [diasPrueba, setDiasPrueba] = useState(0);
  // La línea de prueba es un dato del núcleo (RN-07): si no llega, no se muestra y crear cuenta sigue igual.
  useUnaVez(() => {
    api.trialDays().then(setDiasPrueba, () => setDiasPrueba(0));
  });
  return (
    <Marco valores={valores}>
      <FormCrearCuenta
        productName={valores.productName}
        hrefEntrar={HREF_ENTRAR}
        diasPrueba={diasPrueba}
        onCrear={async ({ empresa, nombre, email, password }) => {
          await api.register({ orgName: empresa, name: nombre, email, password });
          router.replace(valores.hrefInicio);
        }}
      />
    </Marco>
  );
}

export function PaginaVerificar({ token, ...valores }: ValoresAcceso & { token: string }) {
  const [estado, setEstado] = useState<"verificando" | "listo" | "vencido" | "error">("verificando");
  const [error, setError] = useState<string | null>(null);
  useUnaVez(() => {
    api.verifyEmail(token).then(
      () => setEstado("listo"),
      (e: unknown) => {
        if (esVencido(e)) return setEstado("vencido");
        setError(mensajeDeError(e));
        setEstado("error");
      },
    );
  });
  return (
    <Marco valores={valores}>
      {estado === "error" ? (
        <MensajeError mensaje={error} />
      ) : (
        <EstadoVerificacion
          estado={estado}
          hrefInicio={valores.hrefInicio}
          onReenviar={async () => {
            await api.resendVerification();
          }}
        />
      )}
    </Marco>
  );
}

export function PaginaOlvide(valores: ValoresAcceso) {
  return (
    <Marco valores={valores}>
      <FormOlvide
        hrefEntrar={HREF_ENTRAR}
        onEnviar={async ({ email }) => {
          await api.forgotPassword(email);
        }}
      />
    </Marco>
  );
}

export function PaginaRestablecer({ token, ...valores }: ValoresAcceso & { token: string }) {
  const [vencido, setVencido] = useState(false);
  return (
    <Marco valores={valores}>
      <FormRestablecer
        hrefEntrar={HREF_ENTRAR}
        hrefPedirNuevo={HREF_OLVIDE}
        vencido={vencido}
        onGuardar={async ({ password }) => {
          try {
            await api.resetPassword(token, password);
          } catch (e) {
            if (esVencido(e)) setVencido(true);
            throw e;
          }
        }}
      />
    </Marco>
  );
}

export function PaginaInvitacion({ token, ...valores }: ValoresAcceso & { token: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"cargando" | "vigente" | "vencida" | "error">("cargando");
  const [invitacion, setInvitacion] = useState<DatosInvitacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  useUnaVez(() => {
    api.invitation(token).then(
      (datos) => {
        setInvitacion(datos);
        setEstado("vigente");
      },
      (e: unknown) => {
        if (esVencido(e)) return setEstado("vencida");
        setError(mensajeDeError(e));
        setEstado("error");
      },
    );
  });

  async function aceptar({ nombre, password }: { nombre: string; password: string }) {
    try {
      await api.acceptInvitation(token, { name: nombre, password });
    } catch (e) {
      if (esVencido(e)) setEstado("vencida");
      throw e;
    }
    router.replace(valores.hrefInicio);
  }

  let contenido: ReactNode;
  if (estado === "cargando") {
    contenido = <EstadoMensaje vivo tono="primary" icono={<Loader2 className="animate-spin" />} titulo="Cargando la invitación…" />;
  } else if (estado === "error") {
    contenido = <MensajeError mensaje={error} />;
  } else if (estado === "vigente" && invitacion) {
    contenido = <TarjetaInvitacion productName={valores.productName} estado="vigente" invitacion={invitacion} onAceptar={aceptar} />;
  } else {
    contenido = <TarjetaInvitacion productName={valores.productName} estado="vencida" onAceptar={aceptar} />;
  }
  return <Marco valores={valores}>{contenido}</Marco>;
}
