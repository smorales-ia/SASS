"use client";

import * as React from "react";
import { useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck, Clock } from "lucide-react";

import { Button } from "../ui/button";
import { BotonAccion, CampoPassword, MensajeError, MINIMO_PASSWORD, RequisitoPassword } from "../comun/piezas";
import { enfocarPrimerError, useAccion } from "../comun/use-accion";
import { EncabezadoTarjeta, EstadoMensaje } from "./partes";

export interface FormRestablecerProps {
  hrefEntrar: string;
  hrefPedirNuevo: string;
  onGuardar: (datos: { password: string }) => Promise<void>;
  /** El enlace venció o ya se usó (410): en vez del formulario, el aviso con «Pedir un enlace nuevo». */
  vencido?: boolean;
}

export function FormRestablecer({ hrefEntrar, hrefPedirNuevo, onGuardar, vencido = false }: FormRestablecerProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [listo, setListo] = useState(false);
  const [password, setPassword] = useState("");
  const [repetida, setRepetida] = useState("");
  const [errores, setErrores] = useState<{ password?: string; repetida?: string }>({});
  const { pendiente, error, ejecutar } = useAccion(onGuardar);

  if (vencido) {
    return (
      <EstadoMensaje
        tono="warning"
        icono={<Clock />}
        titulo="Este enlace venció o ya se usó"
        texto="Pide un enlace nuevo para crear tu contraseña. Te llegará al mismo correo."
      >
        <Button asChild className="h-10 w-full">
          <Link href={hrefPedirNuevo}>Pedir un enlace nuevo</Link>
        </Button>
      </EstadoMensaje>
    );
  }

  if (listo) {
    return (
      <EstadoMensaje vivo tono="success" icono={<CircleCheck />} titulo="Tu contraseña cambió" texto="Cerramos tus demás sesiones.">
        <Button asChild className="h-10 w-full">
          <Link href={hrefEntrar}>Entrar</Link>
        </Button>
      </EstadoMensaje>
    );
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nuevos: typeof errores = {};
    if (password.length < MINIMO_PASSWORD) nuevos.password = `La contraseña debe tener al menos ${MINIMO_PASSWORD} caracteres.`;
    if (!repetida) nuevos.repetida = "Repite la contraseña nueva.";
    else if (repetida !== password) nuevos.repetida = "Las contraseñas no coinciden. Escríbelas de nuevo.";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    if (await ejecutar({ password })) setListo(true);
  }

  return (
    <>
      <EncabezadoTarjeta titulo="Crea una contraseña nueva" descripcion="Al guardarla cerraremos las sesiones abiertas en otros dispositivos." />
      <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <CampoPassword
          id="restablecer-password"
          etiqueta="Contraseña nueva"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errores.password}
          ayuda={<RequisitoPassword password={password} />}
        />
        <CampoPassword
          id="restablecer-repetida"
          etiqueta="Repite la contraseña"
          autoComplete="new-password"
          value={repetida}
          onChange={(e) => setRepetida(e.target.value)}
          error={errores.repetida}
        />
        <MensajeError mensaje={error} />
        <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Guardando…">
          Guardar contraseña
        </BotonAccion>
      </form>
    </>
  );
}
