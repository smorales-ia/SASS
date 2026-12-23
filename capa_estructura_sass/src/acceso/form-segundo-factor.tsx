"use client";

/**
 * Segundo factor de las personas (RF-51), con las piezas de la entrada y el alta del operador (RF-14): el paso del código
 * al entrar (app o respaldo), la inscripción (QR dibujado en el navegador, clave escrita a mano y primer código) y los 10
 * códigos de respaldo. Componentes por props: Entrar y Seguridad los montan con el SDK.
 */
import * as React from "react";
import { ArrowLeft, TriangleAlert } from "lucide-react";

import { BotonAccion, Campo, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { CodigoQr } from "../plataforma/codigo-qr";
import { BotonCopiar } from "../plataforma/comunes";
import { Button } from "../ui/button";
import { EncabezadoTarjeta } from "./partes";

const soloDigitos = (v: string) => v.replace(/\D/g, "").slice(0, 6);

export interface PasoCodigoProps {
  /** Verifica el código; al resolver, quien monta la pantalla navega: el botón sigue en vuelo hasta entonces. */
  onVerificar: (codigo: string) => Promise<void>;
  /** Vuelve al correo y la contraseña. */
  onVolver?: () => void;
}

/** El paso del código al entrar: el de la app (6 dígitos) o, con «Usar un código de respaldo», uno de respaldo. */
export function PasoCodigo({ onVerificar, onVolver }: PasoCodigoProps) {
  const [modo, setModo] = React.useState<"app" | "respaldo">("app");
  const [codigo, setCodigo] = React.useState("");
  const [respaldo, setRespaldo] = React.useState("");
  const verificar = useAccion(onVerificar, { mantenerTrasExito: true });
  const valor = modo === "app" ? codigo : respaldo.trim();
  const completo = modo === "app" ? /^\d{6}$/.test(codigo) : respaldo.trim().length >= 8;

  return (
    <>
      <EncabezadoTarjeta
        titulo={modo === "app" ? "Código de tu app de autenticación" : "Código de respaldo"}
        descripcion={
          modo === "app"
            ? "Abre tu app de autenticación y escribe el código de 6 dígitos."
            : "Escribe uno de los códigos de respaldo que guardaste. Cada código sirve una vez."
        }
      />
      <form
        className="flex flex-col gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (completo && !verificar.pendiente) void verificar.ejecutar(valor);
        }}
      >
        {modo === "app" ? (
          <Campo
            id="entrar-codigo"
            etiqueta="Código de 6 dígitos"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            autoFocus
            className="font-mono tracking-widest"
            value={codigo}
            onChange={(e) => {
              setCodigo(soloDigitos(e.target.value));
              verificar.setError(null);
            }}
            disabled={verificar.pendiente}
          />
        ) : (
          <Campo
            id="entrar-respaldo"
            etiqueta="Código de respaldo"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            className="font-mono"
            value={respaldo}
            onChange={(e) => {
              setRespaldo(e.target.value);
              verificar.setError(null);
            }}
            disabled={verificar.pendiente}
          />
        )}
        <MensajeError mensaje={verificar.error} />
        <BotonAccion type="submit" pendiente={verificar.pendiente} textoPendiente="Verificando…" disabled={!completo}>
          Entrar
        </BotonAccion>
      </form>
      <div className="mt-6 flex flex-col items-start gap-1 border-t pt-4">
        <Button
          type="button"
          variant="link"
          className="h-auto min-h-11 px-0 sm:min-h-0"
          disabled={verificar.pendiente}
          onClick={() => {
            setModo((m) => (m === "app" ? "respaldo" : "app"));
            verificar.setError(null);
          }}
        >
          {modo === "app" ? "Usar un código de respaldo" : "Usar el código de tu app de autenticación"}
        </Button>
        {onVolver ? <BotonVolverAlCorreo onVolver={onVolver} disabled={verificar.pendiente} /> : null}
      </div>
    </>
  );
}

/** Vuelve al correo y la contraseña desde un paso del segundo factor al entrar (el código o la inscripción). */
function BotonVolverAlCorreo({ onVolver, disabled }: { onVolver: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="link" className="h-auto min-h-11 px-0 text-muted-foreground sm:min-h-0" disabled={disabled} onClick={onVolver}>
      <ArrowLeft aria-hidden="true" />
      Volver al correo y contraseña
    </Button>
  );
}

export interface InscribirFactorProps {
  /** La clave TOTP en base32, para escribirla a mano. */
  secret: string;
  /** El `otpauth://` que entrega el núcleo; el QR se dibuja con él en el navegador. */
  otpauth: string;
  /** Confirma el primer código; si falla, el error se ve junto al formulario y se puede reintentar. */
  onConfirmar: (codigo: string) => Promise<void>;
  /** Sin él no hay «Cancelar» (al entrar no se puede saltar la inscripción). */
  onCancelar?: () => void;
  /** Al entrar: vuelve al correo y la contraseña (el paso vence; no salta la inscripción, que se pide de nuevo). */
  onVolver?: () => void;
  /** Prefijo de los id de la pantalla que lo monta. */
  idBase?: string;
}

/** Inscribir la app de autenticación: QR, clave en grupos de 4 con «Copiar» y el primer código. */
export function InscribirFactor({ secret, otpauth, onConfirmar, onCancelar, onVolver, idBase = "factor" }: InscribirFactorProps) {
  const [codigo, setCodigo] = React.useState("");
  const confirmar = useAccion<string>(onConfirmar);
  const clave = secret.replace(/\s+/g, "");
  const claveEnGrupos = clave.match(/.{1,4}/g)?.join(" ") ?? clave;
  const listo = /^\d{6}$/.test(codigo);

  return (
    <form
      className="flex min-w-0 flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (listo && !confirmar.pendiente) void confirmar.ejecutar(codigo);
      }}
    >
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
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-sm font-medium" id={`${idBase}-clave-etiqueta`}>
          Clave
        </span>
        <div className="flex min-w-0 items-center gap-2">
          <code
            id={`${idBase}-clave`}
            aria-labelledby={`${idBase}-clave-etiqueta`}
            className="min-w-0 flex-1 rounded-md border bg-muted/50 px-3 py-2 font-mono text-sm tracking-wide break-all"
          >
            {claveEnGrupos}
          </code>
          <div className="shrink-0 [&>button]:min-h-11 sm:[&>button]:min-h-0">
            <BotonCopiar texto={clave} describe={`${idBase}-clave`} />
          </div>
        </div>
      </div>
      <Campo
        id={`${idBase}-codigo`}
        etiqueta="Primer código de tu app"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        className="font-mono tracking-widest"
        value={codigo}
        onChange={(e) => {
          setCodigo(soloDigitos(e.target.value));
          confirmar.setError(null);
        }}
        disabled={confirmar.pendiente}
      />
      <MensajeError mensaje={confirmar.error} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancelar ? (
          <Button type="button" variant="outline" className="h-10" disabled={confirmar.pendiente} onClick={onCancelar}>
            Cancelar
          </Button>
        ) : null}
        <BotonAccion type="submit" className="sm:w-auto" pendiente={confirmar.pendiente} textoPendiente="Confirmando…" disabled={!listo}>
          Confirmar
        </BotonAccion>
      </div>
      {onVolver ? (
        <div className="mt-1 border-t pt-4">
          <BotonVolverAlCorreo onVolver={onVolver} disabled={confirmar.pendiente} />
        </div>
      ) : null}
    </form>
  );
}

export interface CodigosRespaldoProps {
  codigos: string[];
  /** Texto del botón que deja la pantalla («Ya los guardé» o «Ya los guardé, continuar»). */
  textoContinuar: string;
  onContinuar: () => void;
  idBase?: string;
}

/** Los 10 códigos de respaldo, que se ven una sola vez: aviso, lista para copiar y el botón para seguir. */
export function CodigosRespaldo({ codigos, textoContinuar, onContinuar, idBase = "factor" }: CodigosRespaldoProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div role="note" className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm leading-relaxed text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>Guárdalos en un lugar seguro: cada uno sirve una vez.</p>
      </div>
      <ol
        id={`${idBase}-codigos`}
        aria-label="Códigos de respaldo"
        className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/50 p-4 font-mono text-sm"
      >
        {codigos.map((c) => (
          <li key={c} className="tabular-nums whitespace-nowrap">
            {c}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2 [&>button]:min-h-11 sm:[&>button]:min-h-0">
        <BotonCopiar texto={codigos.join("\n")} describe={`${idBase}-codigos`} />
      </div>
      <Button type="button" className="h-10" onClick={onContinuar}>
        {textoContinuar}
      </Button>
    </div>
  );
}
