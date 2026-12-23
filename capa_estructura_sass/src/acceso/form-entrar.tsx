"use client";

import * as React from "react";
import { useRef, useState } from "react";

import { BotonAccion, Campo, CampoPassword, MensajeError } from "../comun/piezas";
import { correoValido, enfocarPrimerError, useAccion } from "../comun/use-accion";
import { BotonGoogle } from "./boton-google";
import { EncabezadoTarjeta, EnlaceTexto } from "./partes";

export interface DatosEntrar {
  email: string;
  password: string;
}

export interface FormEntrarProps {
  productName: string;
  hrefOlvide: string;
  hrefCrearCuenta: string;
  onEntrar: (datos: DatosEntrar) => Promise<void>;
  /** Con el ingreso con Google activo, el enlace de inicio (RF-50); sin él no hay botón. */
  hrefGoogle?: string;
  /** Error que llega con la pantalla (la vuelta de Google, RF-50): se ve donde va el error del formulario hasta enviarlo. */
  errorInicial?: string | null;
}

export function FormEntrar({ productName, hrefOlvide, hrefCrearCuenta, onEntrar, hrefGoogle, errorInicial = null }: FormEntrarProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<{ email?: string; password?: string }>({});
  const [aviso, setAviso] = useState<string | null>(errorInicial);
  const { pendiente, error, ejecutar } = useAccion(onEntrar, { mantenerTrasExito: true });

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAviso(null);
    const nuevos: typeof errores = {};
    if (!email.trim()) nuevos.email = "Escribe tu correo.";
    else if (!correoValido(email)) nuevos.email = "Escribe un correo válido, por ejemplo nombre@empresa.cl.";
    if (!password) nuevos.password = "Escribe tu contraseña.";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    await ejecutar({ email: email.trim(), password });
  }

  return (
    <>
      <EncabezadoTarjeta titulo={`Entra a ${productName}`} descripcion="Usa el correo y la contraseña de tu cuenta." />
      {hrefGoogle ? <BotonGoogle href={hrefGoogle} /> : null}
      <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <Campo
          id="entrar-email"
          etiqueta="Correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errores.email}
        />
        <div className="flex flex-col gap-2">
          <CampoPassword
            id="entrar-password"
            etiqueta="Contraseña"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errores.password}
          />
          <p className="text-right text-sm">
            <EnlaceTexto href={hrefOlvide}>¿Olvidaste tu contraseña?</EnlaceTexto>
          </p>
        </div>

        <MensajeError mensaje={error ?? aviso} />

        <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Entrando…">
          Entrar
        </BotonAccion>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        ¿No tienes cuenta? <EnlaceTexto href={hrefCrearCuenta}>Crear una cuenta</EnlaceTexto>
      </p>
    </>
  );
}
