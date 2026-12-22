"use client";

import * as React from "react";
import { useRef, useState } from "react";

import { BotonAccion, Campo, MensajeError } from "../comun/piezas";
import { enfocarPrimerError, useAccion } from "../comun/use-accion";
import { EncabezadoTarjeta, EnlaceTexto } from "./partes";

export interface FormEmpresaGoogleProps {
  productName: string;
  /** Ruta de Entrar: la salida con el alta vencida o con el correo que ya tiene cuenta. */
  hrefEntrar: string;
  /** Crea la cuenta del alta pendiente con Google; al resolver, quien monta la pantalla navega (el botón sigue en vuelo). */
  onCrear: (datos: { empresa: string }) => Promise<void>;
}

/**
 * Alta con Google (RF-50): el correo y el nombre ya llegaron de Google, solo falta el nombre de la empresa. Mismos textos
 * que Crear cuenta.
 */
export function FormEmpresaGoogle({ productName, hrefEntrar, onCrear }: FormEmpresaGoogleProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [empresa, setEmpresa] = useState("");
  const [errorEmpresa, setErrorEmpresa] = useState<string | undefined>();
  const { pendiente, error, ejecutar } = useAccion(onCrear, { mantenerTrasExito: true });

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const falta = empresa.trim() ? undefined : "Escribe el nombre de tu empresa.";
    setErrorEmpresa(falta);
    if (falta) {
      enfocarPrimerError(formRef.current);
      return;
    }
    await ejecutar({ empresa: empresa.trim() });
  }

  return (
    <>
      <EncabezadoTarjeta titulo={`Crea tu cuenta en ${productName}`} descripcion="Crearás la cuenta de tu empresa y quedarás como administrador." />
      <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <Campo
          id="google-empresa"
          etiqueta="Nombre de la empresa"
          autoComplete="organization"
          value={empresa}
          onChange={(e) => setEmpresa(e.target.value)}
          error={errorEmpresa}
        />
        <MensajeError mensaje={error} />
        <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Creando cuenta…">
          Crear cuenta
        </BotonAccion>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <EnlaceTexto href={hrefEntrar}>Volver a entrar</EnlaceTexto>
      </p>
    </>
  );
}
