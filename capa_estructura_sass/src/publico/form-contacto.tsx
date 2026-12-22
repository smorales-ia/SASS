"use client";

import * as React from "react";
import { useRef, useState } from "react";
import type { EntradaContacto } from "@capabase/core/client";

import { Alerta } from "../comun/alerta";
import { BotonAccion, Campo, MensajeError } from "../comun/piezas";
import { correoValido, enfocarPrimerError, useAccion } from "../comun/use-accion";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";

/** Lo que responde el núcleo al recibir un mensaje (RF-54); se usa si la respuesta no trae texto */
const RECIBIDO = "Recibimos tu mensaje. Te respondemos por correo.";
/** Largo máximo del mensaje (S5): con el resto de los campos cabe en el tope de 16 KB de la ruta */
export const MAXIMO_MENSAJE = 4000;

export interface FormContactoProps {
  /** Envía el mensaje; resuelve con el texto de confirmación del núcleo o lanza su error */
  onEnviar: (datos: EntradaContacto) => Promise<string | void>;
}

type Errores = Partial<Record<"nombre" | "correo" | "empresa" | "mensaje", string>>;

/**
 * Formulario de contacto (RF-54): nombre, correo, empresa, teléfono opcional y mensaje, con el campo trampa `sitio`
 * oculto. Mientras envía, el botón dice «Enviando…» y no se puede repetir; con error, el texto va junto al formulario y
 * lo escrito se conserva (Regla D). Al recibirse, el formulario se reemplaza por la confirmación.
 */
export function FormContacto({ onEnviar }: FormContactoProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [telefono, setTelefono] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [sitio, setSitio] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [recibido, setRecibido] = useState<string | null>(null);
  const { pendiente, error, ejecutar } = useAccion<EntradaContacto>(async (datos) => {
    const texto = await onEnviar(datos);
    setRecibido(typeof texto === "string" && texto ? texto : RECIBIDO);
  });

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pendiente) return;
    const nuevos: Errores = {};
    if (!nombre.trim()) nuevos.nombre = "Escribe tu nombre.";
    if (!correo.trim()) nuevos.correo = "Escribe tu correo.";
    else if (!correoValido(correo)) nuevos.correo = "Escribe un correo válido, por ejemplo nombre@empresa.cl.";
    if (!empresa.trim()) nuevos.empresa = "Escribe el nombre de tu empresa.";
    if (!mensaje.trim()) nuevos.mensaje = "Escribe tu mensaje.";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    await ejecutar({
      nombre: nombre.trim(),
      correo: correo.trim(),
      empresa: empresa.trim(),
      ...(telefono.trim() ? { telefono: telefono.trim() } : {}),
      mensaje: mensaje.trim(),
      sitio,
    });
  }

  if (recibido) {
    return (
      <Alerta tono="info" role="status">
        {recibido}
      </Alerta>
    );
  }

  return (
    <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <Campo id="contacto-nombre" etiqueta="Nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
      <Campo
        id="contacto-correo"
        etiqueta="Correo"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        error={errores.correo}
      />
      <Campo id="contacto-empresa" etiqueta="Empresa" autoComplete="organization" value={empresa} onChange={(e) => setEmpresa(e.target.value)} error={errores.empresa} />
      <Campo
        id="contacto-telefono"
        etiqueta="Teléfono (opcional)"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        value={telefono}
        onChange={(e) => setTelefono(e.target.value)}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="contacto-mensaje">Mensaje</Label>
        <Textarea
          id="contacto-mensaje"
          rows={6}
          maxLength={MAXIMO_MENSAJE}
          className="min-h-32"
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          aria-invalid={errores.mensaje ? true : undefined}
          aria-describedby={errores.mensaje ? "contacto-mensaje-error" : undefined}
        />
        {errores.mensaje ? (
          <p id="contacto-mensaje-error" className="text-sm text-destructive">
            {errores.mensaje}
          </p>
        ) : null}
      </div>

      {/* campo trampa (S6): no se ve ni recibe foco; una persona lo deja vacío */}
      <div className="hidden" aria-hidden="true">
        <input type="text" name="sitio" tabIndex={-1} autoComplete="off" value={sitio} onChange={(e) => setSitio(e.target.value)} />
      </div>

      <MensajeError mensaje={error} />

      <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Enviando…">
        Enviar
      </BotonAccion>
    </form>
  );
}
