"use client";

/**
 * Entrar a la consola en dos pasos (RF-14, desde `v0/plataforma`): correo y contraseña, y luego el código de la app de
 * autenticación (6 dígitos, campo numérico) o uno de respaldo. El `challenge` del paso 1 lo guarda quien monta la
 * pantalla, solo en memoria.
 */
import * as React from "react";
import { ArrowLeft } from "lucide-react";

import { BotonAccion, Campo, CampoPassword, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { Button } from "../ui/button";
import { MarcaPlataforma } from "./comunes";

export interface EntrarOperadorProps {
  productName: string;
  onEntrar: (datos: { email: string; password: string }) => Promise<void>;
  /** Al resolver, quien monta la pantalla lleva a la consola: el botón sigue en vuelo hasta entonces. */
  onVerificar: (datos: { codigo: string; tipo: "app" | "respaldo" }) => Promise<void>;
}

/** Marco de las pantallas sin sesión del operador (entrar y alta). */
export function MarcoAcceso({
  productName,
  titulo,
  descripcion,
  children,
}: {
  productName: string;
  titulo: string;
  descripcion?: React.ReactNode;
  children: React.ReactNode;
}) {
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
        {productName ? <p className="text-xs leading-relaxed text-background/60">Acceso exclusivo para el equipo que opera {productName}.</p> : null}
      </div>
    </div>
  );
}

export function EntrarOperador({ productName, onEntrar, onVerificar }: EntrarOperadorProps) {
  const [paso, setPaso] = React.useState<1 | 2>(1);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [modo, setModo] = React.useState<"app" | "respaldo">("app");
  const [codigo, setCodigo] = React.useState("");
  const [respaldo, setRespaldo] = React.useState("");

  const entrar = useAccion(onEntrar);
  const verificar = useAccion(onVerificar, { mantenerTrasExito: true });

  async function enviarPaso1(e: React.FormEvent) {
    e.preventDefault();
    if (await entrar.ejecutar({ email: email.trim(), password })) {
      setPaso(2);
      setPassword("");
    }
  }

  async function enviarCodigo(valor: string, tipo: "app" | "respaldo") {
    const ok = await verificar.ejecutar({ codigo: valor, tipo });
    if (!ok && tipo === "app") setCodigo("");
  }

  if (paso === 1) {
    return (
      <MarcoAcceso productName={productName} titulo="Entrar a la plataforma" descripcion="Usa tu correo de operador.">
        <form onSubmit={enviarPaso1} className="flex flex-col gap-4">
          <Campo
            id="entrar-email"
            etiqueta="Correo"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={entrar.pendiente}
          />
          <CampoPassword
            id="entrar-password"
            etiqueta="Contraseña"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={entrar.pendiente}
          />
          <MensajeError mensaje={entrar.error} />
          <BotonAccion type="submit" pendiente={entrar.pendiente} textoPendiente="Verificando…" disabled={!email.trim() || !password}>
            Continuar
          </BotonAccion>
        </form>
      </MarcoAcceso>
    );
  }

  return (
    <MarcoAcceso
      productName={productName}
      titulo={modo === "app" ? "Código de tu app de autenticación" : "Código de respaldo"}
      descripcion={
        modo === "app"
          ? `Abre tu app de autenticación y escribe el código de 6 dígitos para ${email.trim() || "tu cuenta"}.`
          : "Escribe uno de los códigos de respaldo que guardaste al crear tu cuenta. Cada código sirve una vez."
      }
    >
      {modo === "app" ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (codigo.length === 6) void enviarCodigo(codigo, "app");
          }}
        >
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
              setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6));
              verificar.setError(null);
            }}
            disabled={verificar.pendiente}
          />
          <MensajeError mensaje={verificar.error} />
          <BotonAccion type="submit" pendiente={verificar.pendiente} textoPendiente="Verificando…" disabled={codigo.length !== 6}>
            Entrar
          </BotonAccion>
        </form>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void enviarCodigo(respaldo.trim(), "respaldo");
          }}
        >
          <Campo
            id="entrar-respaldo"
            etiqueta="Código de respaldo"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            className="font-mono"
            value={respaldo}
            onChange={(e) => setRespaldo(e.target.value)}
            disabled={verificar.pendiente}
          />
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
          disabled={verificar.pendiente}
          onClick={() => {
            setModo((m) => (m === "app" ? "respaldo" : "app"));
            verificar.setError(null);
          }}
        >
          {modo === "app" ? "Usar un código de respaldo" : "Usar el código de tu app de autenticación"}
        </Button>
        <Button
          type="button"
          variant="link"
          className="h-auto px-0 text-muted-foreground"
          disabled={verificar.pendiente}
          onClick={() => {
            setPaso(1);
            setCodigo("");
            setRespaldo("");
            verificar.setError(null);
          }}
        >
          <ArrowLeft aria-hidden="true" />
          Volver al correo y contraseña
        </Button>
      </div>
    </MarcoAcceso>
  );
}
