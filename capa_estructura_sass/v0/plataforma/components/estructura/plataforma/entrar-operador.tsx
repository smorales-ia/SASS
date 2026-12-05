"use client"

import * as React from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { ArrowLeft, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Label } from "@/components/ui/label"
import { BotonAccion, MensajeError, useAccion } from "./accion"
import { MarcaPlataforma } from "./comunes"

export interface EntrarOperadorProps {
  productName: string
  onEntrar: (datos: { email: string; password: string }) => Promise<void>
  onVerificar: (datos: { codigo: string; tipo: "app" | "respaldo" }) => Promise<void>
  /** Paso en que parte la pantalla. Útil para la demostración. */
  pasoInicial?: 1 | 2
  emailInicial?: string
}

export function MarcoAcceso({ productName, titulo, descripcion, children }: { productName: string; titulo: string; descripcion?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-foreground px-4 py-10 text-background">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
        <MarcaPlataforma productName={productName} className="text-lg" />
        <main className="flex flex-col gap-6 rounded-xl bg-card p-6 text-card-foreground">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-lg font-semibold text-balance">{titulo}</h1>
            {descripcion ? <div className="text-sm leading-relaxed text-muted-foreground text-pretty">{descripcion}</div> : null}
          </div>
          {children}
        </main>
        <p className="text-xs leading-relaxed text-background/60">Acceso exclusivo para el equipo que opera {productName}.</p>
      </div>
    </div>
  )
}

export function EntrarOperador({ productName, onEntrar, onVerificar, pasoInicial = 1, emailInicial = "" }: EntrarOperadorProps) {
  const [paso, setPaso] = React.useState<1 | 2>(pasoInicial)
  const [email, setEmail] = React.useState(emailInicial)
  const [password, setPassword] = React.useState("")
  const [verPassword, setVerPassword] = React.useState(false)
  const [modo, setModo] = React.useState<"app" | "respaldo">("app")
  const [codigo, setCodigo] = React.useState("")
  const [respaldo, setRespaldo] = React.useState("")

  const entrar = useAccion(onEntrar)
  const verificar = useAccion(onVerificar)

  async function enviarPaso1(e: React.FormEvent) {
    e.preventDefault()
    if (await entrar.ejecutar({ email: email.trim(), password })) {
      setPaso(2)
      setPassword("")
    }
  }

  async function enviarCodigo(valor: string, tipo: "app" | "respaldo") {
    const ok = await verificar.ejecutar({ codigo: valor, tipo })
    if (!ok && tipo === "app") setCodigo("")
  }

  if (paso === 1) {
    return (
      <MarcoAcceso productName={productName} titulo="Entrar a la plataforma" descripcion="Usa tu correo de operador.">
        <form onSubmit={enviarPaso1} className="flex flex-col gap-4" noValidate={false}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="entrar-email">Correo</Label>
            <Input id="entrar-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={entrar.pendiente} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="entrar-password">Contraseña</Label>
            <div className="relative">
              <Input
                id="entrar-password"
                type={verPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={entrar.pendiente}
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
          </div>
          <MensajeError mensaje={entrar.error} />
          <BotonAccion type="submit" pendiente={entrar.pendiente} textoPendiente="Verificando…" disabled={!email || !password}>
            Continuar
          </BotonAccion>
        </form>
      </MarcoAcceso>
    )
  }

  return (
    <MarcoAcceso
      productName={productName}
      titulo={modo === "app" ? "Código de tu app de autenticación" : "Código de respaldo"}
      descripcion={
        modo === "app" ? (
          <>Abre tu app de autenticación y escribe el código de 6 dígitos para {email || "tu cuenta"}.</>
        ) : (
          <>Escribe uno de los códigos de respaldo que guardaste al crear tu cuenta. Cada código sirve una vez.</>
        )
      }
    >
      {modo === "app" ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (codigo.length === 6) enviarCodigo(codigo, "app")
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="entrar-codigo">Código de 6 dígitos</Label>
            <InputOTP
              id="entrar-codigo"
              maxLength={6}
              pattern={REGEXP_ONLY_DIGITS}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              value={codigo}
              onChange={(v) => {
                setCodigo(v)
                verificar.limpiarError()
              }}
              onComplete={(v: string) => enviarCodigo(v, "app")}
              disabled={verificar.pendiente}
              containerClassName="justify-between"
            >
              <InputOTPGroup className="w-full justify-between gap-1.5 *:data-[slot=input-otp-slot]:size-11 *:data-[slot=input-otp-slot]:rounded-md *:data-[slot=input-otp-slot]:border *:data-[slot=input-otp-slot]:text-base">
                {Array.from({ length: 6 }).map((_, i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <p className="text-xs text-muted-foreground">Puedes pegar el código completo.</p>
          </div>
          <MensajeError mensaje={verificar.error} />
          <BotonAccion type="submit" pendiente={verificar.pendiente} textoPendiente="Verificando…" disabled={codigo.length !== 6}>
            Entrar
          </BotonAccion>
        </form>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            enviarCodigo(respaldo.trim(), "respaldo")
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="entrar-respaldo">Código de respaldo</Label>
            <Input
              id="entrar-respaldo"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              placeholder="xxxx-xxxx"
              className="font-mono"
              value={respaldo}
              onChange={(e) => setRespaldo(e.target.value)}
              disabled={verificar.pendiente}
            />
          </div>
          <MensajeError mensaje={verificar.error} />
          <BotonAccion type="submit" pendiente={verificar.pendiente} textoPendiente="Verificando…" disabled={respaldo.trim().length < 8}>
            Entrar
          </BotonAccion>
        </form>
      )}

      <div className="flex flex-col items-start gap-1 border-t pt-4">
        <Button
          type="button"
          variant="link"
          className="h-auto px-0"
          onClick={() => {
            setModo((m) => (m === "app" ? "respaldo" : "app"))
            verificar.limpiarError()
          }}
        >
          {modo === "app" ? "Usar un código de respaldo" : "Usar el código de tu app de autenticación"}
        </Button>
        <Button
          type="button"
          variant="link"
          className="h-auto px-0 text-muted-foreground"
          onClick={() => {
            setPaso(1)
            setCodigo("")
            setRespaldo("")
            verificar.limpiarError()
          }}
        >
          <ArrowLeft aria-hidden="true" />
          Volver al correo y contraseña
        </Button>
      </div>
    </MarcoAcceso>
  )
}
