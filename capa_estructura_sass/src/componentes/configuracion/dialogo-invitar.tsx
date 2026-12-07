"use client";

import * as React from "react";
import { toast } from "sonner";

import type { Role } from "@capabase/core/client";
import { BotonAccion, Campo, MensajeError } from "../../comun/piezas";
import { descripcionRol, etiquetaRol } from "../../comun/roles";
import { correoValido, useAccion } from "../../comun/use-accion";
import { cn } from "../../lib/utils";
import { Button } from "../../ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../ui/dialog";

export interface DatosNuevaInvitacion {
  email: string;
  nombre?: string;
  rol: Role;
}

const ROLES: Role[] = ["editor", "lector", "admin"];

/** Diálogo «Invitar persona»: correo, nombre opcional y rol. Se cierra solo cuando el núcleo acepta la invitación. */
export function DialogoInvitar({
  productName,
  empresa,
  disparador,
  diasVigencia = 7,
  onInvitar,
}: {
  productName: string;
  empresa: string;
  disparador: React.ReactNode;
  diasVigencia?: number;
  onInvitar: (datos: DatosNuevaInvitacion) => Promise<void>;
}) {
  const [abierto, setAbierto] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [nombre, setNombre] = React.useState("");
  const [rol, setRol] = React.useState<Role>("editor");
  const [errorCorreo, setErrorCorreo] = React.useState<string | undefined>();
  const invitar = useAccion<DatosNuevaInvitacion>(onInvitar);

  function reiniciar() {
    setEmail("");
    setNombre("");
    setRol("editor");
    setErrorCorreo(undefined);
    invitar.setError(null);
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const correo = email.trim().toLowerCase();
    if (!correoValido(correo)) {
      setErrorCorreo("Escribe un correo válido, por ejemplo nombre@empresa.cl.");
      document.getElementById("invitar-correo")?.focus();
      return;
    }
    setErrorCorreo(undefined);
    const ok = await invitar.ejecutar({ email: correo, nombre: nombre.trim() || undefined, rol });
    if (ok) {
      toast.success(`Invitación enviada a ${correo}`);
      setAbierto(false);
      reiniciar();
    }
  }

  return (
    <Dialog
      open={abierto}
      onOpenChange={(siguiente) => {
        if (invitar.pendiente) return;
        setAbierto(siguiente);
        if (!siguiente) reiniciar();
      }}
    >
      <DialogTrigger asChild>{disparador}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Invitar persona</DialogTitle>
            <DialogDescription className="leading-relaxed">
              Le enviaremos un correo con un enlace para unirse a {empresa} en {productName}. El enlace vence en {diasVigencia} días.
            </DialogDescription>
          </DialogHeader>

          <Campo
            id="invitar-correo"
            etiqueta="Correo"
            error={errorCorreo}
            type="email"
            autoComplete="off"
            placeholder="nombre@empresa.cl"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />

          <Campo
            id="invitar-nombre"
            etiqueta="Nombre (opcional)"
            autoComplete="off"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={80}
          />

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Rol</legend>
            {ROLES.map((r) => (
              <label
                key={r}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-md border px-3 py-3 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                  rol === r ? "border-primary bg-primary/5" : "hover:bg-muted/60",
                )}
              >
                <input
                  type="radio"
                  name="invitar-rol"
                  value={r}
                  checked={rol === r}
                  onChange={() => setRol(r)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">{etiquetaRol[r]}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{descripcionRol[r]}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <MensajeError mensaje={invitar.error} />

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={invitar.pendiente}>
                Cancelar
              </Button>
            </DialogClose>
            <BotonAccion type="submit" className="h-8 w-full sm:w-auto" pendiente={invitar.pendiente} textoPendiente="Enviando…">
              Enviar invitación
            </BotonAccion>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
