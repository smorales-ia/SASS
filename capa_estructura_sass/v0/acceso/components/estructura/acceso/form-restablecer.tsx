"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck, Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  BotonAccion,
  CampoPassword,
  MensajeError,
  MINIMO_PASSWORD,
  RequisitoPassword,
} from "@/components/estructura/comun/piezas";
import { enfocarPrimerError, useAccion } from "@/components/estructura/comun/use-accion";
import { EncabezadoTarjeta, EstadoMensaje } from "./partes";

type EstadoRestablecer = "formulario" | "vencido" | "listo";

interface FormRestablecerProps {
  hrefEntrar: string;
  hrefPedirNuevo: string;
  onGuardar: (datos: { password: string }) => Promise<void>;
  estadoInicial?: EstadoRestablecer;
}

export function FormRestablecer({ hrefEntrar, hrefPedirNuevo, onGuardar, estadoInicial = "formulario" }: FormRestablecerProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [estado, setEstado] = useState<EstadoRestablecer>(estadoInicial);
  const [password, setPassword] = useState("");
  const [repetida, setRepetida] = useState("");
  const [errores, setErrores] = useState<{ password?: string; repetida?: string }>({});
  const { pendiente, error, ejecutar } = useAccion(onGuardar);

  if (estado === "vencido") {
    return (
      <EstadoMensaje
        tono="warning"
        icono={<Clock />}
        titulo="Este enlace venció o ya se usó"
        texto="Pide un enlace nuevo para crear tu contraseña. Te llegará al mismo correo."
      >
        <Button asChild className="w-full">
          <Link href={hrefPedirNuevo}>Pedir un enlace nuevo</Link>
        </Button>
      </EstadoMensaje>
    );
  }

  if (estado === "listo") {
    return (
      <EstadoMensaje vivo tono="success" icono={<CircleCheck />} titulo="Tu contraseña cambió" texto="Cerramos tus demás sesiones.">
        <Button asChild className="w-full">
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
    if (await ejecutar({ password })) setEstado("listo");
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
