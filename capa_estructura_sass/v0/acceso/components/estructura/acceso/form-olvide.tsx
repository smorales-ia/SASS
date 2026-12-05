"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BotonAccion, Campo, MensajeError } from "@/components/estructura/comun/piezas";
import { correoValido, enfocarPrimerError, useAccion } from "@/components/estructura/comun/use-accion";
import { EncabezadoTarjeta, EnlaceTexto, EstadoMensaje } from "./partes";

interface FormOlvideProps {
  hrefEntrar: string;
  onEnviar: (datos: { email: string }) => Promise<void>;
  enviadoInicial?: boolean;
}

export function FormOlvide({ hrefEntrar, onEnviar, enviadoInicial = false }: FormOlvideProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [errorCampo, setErrorCampo] = useState<string>();
  const [enviado, setEnviado] = useState(enviadoInicial);
  const { pendiente, error, ejecutar } = useAccion(onEnviar);

  if (enviado) {
    return (
      <EstadoMensaje
        vivo
        tono="success"
        icono={<MailCheck />}
        titulo="Revisa tu correo"
        texto="Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam."
      >
        <Button asChild variant="outline" className="w-full">
          <Link href={hrefEntrar}>Volver a entrar</Link>
        </Button>
      </EstadoMensaje>
    );
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const problema = !email.trim()
      ? "Escribe el correo de tu cuenta."
      : !correoValido(email)
        ? "Escribe un correo válido, por ejemplo nombre@empresa.cl."
        : undefined;
    setErrorCampo(problema);
    if (problema) {
      enfocarPrimerError(formRef.current);
      return;
    }
    if (await ejecutar({ email: email.trim() })) setEnviado(true);
  }

  return (
    <>
      <EncabezadoTarjeta
        titulo="¿Olvidaste tu contraseña?"
        descripcion="Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva."
      />
      <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <Campo
          id="olvide-email"
          etiqueta="Correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errorCampo}
        />
        <MensajeError mensaje={error} />
        <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Enviando…">
          Enviar enlace
        </BotonAccion>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        ¿La recordaste? <EnlaceTexto href={hrefEntrar}>Volver a entrar</EnlaceTexto>
      </p>
    </>
  );
}
