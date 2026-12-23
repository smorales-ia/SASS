"use client";

import * as React from "react";
import Link from "next/link";
import { KeyRound, Loader2, MoreHorizontal, ShieldOff, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";

import type { Invitacion, Role } from "@capabase/core/client";
import { ConfirmarAccion } from "../../comun/confirmar-accion";
import { ListaError, ListaVacia } from "../../comun/estados-lista";
import { BotonAccion, MensajeError } from "../../comun/piezas";
import { etiquetaRol } from "../../comun/roles";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { mensajeDeError, useAccion } from "../../comun/use-accion";
import { formatoFecha } from "../../lib/formato";
import { cn } from "../../lib/utils";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { AvisoSoloAdmin } from "./configuracion-marco";
import { DialogoInvitar, type DatosNuevaInvitacion } from "./dialogo-invitar";

export interface Miembro {
  id: string;
  nombre: string;
  email: string;
  rol: Role;
  ultimoIngreso?: string;
  /** La fila de la persona de la sesión: lleva «Tú» y no se edita. */
  esTuCuenta: boolean;
  /** Si tiene el segundo factor activo (RF-51): un admin se lo puede quitar. */
  segundoFactor?: boolean;
}

export interface SeccionEquipoProps {
  productName: string;
  empresa: string;
  /** Solo un administrador invita, cambia roles, quita y gestiona invitaciones (RF-08). */
  puedeEditar: boolean;
  /** Personas que permite el plan; `null` sin plan o sin dato: no hay contador. */
  limite: number | null;
  miembros: Miembro[];
  invitaciones: Invitacion[];
  hrefCambiarPlan: string;
  /** Error al volver a pedir la lista tras una acción. */
  error?: string | null;
  onReintentar?: () => Promise<void>;
  onInvitar: (datos: DatosNuevaInvitacion) => Promise<void>;
  onCambiarRol: (miembroId: string, rol: Role) => Promise<void>;
  onEnviarRestablecer: (miembroId: string) => Promise<void>;
  onQuitar: (miembroId: string) => Promise<void>;
  /** Quita el segundo factor de otro miembro (RF-51); sin ella, el menú no lo ofrece. */
  onQuitarSegundoFactor?: (miembroId: string) => Promise<void>;
  onReenviarInvitacion: (invitacionId: string) => Promise<void>;
  onAnularInvitacion: (invitacionId: string) => Promise<void>;
}

const ROLES: Role[] = ["admin", "editor", "lector"];

function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Equipo: miembros con su rol, contador del plan, invitar y las invitaciones pendientes. */
export function SeccionEquipo(props: SeccionEquipoProps) {
  const { productName, empresa, puedeEditar, limite, miembros, invitaciones, hrefCambiarPlan, error, onReintentar } = props;
  const [errorLista, setErrorLista] = React.useState<string | null>(null);
  const usados = miembros.length + invitaciones.length;
  const limiteAlcanzado = limite !== null && usados >= limite;

  const contador =
    limite !== null ? (
      <div className="flex flex-col gap-2">
        <p className="text-sm">
          <span className="font-medium tabular-nums">
            {usados} de {limite}
          </span>{" "}
          personas de tu plan
          {invitaciones.length > 0 ? (
            <span className="text-muted-foreground">
              {" "}
              (incluye {invitaciones.length} {invitaciones.length === 1 ? "invitación pendiente" : "invitaciones pendientes"})
            </span>
          ) : null}
        </p>
        <div
          role="meter"
          aria-label="Personas usadas del plan"
          aria-valuemin={0}
          aria-valuemax={limite}
          aria-valuenow={usados}
          className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn("h-full rounded-full", limiteAlcanzado ? "bg-warning" : "bg-primary")}
            style={{ width: `${Math.min(100, (usados / Math.max(limite, 1)) * 100)}%` }}
          />
        </div>
      </div>
    ) : null;

  const accionInvitar = !puedeEditar ? null : limiteAlcanzado ? (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <Button disabled aria-describedby="equipo-limite">
        <UserPlus aria-hidden="true" />
        Tu plan permite {limite} personas
      </Button>
      <Link
        id="equipo-limite"
        href={hrefCambiarPlan}
        className="rounded-sm text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        Cambiar plan
      </Link>
    </div>
  ) : (
    <DialogoInvitar
      productName={productName}
      empresa={empresa}
      onInvitar={props.onInvitar}
      disparador={
        <Button>
          <UserPlus aria-hidden="true" />
          Invitar persona
        </Button>
      }
    />
  );

  return (
    <div className="flex flex-col gap-6">
      {!puedeEditar ? <AvisoSoloAdmin /> : null}
      <TarjetaSeccion
        titulo="Equipo"
        descripcion={contador ?? `Las personas de ${empresa} que pueden entrar a ${productName}.`}
        accionCabecera={accionInvitar}
      >
        {error ? (
          <ListaError mensaje={error} onReintentar={onReintentar} />
        ) : miembros.length === 0 ? (
          <ListaVacia titulo="Aún no hay miembros" texto="Invita a las personas de tu empresa para que trabajen con los mismos documentos." />
        ) : (
          <div className="flex flex-col gap-4">
            <MensajeError mensaje={errorLista} />
            <TablaMiembros {...props} onError={setErrorLista} />
          </div>
        )}
      </TarjetaSeccion>

      {!error ? <BloqueInvitaciones {...props} /> : null}
    </div>
  );
}

type PropsFilas = SeccionEquipoProps & { onError: (mensaje: string | null) => void };

function TablaMiembros(props: PropsFilas) {
  const { miembros } = props;
  const ingreso = (m: Miembro) => (m.ultimoIngreso ? formatoFecha(m.ultimoIngreso) : "Nunca ha ingresado");
  return (
    <>
      <table className="hidden w-full text-sm md:table" aria-label="Miembros de la empresa">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th scope="col" className="pb-3 font-medium">
              Nombre
            </th>
            <th scope="col" className="pb-3 font-medium">
              Rol
            </th>
            <th scope="col" className="pb-3 font-medium">
              Último ingreso
            </th>
            <th scope="col" className="pb-3 text-right font-medium">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {miembros.map((m) => (
            <tr key={m.id} className="border-b last:border-b-0">
              <td className="py-3 pr-4">
                <IdentidadMiembro miembro={m} />
              </td>
              <td className="py-3 pr-4">
                <ControlRol {...props} miembro={m} />
              </td>
              <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">{ingreso(m)}</td>
              <td className="py-3 text-right">
                <AccionesMiembro {...props} miembro={m} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="flex flex-col gap-3 md:hidden" aria-label="Miembros de la empresa">
        {miembros.map((m) => (
          <li key={m.id} className="flex flex-col gap-3 rounded-md border p-4">
            <div className="flex items-start justify-between gap-3">
              <IdentidadMiembro miembro={m} />
              <AccionesMiembro {...props} miembro={m} />
            </div>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Rol</dt>
              <dd className="min-w-0">
                <ControlRol {...props} miembro={m} />
              </dd>
              <dt className="text-muted-foreground">Último ingreso</dt>
              <dd>{ingreso(m)}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function IdentidadMiembro({ miembro }: { miembro: Miembro }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
      >
        {iniciales(miembro.nombre)}
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="flex flex-wrap items-center gap-2 font-medium">
          <span className="truncate">{miembro.nombre}</span>
          {miembro.esTuCuenta ? <Badge variant="secondary">Tú</Badge> : null}
        </span>
        <span className="truncate text-sm text-muted-foreground">{miembro.email}</span>
      </div>
    </div>
  );
}

function ControlRol({ miembro, puedeEditar, onCambiarRol, onError }: PropsFilas & { miembro: Miembro }) {
  const [rolPendiente, setRolPendiente] = React.useState<Role | null>(null);

  if (!puedeEditar || miembro.esTuCuenta) return <span>{etiquetaRol[miembro.rol]}</span>;

  async function cambiar(rol: Role) {
    if (rol === miembro.rol) return;
    setRolPendiente(rol);
    onError(null);
    try {
      await onCambiarRol(miembro.id, rol);
      toast.success(`${miembro.nombre} ahora es ${etiquetaRol[rol].toLowerCase()}`);
    } catch (e) {
      onError(mensajeDeError(e));
    } finally {
      setRolPendiente(null);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={rolPendiente ?? miembro.rol} onValueChange={(v) => void cambiar(v as Role)} disabled={rolPendiente !== null}>
        <SelectTrigger size="sm" className="w-36" aria-label={`Rol de ${miembro.nombre}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES.map((r) => (
            <SelectItem key={r} value={r}>
              {etiquetaRol[r]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {rolPendiente ? (
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          Guardando…
        </span>
      ) : null}
    </div>
  );
}

function AccionesMiembro({ miembro, puedeEditar, empresa, onEnviarRestablecer, onQuitar, onQuitarSegundoFactor, onError }: PropsFilas & { miembro: Miembro }) {
  const [confirmarQuitar, setConfirmarQuitar] = React.useState(false);
  const [confirmarFactor, setConfirmarFactor] = React.useState(false);
  const puedeQuitarFactor = Boolean(miembro.segundoFactor && onQuitarSegundoFactor);
  const [enviando, setEnviando] = React.useState(false);

  if (!puedeEditar || miembro.esTuCuenta) return null;

  async function enviarRestablecer() {
    setEnviando(true);
    onError(null);
    try {
      await onEnviarRestablecer(miembro.id);
      toast.success(`Enviamos el enlace a ${miembro.email}`);
    } catch (e) {
      onError(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={enviando}
            aria-label={enviando ? `Enviando enlace a ${miembro.nombre}…` : `Acciones para ${miembro.nombre}`}
          >
            {enviando ? <Loader2 className="animate-spin" aria-hidden="true" /> : <MoreHorizontal aria-hidden="true" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuItem onSelect={() => void enviarRestablecer()}>
            <KeyRound aria-hidden="true" />
            Enviar enlace para restablecer contraseña
          </DropdownMenuItem>
          {puedeQuitarFactor ? (
            <DropdownMenuItem onSelect={() => setConfirmarFactor(true)}>
              <ShieldOff aria-hidden="true" />
              Quitar segundo factor
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmarQuitar(true)}>
            <UserMinus aria-hidden="true" />
            Quitar de la empresa
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmarAccion
        abierto={confirmarQuitar}
        onAbiertoChange={setConfirmarQuitar}
        titulo={`Quitar a ${miembro.nombre}`}
        descripcion={`Dejará de tener acceso a ${empresa} de inmediato y se cerrarán sus sesiones. Los documentos y trabajos que creó se mantienen. Para que vuelva, tendrás que enviarle una nueva invitación.`}
        textoConfirmar="Quitar de la empresa"
        textoPendiente="Quitando…"
        onConfirmar={async () => {
          await onQuitar(miembro.id);
          toast.success(`${miembro.nombre} ya no es parte de la empresa`);
        }}
      />

      {onQuitarSegundoFactor ? (
        <ConfirmarAccion
          abierto={confirmarFactor}
          onAbiertoChange={setConfirmarFactor}
          titulo={`Quitar el segundo factor de ${miembro.nombre}`}
          descripcion="Se borrarán su app de autenticación vinculada y sus códigos de respaldo. Le avisaremos por correo."
          textoConfirmar="Quitar segundo factor"
          textoPendiente="Quitando…"
          onConfirmar={async () => {
            await onQuitarSegundoFactor(miembro.id);
            toast.success(`Quitamos el segundo factor de ${miembro.nombre}`);
          }}
        />
      ) : null}
    </>
  );
}

function BloqueInvitaciones(props: SeccionEquipoProps) {
  const { invitaciones, puedeEditar } = props;
  const [errorLista, setErrorLista] = React.useState<string | null>(null);

  return (
    <TarjetaSeccion titulo="Invitaciones pendientes" descripcion="Personas que recibieron un enlace y todavía no lo aceptan.">
      {invitaciones.length === 0 ? (
        <ListaVacia titulo="No hay invitaciones pendientes" texto="Cuando invites a alguien, aparecerá aquí hasta que acepte o venza el enlace." />
      ) : (
        <div className="flex flex-col gap-4">
          <MensajeError mensaje={errorLista} />
          <table className="hidden w-full text-sm md:table" aria-label="Invitaciones pendientes">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="pb-3 font-medium">
                  Correo
                </th>
                <th scope="col" className="pb-3 font-medium">
                  Rol
                </th>
                <th scope="col" className="pb-3 font-medium">
                  Vence
                </th>
                {puedeEditar ? (
                  <th scope="col" className="pb-3 text-right font-medium">
                    <span className="sr-only">Acciones</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {invitaciones.map((inv) => (
                <tr key={inv.id} className="border-b last:border-b-0">
                  <td className="max-w-0 py-3 pr-4">
                    <span className="block truncate font-medium">{inv.email}</span>
                  </td>
                  <td className="py-3 pr-4">{etiquetaRol[inv.rol]}</td>
                  <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">{formatoFecha(inv.vence)}</td>
                  {puedeEditar ? (
                    <td className="py-3">
                      <AccionesInvitacion {...props} invitacion={inv} onError={setErrorLista} />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col gap-3 md:hidden" aria-label="Invitaciones pendientes">
            {invitaciones.map((inv) => (
              <li key={inv.id} className="flex flex-col gap-3 rounded-md border p-4">
                <span className="truncate font-medium">{inv.email}</span>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">Rol</dt>
                  <dd>{etiquetaRol[inv.rol]}</dd>
                  <dt className="text-muted-foreground">Vence</dt>
                  <dd>{formatoFecha(inv.vence)}</dd>
                </dl>
                {puedeEditar ? <AccionesInvitacion {...props} invitacion={inv} onError={setErrorLista} /> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </TarjetaSeccion>
  );
}

function AccionesInvitacion({
  invitacion,
  onReenviarInvitacion,
  onAnularInvitacion,
  onError,
}: SeccionEquipoProps & { invitacion: Invitacion; onError: (m: string | null) => void }) {
  const reenviar = useAccion<string>(onReenviarInvitacion);

  React.useEffect(() => {
    if (reenviar.error) onError(reenviar.error);
  }, [reenviar.error, onError]);

  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      <BotonAccion
        variant="outline"
        size="sm"
        className="h-7 w-auto"
        pendiente={reenviar.pendiente}
        textoPendiente="Reenviando…"
        aria-label={reenviar.pendiente ? undefined : `Reenviar invitación a ${invitacion.email}`}
        onClick={async () => {
          onError(null);
          if (await reenviar.ejecutar(invitacion.id)) toast.success(`Reenviamos la invitación a ${invitacion.email}`);
        }}
      >
        Reenviar
      </BotonAccion>
      <ConfirmarAccion
        disparador={
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label={`Anular invitación a ${invitacion.email}`}>
            Anular
          </Button>
        }
        titulo="Anular invitación"
        descripcion={`El enlace enviado a ${invitacion.email} dejará de funcionar. Si más adelante quieres que se una, tendrás que enviar una nueva invitación.`}
        textoConfirmar="Anular invitación"
        textoPendiente="Anulando…"
        onConfirmar={async () => {
          await onAnularInvitacion(invitacion.id);
          toast.success("Invitación anulada");
        }}
      />
    </div>
  );
}
