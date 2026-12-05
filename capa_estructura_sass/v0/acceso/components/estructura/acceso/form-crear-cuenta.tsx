"use client";

import { useRef, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  BotonAccion,
  Campo,
  CampoPassword,
  MensajeError,
  MINIMO_PASSWORD,
  RequisitoPassword,
} from "@/components/estructura/comun/piezas";
import { correoValido, enfocarPrimerError, useAccion } from "@/components/estructura/comun/use-accion";
import { EncabezadoTarjeta, EnlaceTexto } from "./partes";

export interface DatosCrearCuenta {
  empresa: string;
  nombre: string;
  email: string;
  password: string;
  aceptaTerminos: true;
}

interface FormCrearCuentaProps {
  productName: string;
  diasPrueba: number;
  hrefTerminos: string;
  hrefPrivacidad: string;
  hrefEntrar: string;
  onCrear: (datos: DatosCrearCuenta) => Promise<void>;
}

type Errores = Partial<Record<"empresa" | "nombre" | "email" | "password" | "terminos", string>>;

export function FormCrearCuenta({ productName, diasPrueba, hrefTerminos, hrefPrivacidad, hrefEntrar, onCrear }: FormCrearCuentaProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [empresa, setEmpresa] = useState("");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const { pendiente, error, ejecutar } = useAccion(onCrear);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nuevos: Errores = {};
    if (!empresa.trim()) nuevos.empresa = "Escribe el nombre de tu empresa.";
    if (!nombre.trim()) nuevos.nombre = "Escribe tu nombre.";
    if (!email.trim()) nuevos.email = "Escribe tu correo.";
    else if (!correoValido(email)) nuevos.email = "Escribe un correo válido, por ejemplo nombre@empresa.cl.";
    if (password.length < MINIMO_PASSWORD) nuevos.password = `La contraseña debe tener al menos ${MINIMO_PASSWORD} caracteres.`;
    if (!acepta) nuevos.terminos = "Para crear la cuenta debes aceptar los términos y la política de privacidad.";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    await ejecutar({ empresa: empresa.trim(), nombre: nombre.trim(), email: email.trim(), password, aceptaTerminos: true });
  }

  return (
    <>
      <EncabezadoTarjeta titulo={`Crea tu cuenta en ${productName}`} descripcion="Crearás la cuenta de tu empresa y quedarás como administrador." />
      <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <Campo
          id="crear-empresa"
          etiqueta="Nombre de la empresa"
          autoComplete="organization"
          value={empresa}
          onChange={(e) => setEmpresa(e.target.value)}
          error={errores.empresa}
        />
        <Campo
          id="crear-nombre"
          etiqueta="Tu nombre"
          autoComplete="name"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={errores.nombre}
        />
        <Campo
          id="crear-email"
          etiqueta="Correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errores.email}
        />
        <CampoPassword
          id="crear-password"
          etiqueta="Contraseña"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errores.password}
          ayuda={<RequisitoPassword password={password} />}
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex items-start gap-3">
            <Checkbox
              id="crear-terminos"
              checked={acepta}
              onCheckedChange={(v) => setAcepta(v === true)}
              aria-invalid={errores.terminos ? true : undefined}
              aria-describedby={errores.terminos ? "crear-terminos-error" : undefined}
              className="mt-0.5"
            />
            <label htmlFor="crear-terminos" className="text-sm leading-relaxed">
              Acepto los <EnlaceTexto href={hrefTerminos}>términos</EnlaceTexto> y la{" "}
              <EnlaceTexto href={hrefPrivacidad}>política de privacidad</EnlaceTexto>
            </label>
          </div>
          {errores.terminos ? (
            <p id="crear-terminos-error" className="text-sm text-destructive">
              {errores.terminos}
            </p>
          ) : null}
        </div>

        <MensajeError mensaje={error} />

        <div className="flex flex-col gap-3">
          <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Creando cuenta…">
            Crear cuenta
          </BotonAccion>
          <p className="text-center text-sm leading-relaxed text-muted-foreground text-pretty">
            Incluye {diasPrueba} días de prueba con todas las funciones. No pedimos tarjeta.
          </p>
        </div>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta? <EnlaceTexto href={hrefEntrar}>Entrar</EnlaceTexto>
      </p>
    </>
  );
}
