"use client";

import * as React from "react";
import { useRef, useState } from "react";
import { Clock, Lock } from "lucide-react";

import type { DatosInvitacion } from "@capabase/core/client";
import { BotonAccion, Campo, CampoPassword, MensajeError, MINIMO_PASSWORD, RequisitoPassword } from "../comun/piezas";
import { descripcionRol, etiquetaRol } from "../comun/roles";
import { enfocarPrimerError, useAccion } from "../comun/use-accion";
import { EncabezadoTarjeta, EstadoMensaje } from "./partes";

export type TarjetaInvitacionProps = {
  productName: string;
  onAceptar: (datos: { nombre: string; password: string }) => Promise<void>;
} & (
  | { estado: "vigente"; invitacion: DatosInvitacion }
  /** Vencida o anulada (410): basta el aviso, aunque no se hayan podido leer sus datos. */
  | { estado: "vencida"; invitacion?: DatosInvitacion }
);

export function TarjetaInvitacion(props: TarjetaInvitacionProps) {
  const { productName, onAceptar } = props;
  const formRef = useRef<HTMLFormElement>(null);
  const [nombre, setNombre] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<{ nombre?: string; password?: string }>({});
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
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    await ejecutar({ nombre: nombre.trim(), password });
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
        <MensajeError mensaje={error} />
        <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Aceptando…">
          Aceptar invitación
        </BotonAccion>
      </form>
    </>
  );
}
