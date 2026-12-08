"use client";

import * as React from "react";
import { AlertCircle, Check, Circle, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { cn } from "../lib/utils";

/** Botón de una acción async: mientras está en vuelo queda deshabilitado y dice su gerundio (Regla D). */
export function BotonAccion({
  pendiente,
  textoPendiente,
  children,
  disabled,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { pendiente: boolean; textoPendiente: string }) {
  return (
    <Button disabled={pendiente || disabled} aria-busy={pendiente || undefined} className={cn("h-10 w-full", className)} {...props}>
      {pendiente ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          {textoPendiente}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

/** Error de una acción, tal como viene, anunciado a los lectores de pantalla. */
export function MensajeError({ mensaje, className }: { mensaje: string | null; className?: string }) {
  if (!mensaje) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm leading-relaxed text-destructive",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>{mensaje}</p>
    </div>
  );
}

interface CampoProps extends React.ComponentProps<typeof Input> {
  id: string;
  etiqueta: string;
  error?: string;
  ayuda?: React.ReactNode;
}

export function Campo({ id, etiqueta, error, ayuda, className, ...props }: CampoProps) {
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Input
        id={id}
        className={cn("h-10", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={[idAyuda, idError].filter(Boolean).join(" ") || undefined}
        {...props}
      />
      {ayuda ? (
        <div id={idAyuda} className="text-sm text-muted-foreground">
          {ayuda}
        </div>
      ) : null}
      <ErrorCampo id={idError} error={error} />
    </div>
  );
}

function ErrorCampo({ id, error }: { id?: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {error}
    </p>
  );
}

interface CampoPasswordProps extends Omit<React.ComponentProps<typeof Input>, "type"> {
  id: string;
  etiqueta: string;
  error?: string;
  ayuda?: React.ReactNode;
}

export function CampoPassword({ id, etiqueta, error, ayuda, ...props }: CampoPasswordProps) {
  const [visible, setVisible] = React.useState(false);
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          className="h-10 pr-11"
          aria-invalid={error ? true : undefined}
          aria-describedby={[idAyuda, idError].filter(Boolean).join(" ") || undefined}
          {...props}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute inset-y-0 right-0 h-10 w-10 text-muted-foreground hover:bg-transparent hover:text-foreground"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={visible}
          aria-controls={id}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      </div>
      {ayuda ? (
        <div id={idAyuda} className="text-sm">
          {ayuda}
        </div>
      ) : null}
      <ErrorCampo id={idError} error={error} />
    </div>
  );
}

export const MINIMO_PASSWORD = 8;

export function RequisitoPassword({ password }: { password: string }) {
  const cumple = password.length >= MINIMO_PASSWORD;
  return (
    <p className={cn("flex items-center gap-1.5 transition-colors", cumple ? "text-success" : "text-muted-foreground")}>
      {cumple ? <Check className="size-4" aria-hidden="true" /> : <Circle className="size-3.5" aria-hidden="true" />}
      <span>{`Mínimo ${MINIMO_PASSWORD} caracteres`}</span>
      <span className="sr-only">{cumple ? "(cumplido)" : "(pendiente)"}</span>
    </p>
  );
}
