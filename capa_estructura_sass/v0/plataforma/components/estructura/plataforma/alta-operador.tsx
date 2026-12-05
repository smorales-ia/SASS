"use client"

import * as React from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { Check, Copy, Download, Eye, EyeOff, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Label } from "@/components/ui/label"
import { BotonAccion, MensajeError, useAccion } from "./accion"
import { copiarTexto } from "./comunes"
import { MarcoAcceso } from "./entrar-operador"

export interface AltaOperadorProps {
  productName: string
  email: string
  /** SVG del código QR generado por el servidor. */
  qrSvg: string
  claveSecreta: string
  onConfirmar: (datos: { nombre: string; password: string; codigo: string }) => Promise<void>
  /** Llegan desde el servidor después de confirmar. Si existen, se muestran en vez del formulario. */
  codigosRespaldo?: string[]
  hrefContinuar: string
}

const MIN_PASSWORD = 12

function BotonCopiar({ texto, etiqueta = "Copiar", descripcion }: { texto: string; etiqueta?: string; descripcion: string }) {
  const [copiado, setCopiado] = React.useState(false)
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={`${etiqueta} ${descripcion}`}
      onClick={async () => {
        try {
          await copiarTexto(texto)
          setCopiado(true)
          setTimeout(() => setCopiado(false), 2000)
        } catch {
          toast.error("No pudimos copiar. Selecciona el texto y cópialo a mano.")
        }
      }}
    >
      {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copiado ? "Copiado" : etiqueta}
    </Button>
  )
}

export function AltaOperador({ productName, email, qrSvg, claveSecreta, onConfirmar, codigosRespaldo, hrefContinuar }: AltaOperadorProps) {
  const [nombre, setNombre] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [verPassword, setVerPassword] = React.useState(false)
  const [codigo, setCodigo] = React.useState("")
  const confirmar = useAccion(onConfirmar)

  const claveEnGrupos = claveSecreta.replace(/\s+/g, "").match(/.{1,4}/g)?.join(" ") ?? claveSecreta
  const passwordCorta = password.length > 0 && password.length < MIN_PASSWORD
  const listo = nombre.trim().length > 1 && password.length >= MIN_PASSWORD && codigo.length === 6

  if (codigosRespaldo?.length) {
    const textoCodigos = codigosRespaldo.join("\n")
    const descargar = () => {
      const contenido = `Códigos de respaldo de ${productName} Plataforma\nCuenta: ${email}\nCada código sirve una vez.\n\n${textoCodigos}\n`
      const url = URL.createObjectURL(new Blob([contenido], { type: "text/plain;charset=utf-8" }))
      const a = document.createElement("a")
      a.href = url
      a.download = `codigos-respaldo-${productName.toLowerCase().replace(/\s+/g, "-")}.txt`
      a.click()
      URL.revokeObjectURL(url)
    }
    return (
      <MarcoAcceso productName={productName} titulo="Tus códigos de respaldo" descripcion="Úsalos para entrar si no tienes a mano tu app de autenticación.">
        <div role="note" className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm leading-relaxed text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Guárdalos en un lugar seguro: cada uno sirve una vez.</p>
        </div>
        <ol className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/50 p-4 font-mono text-sm" aria-label="Códigos de respaldo">
          {codigosRespaldo.map((c) => (
            <li key={c} className="tabular-nums">
              {c}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <BotonCopiar texto={textoCodigos} descripcion="los códigos de respaldo" />
          <Button type="button" variant="outline" size="sm" onClick={descargar}>
            <Download aria-hidden="true" />
            Descargar .txt
          </Button>
        </div>
        <Button asChild>
          <a href={hrefContinuar}>Ya los guardé, ir a la plataforma</a>
        </Button>
      </MarcoAcceso>
    )
  }

  return (
    <MarcoAcceso productName={productName} titulo="Crea tu cuenta de operador" descripcion={<>Te invitaron con el correo <span className="font-medium text-foreground">{email}</span>.</>}>
      <form
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          if (listo) confirmar.ejecutar({ nombre: nombre.trim(), password, codigo })
        }}
      >
        <fieldset className="flex flex-col gap-4" disabled={confirmar.pendiente}>
          <legend className="sr-only">Tus datos</legend>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="alta-nombre">Nombre</Label>
            <Input id="alta-nombre" autoComplete="name" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>
          <input type="email" autoComplete="username" value={email} readOnly hidden />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="alta-password">Contraseña</Label>
            <div className="relative">
              <Input
                id="alta-password"
                type={verPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={MIN_PASSWORD}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={passwordCorta || undefined}
                aria-describedby="alta-password-ayuda"
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-0.5 right-0.5"
                onClick={() => setVerPassword((v) => !v)}
                aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={verPassword}
              >
                {verPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
            </div>
            <p id="alta-password-ayuda" className={passwordCorta ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {passwordCorta ? `Faltan ${MIN_PASSWORD - password.length} caracteres. Usa al menos ${MIN_PASSWORD}.` : `Al menos ${MIN_PASSWORD} caracteres.`}
            </p>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4 border-t pt-5" disabled={confirmar.pendiente}>
          <legend className="float-left mb-1 w-full font-medium">Configura tu app de autenticación</legend>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Escanea el código con tu app de autenticación. Si no puedes escanearlo, escribe la clave a mano.
          </p>
          <div
            role="img"
            aria-label="Código QR para configurar tu app de autenticación"
            className="mx-auto flex size-[180px] items-center justify-center overflow-hidden rounded-lg border bg-card p-2 text-foreground [&>svg]:size-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium" id="alta-clave-etiqueta">
              Clave
            </span>
            <div className="flex items-center gap-2">
              <code aria-labelledby="alta-clave-etiqueta" className="min-w-0 flex-1 rounded-md border bg-muted/50 px-3 py-2 font-mono text-sm break-all tracking-wide">
                {claveEnGrupos}
              </code>
              <BotonCopiar texto={claveSecreta.replace(/\s+/g, "")} descripcion="la clave" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="alta-codigo">Primer código de tu app</Label>
            <InputOTP id="alta-codigo" maxLength={6} pattern={REGEXP_ONLY_DIGITS} inputMode="numeric" autoComplete="one-time-code" value={codigo} onChange={setCodigo}>
              <InputOTPGroup className="w-full justify-between gap-1.5 *:data-[slot=input-otp-slot]:size-11 *:data-[slot=input-otp-slot]:rounded-md *:data-[slot=input-otp-slot]:border *:data-[slot=input-otp-slot]:text-base">
                {Array.from({ length: 6 }).map((_, i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
        </fieldset>

        <MensajeError mensaje={confirmar.error} />
        <BotonAccion type="submit" pendiente={confirmar.pendiente} textoPendiente="Confirmando…" disabled={!listo}>
          Confirmar y crear cuenta
        </BotonAccion>
      </form>
    </MarcoAcceso>
  )
}
