"use client";

/**
 * Contenedores de las pantallas de acceso (RF-36): llaman al SDK del núcleo, navegan con `next/navigation` y se dibujan
 * dentro de `AccesoMarco`. Los errores del núcleo se muestran tal como vienen; un 410 pasa al aviso de enlace vencido.
 */
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2 } from "lucide-react";

import { ApiError, SESION_INACTIVA, api, type DatosInvitacion, type PasoSegundoFactor } from "@capabase/core/client";
import { Alerta } from "../comun/alerta";
import { MensajeError } from "../comun/piezas";
import { mensajeDeError } from "../comun/use-accion";
import { AccesoMarco } from "./acceso-marco";
import { destinoTrasEntrar } from "./destino";
import { EstadoVerificacion } from "./estado-verificacion";
import { FormCrearCuenta } from "./form-crear-cuenta";
import { FormEmpresaGoogle } from "./form-empresa-google";
import { FormEntrar } from "./form-entrar";
import { FormOlvide } from "./form-olvide";
import { FormRestablecer } from "./form-restablecer";
import { CodigosRespaldo, InscribirFactor, PasoCodigo } from "./form-segundo-factor";
import { EncabezadoTarjeta, EstadoMensaje } from "./partes";
import { PasoTerminos } from "./paso-terminos";
import { TarjetaInvitacion } from "./tarjeta-invitacion";

/** Valores que cada nicho pasa a sus pantallas de acceso (desde `pack.branding` y su inicio). */
export type ValoresAcceso = {
  productName: string;
  hrefInicio: string;
  lineasAcceso?: string[];
  correoSoporte?: string;
  /**
   * Rutas de los términos y de la privacidad del nicho (RF-55): con las dos, crear cuenta (también con Google) y aceptar
   * una invitación piden la casilla, y el paso de términos al entrar los enlaza. Sin ellas, nada de eso aparece
   */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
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

/**
 * Errores de la vuelta de Google que llegan a Entrar en `error` (RF-50 · respuesta P5); otro valor no muestra nada. El
 * genérico es el del SDK.
 */
const ERRORES_GOOGLE: Record<string, string> = {
  google: "Algo no salió bien. Inténtalo de nuevo.",
  google_correo: "Google no ha verificado ese correo. Verifícalo en tu cuenta de Google y vuelve a intentar.",
};

/** El texto de un `error` de la vuelta de Google, o `null` */
const errorDeGoogle = (error: string | undefined) => (error && Object.hasOwn(ERRORES_GOOGLE, error) ? ERRORES_GOOGLE[error] : null);

/** Un paso del segundo factor en la respuesta de `api.login` (RF-51) */
const esPaso = (r: unknown): r is PasoSegundoFactor => typeof r === "object" && r !== null && "segundoFactor" in r && typeof r.segundoFactor === "string";

/**
 * El paso del segundo factor que deja la vuelta de Google en el fragmento (`#segundoFactor=…&challenge=…`, y al
 * inscribir también `secret` y `otpauth`), o `null` si falta algo o el modo no es uno conocido
 */
function pasoDelFragmento(hash: string): PasoSegundoFactor | null {
  const f = new URLSearchParams(hash.replace(/^#/, ""));
  const challenge = f.get("challenge");
  if (!challenge) return null;
  if (f.get("segundoFactor") === "codigo") return { segundoFactor: "codigo", challenge };
  const secret = f.get("secret");
  const otpauth = f.get("otpauth");
  if (f.get("segundoFactor") === "inscribir" && secret && otpauth) return { segundoFactor: "inscribir", challenge, secret, otpauth };
  return null;
}

/** La respuesta de `api.login` cuando la versión de los términos cambió (RF-55) */
const terminosPendientes = (r: unknown) => typeof r === "object" && r !== null && "terminosPendientes" in r && r.terminosPendientes === true;

/**
 * `motivo` solo elige un aviso fijo: con `"inactividad"` (RF-52) se ve sobre el formulario el texto literal del núcleo;
 * tras entrar se vuelve a `volver` como siempre. `error` trae el de la vuelta de Google (RF-50) y `hrefGoogle`, el botón.
 * Con el segundo factor (RF-51), tras la contraseña sigue el paso del código o, si la empresa lo exige y la persona no lo
 * tiene, la inscripción y los códigos de respaldo antes de seguir. Si la versión de los términos cambió (RF-55), antes va
 * el paso «Aceptar y continuar»: con contraseña repite el ingreso con la aceptación; tras la vuelta de Google
 * (`hrefGoogleTerminos`, que trae `terminos=1`) es un enlace que repite el ingreso con Google. La vuelta de Google con
 * el segundo factor deja su paso en el fragmento de la URL: Entrar lo toma, lo borra y muestra el código o la inscripción.
 */
export function PaginaEntrar({
  volver,
  motivo,
  error,
  hrefGoogle,
  hrefGoogleTerminos,
  ...valores
}: ValoresAcceso & { volver?: string; motivo?: string; error?: string; hrefGoogle?: string; hrefGoogleTerminos?: string }) {
  const router = useRouter();
  const [paso, setPaso] = useState<PasoSegundoFactor | null>(null);
  const [codigos, setCodigos] = useState<string[] | null>(null);
  /** Credenciales que dieron `terminosPendientes`: solo en memoria, para repetir el ingreso al aceptar */
  const [pendientes, setPendientes] = useState<{ email: string; password: string } | null>(null);
  const destino = destinoTrasEntrar(volver, valores.hrefInicio);
  const enlaces = { hrefTerminos: valores.hrefTerminos, hrefPrivacidad: valores.hrefPrivacidad };

  // la vuelta de Google con el segundo factor (RF-51) deja el paso en el fragmento: se toma y se borra de la barra de
  // direcciones al momento, sin tocar la ruta ni la consulta
  useUnaVez(() => {
    const { hash, pathname, search } = window.location;
    if (!hash) return;
    const f = new URLSearchParams(hash.slice(1));
    if (!f.has("segundoFactor") && !f.has("challenge") && !f.has("secret")) return;
    window.history.replaceState(window.history.state, "", `${pathname}${search}`);
    const delFragmento = pasoDelFragmento(hash);
    if (delFragmento) setPaso(delFragmento);
  });

  /** La respuesta de `api.login`: el paso del segundo factor, el de los términos o, con la sesión, el destino */
  function trasEntrar(r: unknown, credenciales: { email: string; password: string }) {
    if (terminosPendientes(r)) {
      setPendientes(credenciales);
      return;
    }
    if (esPaso(r)) {
      setPendientes(null);
      setPaso(r);
      return;
    }
    // con la sesión, el paso de términos (si lo hubo) sigue en vuelo hasta que la pantalla cambie (Regla D)
    router.replace(destino);
  }

  if (codigos) {
    return (
      <Marco valores={valores}>
        <EncabezadoTarjeta titulo="Tus códigos de respaldo" descripcion="Úsalos para entrar si no tienes a mano tu app de autenticación." />
        <CodigosRespaldo codigos={codigos} textoContinuar="Ya los guardé, continuar" onContinuar={() => router.replace(destino)} idBase="entrar" />
      </Marco>
    );
  }
  if (paso?.segundoFactor === "inscribir") {
    return (
      <Marco valores={valores}>
        <EncabezadoTarjeta titulo="Configura tu app de autenticación" descripcion="Tu empresa exige el segundo factor." />
        <InscribirFactor
          secret={paso.secret}
          otpauth={paso.otpauth}
          idBase="entrar"
          onVolver={() => setPaso(null)}
          onConfirmar={async (codigo) => {
            const r = await api.loginTotp(paso.challenge, codigo);
            if (r.backupCodes?.length) setCodigos(r.backupCodes);
            else router.replace(destino);
          }}
        />
      </Marco>
    );
  }
  if (paso) {
    return (
      <Marco valores={valores}>
        <PasoCodigo
          onVolver={() => setPaso(null)}
          onVerificar={async (codigo) => {
            await api.loginTotp(paso.challenge, codigo);
            router.replace(destino);
          }}
        />
      </Marco>
    );
  }
  if (pendientes) {
    return (
      <Marco valores={valores}>
        <PasoTerminos
          {...enlaces}
          onAceptar={async () => {
            const r: unknown = await api.login(pendientes.email, pendientes.password, { aceptaTerminos: true });
            trasEntrar(r, pendientes);
          }}
        />
      </Marco>
    );
  }
  if (hrefGoogleTerminos) {
    return (
      <Marco valores={valores}>
        <PasoTerminos {...enlaces} hrefGoogle={hrefGoogleTerminos} />
      </Marco>
    );
  }
  return (
    <Marco valores={valores}>
      {motivo === "inactividad" ? (
        <Alerta tono="warning" icono={Clock} role="status" className="mb-6">
          {SESION_INACTIVA}
        </Alerta>
      ) : null}
      <FormEntrar
        productName={valores.productName}
        hrefOlvide={HREF_OLVIDE}
        hrefCrearCuenta={HREF_CREAR_CUENTA}
        hrefGoogle={hrefGoogle}
        errorInicial={errorDeGoogle(error)}
        onEntrar={async ({ email, password }) => {
          const r: unknown = await api.login(email, password);
          trasEntrar(r, { email, password });
        }}
      />
    </Marco>
  );
}

/**
 * Alta con Google (RF-50): tras la vuelta de un correo sin cuenta, el nombre de la empresa crea la cuenta y lleva a
 * `volver` (o al inicio del nicho).
 */
export function PaginaGoogle({ volver, ...valores }: ValoresAcceso & { volver?: string }) {
  const router = useRouter();
  return (
    <Marco valores={valores}>
      <FormEmpresaGoogle
        productName={valores.productName}
        hrefEntrar={HREF_ENTRAR}
        hrefTerminos={valores.hrefTerminos}
        hrefPrivacidad={valores.hrefPrivacidad}
        onCrear={async ({ empresa, aceptaTerminos }) => {
          // sin la casilla (nicho sin términos) la llamada no cambia: un solo argumento
          await (aceptaTerminos ? api.googleSignup(empresa, true) : api.googleSignup(empresa));
          router.replace(destinoTrasEntrar(volver, valores.hrefInicio));
        }}
      />
    </Marco>
  );
}

/** `l`: el token del embudo de venta que trajo `/crear-cuenta?l=` (issue #82); va tal cual en el alta y, sin él, no va */
export function PaginaCrearCuenta({ hrefGoogle, l, ...valores }: ValoresAcceso & { hrefGoogle?: string; l?: string }) {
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
        hrefGoogle={hrefGoogle}
        hrefTerminos={valores.hrefTerminos}
        hrefPrivacidad={valores.hrefPrivacidad}
        onCrear={async ({ empresa, nombre, email, password, aceptaTerminos }) => {
          await api.register({ orgName: empresa, name: nombre, email, password, ...(aceptaTerminos ? { aceptaTerminos } : {}), ...(l ? { l } : {}) });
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

/**
 * `hrefGoogle` (RF-50) lleva el botón «Continuar con Google» a la invitación vigente; `error` = `google_otro_correo`
 * muestra con qué correo hay que entrar (respuesta RF-50 · P4) y el formulario sigue disponible.
 */
export function PaginaInvitacion({ token, hrefGoogle, error: errorVuelta, ...valores }: ValoresAcceso & { token: string; hrefGoogle?: string; error?: string }) {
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

  async function aceptar({ nombre, password, aceptaTerminos }: { nombre: string; password: string; aceptaTerminos?: true }) {
    try {
      await api.acceptInvitation(token, { name: nombre, password, ...(aceptaTerminos ? { aceptaTerminos } : {}) });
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
    const errorGoogle = errorVuelta === "google_otro_correo" ? `Esta invitación es para ${invitacion.email}. Entra con la cuenta de Google de ese correo.` : null;
    contenido = (
      <TarjetaInvitacion
        productName={valores.productName}
        estado="vigente"
        invitacion={invitacion}
        onAceptar={aceptar}
        hrefGoogle={hrefGoogle}
        errorGoogle={errorGoogle}
        hrefTerminos={valores.hrefTerminos}
        hrefPrivacidad={valores.hrefPrivacidad}
      />
    );
  } else {
    contenido = <TarjetaInvitacion productName={valores.productName} estado="vencida" onAceptar={aceptar} />;
  }
  return <Marco valores={valores}>{contenido}</Marco>;
}
