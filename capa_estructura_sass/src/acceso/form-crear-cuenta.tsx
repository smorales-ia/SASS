"use client";

import * as React from "react";
import { useRef, useState } from "react";

import { BotonAccion, Campo, CampoPassword, MensajeError, MINIMO_PASSWORD, RequisitoPassword } from "../comun/piezas";
import { correoValido, enfocarPrimerError, useAccion } from "../comun/use-accion";
import { BotonGoogle } from "./boton-google";
import { ACEPTAR_TERMINOS, CasillaTerminos } from "./casilla-terminos";
import { EncabezadoTarjeta, EnlaceTexto } from "./partes";

export interface DatosCrearCuenta {
  empresa: string;
  nombre: string;
  email: string;
  password: string;
  /** Solo con la casilla de los términos (RF-55): la persona la marcó */
  aceptaTerminos?: true;
}

export interface FormCrearCuentaProps {
  productName: string;
  hrefEntrar: string;
  onCrear: (datos: DatosCrearCuenta) => Promise<void>;
  /** Días de prueba que entrega el núcleo; la línea de prueba se muestra solo si es mayor que 0. */
  diasPrueba?: number;
  /** Con el ingreso con Google activo, el enlace de inicio (RF-50); sin él no hay botón. */
  hrefGoogle?: string;
  /** Rutas de los términos y de la privacidad del nicho (RF-55): con las dos, la casilla es obligatoria */
  hrefTerminos?: string;
  hrefPrivacidad?: string;
}

type Errores = Partial<Record<"empresa" | "nombre" | "email" | "password" | "terminos", string>>;

export function FormCrearCuenta({ productName, hrefEntrar, onCrear, diasPrueba, hrefGoogle, hrefTerminos, hrefPrivacidad }: FormCrearCuentaProps) {
  const conTerminos = Boolean(hrefTerminos && hrefPrivacidad);
  const [acepta, setAcepta] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [empresa, setEmpresa] = useState("");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const { pendiente, error, ejecutar } = useAccion(onCrear, { mantenerTrasExito: true });

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nuevos: Errores = {};
    if (!empresa.trim()) nuevos.empresa = "Escribe el nombre de tu empresa.";
    if (!nombre.trim()) nuevos.nombre = "Escribe tu nombre.";
    if (!email.trim()) nuevos.email = "Escribe tu correo.";
    else if (!correoValido(email)) nuevos.email = "Escribe un correo válido, por ejemplo nombre@empresa.cl.";
    if (password.length < MINIMO_PASSWORD) nuevos.password = `La contraseña debe tener al menos ${MINIMO_PASSWORD} caracteres.`;
    if (conTerminos && !acepta) nuevos.terminos = ACEPTAR_TERMINOS;
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      enfocarPrimerError(formRef.current);
      return;
    }
    await ejecutar({ empresa: empresa.trim(), nombre: nombre.trim(), email: email.trim(), password, ...(conTerminos ? { aceptaTerminos: true as const } : {}) });
  }

  return (
    <>
      <EncabezadoTarjeta titulo={`Crea tu cuenta en ${productName}`} descripcion="Crearás la cuenta de tu empresa y quedarás como administrador." />
      {hrefGoogle ? <BotonGoogle href={hrefGoogle} /> : null}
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
        {conTerminos ? (
          <CasillaTerminos
            id="crear-terminos"
            marcada={acepta}
            onCambio={(v) => {
              setAcepta(v);
              if (v) setErrores((e) => ({ ...e, terminos: undefined }));
            }}
            hrefTerminos={hrefTerminos!}
            hrefPrivacidad={hrefPrivacidad!}
            error={errores.terminos}
          />
        ) : null}

        <MensajeError mensaje={error} />

        <div className="flex flex-col gap-3">
          <BotonAccion type="submit" pendiente={pendiente} textoPendiente="Creando cuenta…">
            Crear cuenta
          </BotonAccion>
          {diasPrueba && diasPrueba > 0 ? (
            <p className="text-center text-sm leading-relaxed text-muted-foreground text-pretty">
              {`Incluye ${diasPrueba} días de prueba con todas las funciones. No pedimos tarjeta.`}
            </p>
          ) : null}
        </div>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta? <EnlaceTexto href={hrefEntrar}>Entrar</EnlaceTexto>
      </p>
    </>
  );
}
