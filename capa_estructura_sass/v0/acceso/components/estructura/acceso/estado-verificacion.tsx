"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, Clock, Loader2, MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BotonAccion, MensajeError } from "@/components/estructura/comun/piezas";
import { useAccion } from "@/components/estructura/comun/use-accion";
import { EstadoMensaje } from "./partes";

interface EstadoVerificacionProps {
  estado: "verificando" | "listo" | "vencido";
  hrefInicio: string;
  onReenviar: () => Promise<void>;
}

export function EstadoVerificacion({ estado, hrefInicio, onReenviar }: EstadoVerificacionProps) {
  const { pendiente, error, ejecutar } = useAccion<void>(onReenviar);
  const [reenviado, setReenviado] = useState(false);

  if (estado === "verificando") {
    return (
      <EstadoMensaje
        vivo
        tono="primary"
        icono={<Loader2 className="animate-spin" />}
        titulo="Confirmando tu correo…"
        texto="Esto toma unos segundos. No cierres esta página."
      />
    );
  }

  if (estado === "listo") {
    return (
      <EstadoMensaje
        tono="success"
        icono={<CircleCheck />}
        titulo="Tu correo quedó confirmado"
        texto="Ya puedes usar tu cuenta con todas sus funciones."
      >
        <Button asChild className="w-full">
          <Link href={hrefInicio}>Ir al inicio</Link>
        </Button>
      </EstadoMensaje>
    );
  }

  return (
    <EstadoMensaje
      tono="warning"
      icono={<Clock />}
      titulo="Este enlace venció o ya se usó"
      texto="Cada enlace de confirmación sirve una sola vez y por un tiempo limitado. Pide uno nuevo y ábrelo desde tu correo."
    >
      {reenviado ? (
        <div role="status" className="flex items-start gap-2.5 rounded-md bg-success/10 px-3 py-2.5 text-left text-sm leading-relaxed text-success">
          <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Te enviamos un enlace nuevo. Revisa también la carpeta de spam.</p>
        </div>
      ) : null}
      <MensajeError mensaje={error} />
      <BotonAccion
        type="button"
        variant={reenviado ? "outline" : "default"}
        pendiente={pendiente}
        textoPendiente="Enviando…"
        onClick={async () => {
          if (await ejecutar()) setReenviado(true);
        }}
      >
        {reenviado ? "Enviar otro enlace" : "Enviar un enlace nuevo"}
      </BotonAccion>
    </EstadoMensaje>
  );
}
