"use client";

import * as React from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Plus, X } from "lucide-react";
import { toast } from "sonner";

import type { Role } from "@capabase/core/client";
import { BotonAccion, MensajeError } from "../comun/piezas";
import { descripcionRol, etiquetaRol } from "../comun/roles";
import { correoValido, mensajeDeError, useAccion } from "../comun/use-accion";
import { cn } from "../lib/utils";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { esErrorInvitacionParcial } from "./errores";
import { MarcoPaso } from "./marco-paso";
import type { PasoConTexto } from "./textos";

export const MAXIMO_INVITACIONES = 3;
const ORDEN_ROLES: Role[] = ["admin", "editor", "lector"];

export interface InvitacionNueva {
  email: string;
  rol: Role;
}

export interface FilaInvitacion {
  clave: string;
  email: string;
  rol: Role;
  estado: "borrador" | "enviada";
  error?: string;
}

export function crearFila(clave: string, datos?: Partial<InvitacionNueva>): FilaInvitacion {
  return { clave, email: datos?.email ?? "", rol: datos?.rol ?? "editor", estado: "borrador" };
}

interface PasoEquipoProps {
  paso: PasoConTexto;
  filas: FilaInvitacion[];
  setFilas: React.Dispatch<React.SetStateAction<FilaInvitacion[]>>;
  /** Clave única para una fila nueva. */
  nuevaClave: () => string;
  puedeContinuar: boolean;
  /** Puede rechazar con `ErrorInvitacionParcial` para marcar solo las filas que fallaron. */
  onInvitar: (lista: InvitacionNueva[]) => Promise<void>;
  onOmitir: () => Promise<void>;
  onEnviadas: (emails: string[]) => void;
  onTodasEnviadas: () => void;
  onOmitido: () => void;
  onAtras: () => void;
  onContinuar: () => void;
}

export function PasoEquipo({
  paso,
  filas,
  setFilas,
  nuevaClave,
  puedeContinuar,
  onInvitar,
  onOmitir,
  onEnviadas,
  onTodasEnviadas,
  onOmitido,
  onAtras,
  onContinuar,
}: PasoEquipoProps) {
  const [enviando, setEnviando] = React.useState(false);
  const [errorGeneral, setErrorGeneral] = React.useState<string | null>(null);
  const omitir = useAccion<void>(onOmitir);
  const ocupado = enviando || omitir.pendiente;
  const pendientes = filas.filter((f) => f.estado === "borrador");

  const enfocar = (clave: string) =>
    requestAnimationFrame(() => document.getElementById(`inv-email-${clave}`)?.focus());

  function actualizar(clave: string, cambios: Partial<FilaInvitacion>) {
    setFilas((actuales) => actuales.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
  }

  function agregar() {
    const clave = nuevaClave();
    setFilas((actuales) => [...actuales, crearFila(clave)]);
    enfocar(clave);
  }

  function quitar(clave: string) {
    setFilas((actuales) => actuales.filter((f) => f.clave !== clave));
  }

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorGeneral(null);
    omitir.setError(null);

    if (pendientes.length === 0 || pendientes.every((f) => f.email.trim() === "")) {
      setErrorGeneral("Escribe al menos un correo para enviar invitaciones, o elige “Lo haré después”.");
      if (pendientes[0]) enfocar(pendientes[0].clave);
      return;
    }

    const vistos = new Set(filas.filter((f) => f.estado === "enviada").map((f) => f.email.trim().toLowerCase()));
    const errores = new Map<string, string>();
    for (const fila of pendientes) {
      const correo = fila.email.trim().toLowerCase();
      if (!correo) errores.set(fila.clave, "Escribe un correo o quita esta fila.");
      else if (!correoValido(correo)) errores.set(fila.clave, "Revisa el correo: debe tener la forma nombre@empresa.cl.");
      else if (vistos.has(correo)) errores.set(fila.clave, "Este correo ya está en la lista. Quita la fila repetida.");
      vistos.add(correo);
    }

    if (errores.size > 0) {
      setFilas((actuales) => actuales.map((f) => (f.estado === "borrador" ? { ...f, error: errores.get(f.clave) } : f)));
      const primera = pendientes.find((f) => errores.has(f.clave));
      if (primera) enfocar(primera.clave);
      return;
    }

    const lista: InvitacionNueva[] = pendientes.map((f) => ({ email: f.email.trim().toLowerCase(), rol: f.rol }));
    setEnviando(true);
    try {
      await onInvitar(lista);
      setFilas((actuales) =>
        actuales.map((f) => (f.estado === "borrador" ? { ...f, estado: "enviada", error: undefined } : f)),
      );
      onEnviadas(lista.map((i) => i.email));
      toast.success(lista.length === 1 ? "Invitación enviada" : `${lista.length} invitaciones enviadas`);
      onTodasEnviadas();
    } catch (e) {
      if (esErrorInvitacionParcial(e)) {
        const fallidas = Object.fromEntries(
          Object.entries(e.fallidas).map(([correo, mensaje]) => [correo.toLowerCase(), mensaje]),
        );
        const enviadas = lista.filter((i) => !(i.email in fallidas)).map((i) => i.email);
        setFilas((actuales) =>
          actuales.map((f) => {
            if (f.estado !== "borrador") return f;
            const correo = f.email.trim().toLowerCase();
            return correo in fallidas
              ? { ...f, error: fallidas[correo] }
              : { ...f, email: correo, estado: "enviada", error: undefined };
          }),
        );
        if (enviadas.length > 0) onEnviadas(enviadas);
      }
      setErrorGeneral(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  }

  async function loHareDespues() {
    setErrorGeneral(null);
    if (await omitir.ejecutar()) onOmitido();
  }

  const hayEnviadas = filas.some((f) => f.estado === "enviada");

  return (
    <MarcoPaso
      titulo={paso.titulo}
      descripcion={paso.descripcion}
      onAtras={onAtras}
      atrasDeshabilitado={ocupado}
      accionPrincipal={
        <Button type="button" className="h-10" onClick={onContinuar} disabled={!puedeContinuar || ocupado}>
          Continuar
          <ArrowRight aria-hidden="true" />
        </Button>
      }
    >
      <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
        <fieldset className="flex min-w-0 flex-col gap-4" disabled={ocupado}>
          <legend className="sr-only">Personas que quieres invitar</legend>
          <ul className="flex flex-col gap-3">
            {filas.map((fila, i) => {
              const enviada = fila.estado === "enviada";
              const idCorreo = `inv-email-${fila.clave}`;
              const idRol = `inv-rol-${fila.clave}`;
              const idError = `inv-error-${fila.clave}`;
              return (
                <li
                  key={fila.clave}
                  className={cn(
                    "rounded-lg border bg-card p-4",
                    fila.error ? "border-destructive" : "border-border",
                    enviada && "bg-muted/50",
                  )}
                >
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10.5rem_auto] sm:items-end">
                    <div className="flex min-w-0 flex-col gap-2">
                      <Label htmlFor={idCorreo}>{`Correo de la persona ${i + 1}`}</Label>
                      <Input
                        id={idCorreo}
                        type="email"
                        inputMode="email"
                        autoComplete="off"
                        placeholder="nombre@empresa.cl"
                        className="h-10"
                        value={fila.email}
                        readOnly={enviada}
                        aria-invalid={fila.error ? true : undefined}
                        aria-describedby={fila.error ? idError : undefined}
                        onChange={(e) => actualizar(fila.clave, { email: e.target.value, error: undefined })}
                      />
                    </div>
                    <div className="flex min-w-0 flex-col gap-2">
                      <Label htmlFor={idRol}>Rol</Label>
                      <Select
                        value={fila.rol}
                        disabled={enviada || ocupado}
                        onValueChange={(valor) => actualizar(fila.clave, { rol: valor as Role })}
                      >
                        <SelectTrigger id={idRol} className="h-10 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ORDEN_ROLES.map((rol) => (
                            <SelectItem key={rol} value={rol}>
                              {etiquetaRol[rol]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex h-10 items-center sm:justify-end">
                      {enviada ? (
                        <p className="flex items-center gap-1.5 text-sm font-medium text-success">
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                          Enviada
                        </p>
                      ) : filas.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-10"
                          onClick={() => quitar(fila.clave)}
                          aria-label={`Quitar la fila de la persona ${i + 1}`}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {fila.error && (
                    <p id={idError} className="mt-3 flex items-start gap-2 text-sm text-destructive">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span className="leading-relaxed">{fila.error}</span>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          {filas.length < MAXIMO_INVITACIONES ? (
            <Button type="button" variant="outline" className="h-10 self-start" onClick={agregar}>
              <Plus aria-hidden="true" />
              Agregar otra
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">{`Puedes invitar hasta ${MAXIMO_INVITACIONES} personas a la vez.`}</p>
          )}

          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            {ORDEN_ROLES.map((rol) => `${etiquetaRol[rol]}: ${descripcionRol[rol]}`).join(" ")}
          </p>
        </fieldset>

        <MensajeError mensaje={errorGeneral ?? omitir.error} />

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          {pendientes.length > 0 && (
            <BotonAccion
              type="submit"
              className="sm:w-auto"
              pendiente={enviando}
              textoPendiente="Enviando…"
              disabled={omitir.pendiente}
            >
              {hayEnviadas ? "Reenviar las que faltan" : "Enviar invitaciones"}
            </BotonAccion>
          )}
          {!hayEnviadas && (
            <BotonAccion
              type="button"
              variant="link"
              className="self-center sm:w-auto sm:self-auto"
              onClick={loHareDespues}
              pendiente={omitir.pendiente}
              textoPendiente="Omitiendo…"
              disabled={enviando}
            >
              Lo haré después
            </BotonAccion>
          )}
        </div>
      </form>
    </MarcoPaso>
  );
}
