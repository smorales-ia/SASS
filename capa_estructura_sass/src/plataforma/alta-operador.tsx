"use client";

/**
 * Alta del operador desde el enlace de invitación (RF-14, desde `v0/plataforma`): nombre, contraseña de 8 o más (lo que
 * exige el núcleo), el QR del `otpauth` dibujado en el navegador con la clave escrita a mano al lado (respuesta RF-41 ·
 * P2) y el primer código; después, los 8 códigos de respaldo para copiar o descargar.
 */
import * as React from "react";
import Link from "next/link";
import { Download, TriangleAlert } from "lucide-react";

import { BotonAccion, Campo, CampoPassword, MensajeError, MINIMO_PASSWORD } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { Button } from "../ui/button";
import { CodigoQr } from "./codigo-qr";
import { BotonCopiar } from "./comunes";
import { MarcoAcceso } from "./entrar-operador";
import { HREF_ENTRAR } from "./secciones";

export interface AltaOperadorProps {
  productName: string;
  email: string;
  /** La clave TOTP en base32, para escribirla a mano. */
  claveSecreta: string;
  /** El `otpauth://` que entrega el núcleo; el QR se genera con él en el navegador. */
  otpauth: string;
  onConfirmar: (datos: { nombre: string; password: string; codigo: string }) => Promise<void>;
  /** Llegan del núcleo al confirmar; si existen, se muestran en vez del formulario. */
  codigosRespaldo?: string[];
  hrefContinuar?: string;
}

/** Descarga un texto como archivo sin dejar la pantalla. */
function descargarTexto(contenido: string, nombre: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: "text/plain;charset=utf-8" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

export function AltaOperador({ productName, email, claveSecreta, otpauth, onConfirmar, codigosRespaldo, hrefContinuar = HREF_ENTRAR }: AltaOperadorProps) {
  const [nombre, setNombre] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [codigo, setCodigo] = React.useState("");
  const confirmar = useAccion(onConfirmar);

  const clave = claveSecreta.replace(/\s+/g, "");
  const claveEnGrupos = clave.match(/.{1,4}/g)?.join(" ") ?? clave;
  const faltan = MINIMO_PASSWORD - password.length;
  const passwordCorta = password.length > 0 && faltan > 0;
  const listo = nombre.trim().length > 0 && password.length >= MINIMO_PASSWORD && /^\d{6}$/.test(codigo);

  if (codigosRespaldo?.length) {
    const textoCodigos = codigosRespaldo.join("\n");
    const descargar = () =>
      descargarTexto(
        `Códigos de respaldo de ${productName} Plataforma\nCuenta: ${email}\nCada código sirve una vez.\n\n${textoCodigos}\n`,
        `codigos-respaldo-${productName.toLowerCase().replace(/\s+/g, "-") || "plataforma"}.txt`,
      );
    return (
      <MarcoAcceso productName={productName} titulo="Tus códigos de respaldo" descripcion="Úsalos para entrar si no tienes a mano tu app de autenticación.">
        <div role="note" className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm leading-relaxed text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Guárdalos en un lugar seguro: cada uno sirve una vez.</p>
        </div>
        <ol id="alta-codigos" className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/50 p-4 font-mono text-sm min-[360px]:grid-cols-2" aria-label="Códigos de respaldo">
          {codigosRespaldo.map((c) => (
            <li key={c} className="tabular-nums break-all">
              {c}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <BotonCopiar texto={textoCodigos} describe="alta-codigos" />
          <Button type="button" variant="outline" size="sm" onClick={descargar}>
            <Download aria-hidden="true" />
            Descargar .txt
          </Button>
        </div>
        <Button asChild className="h-10">
          <Link href={hrefContinuar}>Ya los guardé, ir a la plataforma</Link>
        </Button>
      </MarcoAcceso>
    );
  }

  return (
    <MarcoAcceso
      productName={productName}
      titulo="Crea tu cuenta de operador"
      descripcion={
        <>
          Te invitaron con el correo <span className="font-medium break-all text-foreground">{email}</span>.
        </>
      }
    >
      <form
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (listo && !confirmar.pendiente) void confirmar.ejecutar({ nombre: nombre.trim(), password, codigo });
        }}
      >
        <fieldset className="flex min-w-0 flex-col gap-4" disabled={confirmar.pendiente}>
          <legend className="sr-only">Tus datos</legend>
          <Campo id="alta-nombre" etiqueta="Nombre" autoComplete="name" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <input type="email" autoComplete="username" value={email} readOnly hidden />
          <CampoPassword
            id="alta-password"
            etiqueta="Contraseña"
            autoComplete="new-password"
            required
            minLength={MINIMO_PASSWORD}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={passwordCorta || undefined}
            ayuda={
              <span className={passwordCorta ? "text-destructive" : "text-muted-foreground"}>
                {passwordCorta ? `Faltan ${faltan} caracteres. Usa al menos ${MINIMO_PASSWORD}.` : `Al menos ${MINIMO_PASSWORD} caracteres.`}
              </span>
            }
          />
        </fieldset>

        <fieldset className="flex min-w-0 flex-col gap-4 border-t pt-5" disabled={confirmar.pendiente}>
          <legend className="float-left mb-1 w-full font-medium">Configura tu app de autenticación</legend>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Escanea el código con tu app de autenticación. Si no puedes escanearlo, escribe la clave a mano.
          </p>
          <div
            role="img"
            aria-label="Código QR para configurar tu app de autenticación"
            className="mx-auto flex size-44 items-center justify-center overflow-hidden rounded-lg border bg-card p-2 text-foreground [&>svg]:size-full"
          >
            <CodigoQr valor={otpauth} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium" id="alta-clave-etiqueta">
              Clave
            </span>
            <div className="flex items-center gap-2">
              <code id="alta-clave" aria-labelledby="alta-clave-etiqueta" className="min-w-0 flex-1 rounded-md border bg-muted/50 px-3 py-2 font-mono text-sm tracking-wide break-all">
                {claveEnGrupos}
              </code>
              <BotonCopiar texto={clave} describe="alta-clave" />
            </div>
          </div>
          <Campo
            id="alta-codigo"
            etiqueta="Primer código de tu app"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            className="font-mono tracking-widest"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
          />
        </fieldset>

        <MensajeError mensaje={confirmar.error} />
        <BotonAccion type="submit" pendiente={confirmar.pendiente} textoPendiente="Confirmando…" disabled={!listo}>
          Confirmar y crear cuenta
        </BotonAccion>
      </form>
    </MarcoAcceso>
  );
}
