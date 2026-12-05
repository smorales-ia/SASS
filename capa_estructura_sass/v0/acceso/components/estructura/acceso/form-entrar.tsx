"use client";

import { useRef, useState } from "react";

import { BotonAccion, Campo, CampoPassword, MensajeError } from "@/components/estructura/comun/piezas";
import { correoValido, enfocarPrimerError, useAccion } from "@/components/estructura/comun/use-accion";
import { EncabezadoTarjeta, EnlaceTexto } from "./partes";

export interface DatosEntrar {
  email: string;
  password: string;
}

interface FormEntrarProps {
  productName: string;
  hrefOlvide: string;
  hrefCrearCuenta: string;
  onEntrar: (datos: DatosEntrar) => Promise<void>;
  emailInicial?: string;
  errorInicial?: string;
}

export function FormEntrar({ productName, hrefOlvide, hrefCrearCuenta, onEntrar, emailInicial = "", errorInicial }: FormEntrarProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState(emailInicial);
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<{ email?: string; password?: string }>({});
  const { pendiente, error, ejecutar } = useAccion(onEntrar);
  const [errorVisible, setErrorVisible] = useState<string | null>(errorInicial ?? null);
  const mensaje = error ?? errorVisible;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nuevos: typeof errores = {};
    if (!email.trim()) nuevos.email = "Escribe tu correo.";
    else if (!correoValido(email)) nuevos.email = "Escribe un correo válido, por ejemplo nombre@empresa.cl.";
    if (!password) nuevos.password = "Escribe tu contraseña.";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    setErrorVisible(null);
    await ejecutar({ email: email.trim(), password });
  }

  return (
    <>
      <EncabezadoTarjeta titulo={`Entra a ${productName}`} descripcion="Usa el correo y la contraseña de tu cuenta." />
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

        <MensajeError mensaje={mensaje} />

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
