"use client";

import * as React from "react";
import { useRef, useState } from "react";
import { Clock, Lock } from "lucide-react";

import type { DatosInvitacion } from "@capabase/core/client";
import { BotonAccion, Campo, CampoPassword, MensajeError, MINIMO_PASSWORD, RequisitoPassword } from "../comun/piezas";
import { descripcionRol, etiquetaRol } from "../comun/roles";
import { enfocarPrimerError, useAccion } from "../comun/use-accion";
import { BotonGoogle } from "./boton-google";
import { ACEPTAR_TERMINOS, CasillaTerminos } from "./casilla-terminos";
import { EncabezadoTarjeta, EstadoMensaje } from "./partes";

/** El inicio de Google con la aceptación de los términos (`terminos=1`, RF-55) */
const conAceptacion = (href: string) => `${href}${href.includes("?") ? "&" : "?"}terminos=1`;

export type TarjetaInvitacionProps = {
  productName: string;
  /** Acepta la invitación; `aceptaTerminos` llega solo con la casilla de los términos (RF-55) */
  onAceptar: (datos: { nombre: string; password: string; aceptaTerminos?: true }) => Promise<void>;
  /**
   * Rutas de los términos y de la privacidad del nicho (RF-55): con las dos, la casilla es obligatoria para aceptar con
   * contraseña y para seguir con Google
   */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
  /** Con el ingreso con Google activo, el enlace de inicio con esta invitación (RF-50); sin él no hay botón. */
  hrefGoogle?: string;
  /** Error de la vuelta de Google (p. ej. otro correo, respuesta RF-50 · P4): se ve sobre el formulario, que sigue disponible. */
  errorGoogle?: string | null;
} & (
  | { estado: "vigente"; invitacion: DatosInvitacion }
  /** Vencida o anulada (410): basta el aviso, aunque no se hayan podido leer sus datos. */
  | { estado: "vencida"; invitacion?: DatosInvitacion }
);

export function TarjetaInvitacion(props: TarjetaInvitacionProps) {
  const { productName, onAceptar, hrefTerminos, hrefPrivacidad } = props;
  const conTerminos = Boolean(hrefTerminos && hrefPrivacidad);
  const formRef = useRef<HTMLFormElement>(null);
  const [nombre, setNombre] = useState("");
  const [password, setPassword] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [errores, setErrores] = useState<{ nombre?: string; password?: string; terminos?: string }>({});
  const { pendiente, error, ejecutar } = useAccion(onAceptar, { mantenerTrasExito: true });

  if (props.estado === "vencida") {
    return (
      <EstadoMensaje
        tono="warning"
        icono={<Clock />}
        titulo="Esta invitación venció o fue anulada"
        texto="Pide a quien te invitó que la envíe de nuevo."
      />
    );
  }
  const { invitacion } = props;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nuevos: typeof errores = {};
    if (!nombre.trim()) nuevos.nombre = "Escribe tu nombre.";
    if (password.length < MINIMO_PASSWORD) nuevos.password = `La contraseña debe tener al menos ${MINIMO_PASSWORD} caracteres.`;
    if (conTerminos && !acepta) nuevos.terminos = ACEPTAR_TERMINOS;
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    await ejecutar({ nombre: nombre.trim(), password, ...(conTerminos ? { aceptaTerminos: true as const } : {}) });
  }

  /** Sin la casilla marcada, «Continuar con Google» no sigue: muestra el error junto a la casilla y la enfoca */
  function alSeguirConGoogle(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!conTerminos || acepta) return;
    e.preventDefault();
    setErrores((x) => ({ ...x, terminos: ACEPTAR_TERMINOS }));
    enfocarPrimerError(formRef.current);
  }

  return (
    <>
      <EncabezadoTarjeta
        titulo={`${invitacion.invitador} te invitó a ${invitacion.empresa}`}
        descripcion={`Crea tu acceso para trabajar con tu equipo en ${productName}.`}
      />

      <div className="mb-6 flex flex-col gap-1 rounded-lg bg-muted px-4 py-3">
        <p className="text-sm">
          <span className="text-muted-foreground">Tu rol: </span>
          <span className="font-semibold">{etiquetaRol[invitacion.rol]}</span>
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">{descripcionRol[invitacion.rol]}</p>
      </div>

      <MensajeError mensaje={props.errorGoogle ?? null} className="mb-6" />
      {props.hrefGoogle ? (
        <BotonGoogle href={conTerminos && acepta ? conAceptacion(props.hrefGoogle) : props.hrefGoogle} onClick={conTerminos ? alSeguirConGoogle : undefined} />
      ) : null}

      <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <Campo
          id="invitacion-email"
          etiqueta="Correo"
          type="email"
          value={invitacion.email}
          readOnly
          aria-readonly="true"
          ayuda={
            <span className="flex items-center gap-1.5">
              <Lock className="size-3.5" aria-hidden="true" />
              La invitación es para este correo.
            </span>
          }
        />
        <Campo
          id="invitacion-nombre"
          etiqueta="Tu nombre"
          autoComplete="name"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={errores.nombre}
        />
        <CampoPassword
          id="invitacion-password"
          etiqueta="Contraseña"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errores.password}
          ayuda={<RequisitoPassword password={password} />}
        />
        {conTerminos ? (
          <CasillaTerminos
            id="invitacion-terminos"
            marcada={acepta}
            onCambio={(v) => {
              setAcepta(v);
              if (v) setErrores((x) => ({ ...x, terminos: undefined }));
            }}
            hrefTerminos={hrefTerminos!}
            hrefPrivacidad={hrefPrivacidad!}
            error={errores.terminos}
          />
        ) : null}
        <MensajeError mensaje={error} />
        <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Aceptando…">
          Aceptar invitación
        </BotonAccion>
      </form>
    </>
  );
}
