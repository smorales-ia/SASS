"use client";

/**
 * Operadores de la plataforma (RF-14, desde `v0/plataforma`): «(tú)» junto al operador de la sesión y sin «Desactivar»
 * en su fila (se compara el correo, S9), invitar por correo y desactivar a otro. Si el núcleo devuelve el enlace de la
 * invitación (solo con el proveedor de correo `consola`), se muestra con «Copiar enlace» (respuesta RF-41 · P4).
 */
import * as React from "react";
import { Link2, UserMinus, UserPlus } from "lucide-react";
import type { OperadorPlataforma } from "@capabase/core/client";

import { Alerta } from "../comun/alerta";
import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { correoValido } from "../comun/use-accion";
import { formatoFecha } from "../lib/formato";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { BotonCopiar, CampoConEtiqueta, EncabezadoSeccion } from "./comunes";
import { DialogoAccion } from "./dialogo-accion";
import { Insignia } from "./insignias";
import { type Columna, TablaResponsiva } from "./tabla-responsiva";

export interface ListaOperadoresProps {
  operadores: OperadorPlataforma[];
  /** Correo del operador de la sesión (`GET plataforma/me`). */
  emailActual?: string;
  onInvitar: (datos: { email: string }) => Promise<void>;
  onDesactivar: (id: string) => Promise<void>;
  /** Enlace de la última invitación, si el núcleo lo devolvió. */
  enlaceInvitacion?: string;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
}

const mismoCorreo = (a: string, b?: string) => !!b && a.trim().toLocaleLowerCase("es-CL") === b.trim().toLocaleLowerCase("es-CL");

export function ListaOperadores({ operadores, emailActual, onInvitar, onDesactivar, enlaceInvitacion, cargando, error, onReintentar }: ListaOperadoresProps) {
  const [invitar, setInvitar] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [desactivar, setDesactivar] = React.useState<OperadorPlataforma | null>(null);

  const columnas: Columna<OperadorPlataforma>[] = [
    {
      id: "nombre",
      encabezado: "Nombre",
      principal: true,
      celda: (o) => (
        <span className="flex flex-wrap items-center gap-2">
          {o.nombre || "Sin nombre"}
          {mismoCorreo(o.email, emailActual) ? <span className="text-xs font-normal text-muted-foreground">(tú)</span> : null}
        </span>
      ),
    },
    { id: "email", encabezado: "Correo", celda: (o) => <span className="break-all">{o.email}</span> },
    { id: "estado", encabezado: "Estado", celda: (o) => (o.activo ? <Insignia tono="exito">Activo</Insignia> : <Insignia>Desactivado</Insignia>) },
    { id: "creado", encabezado: "Creado", celda: (o) => formatoFecha(o.creado) },
  ];

  return (
    <>
      <EncabezadoSeccion
        titulo="Operadores"
        descripcion="Personas con acceso a esta consola. Cada una entra con contraseña y app de autenticación."
        acciones={
          <Button
            onClick={() => {
              setEmail("");
              setInvitar(true);
            }}
          >
            <UserPlus aria-hidden="true" />
            Invitar operador
          </Button>
        }
      />

      {enlaceInvitacion ? (
        <Alerta tono="info" icono={Link2} titulo="Enlace de la invitación">
          <div className="flex flex-col gap-2">
            <p>Compártelo con la persona invitada. Vence en 24 horas.</p>
            <code id="enlace-invitacion" className="rounded-md border bg-card px-3 py-2 font-mono text-xs break-all">
              {enlaceInvitacion}
            </code>
            <div>
              <BotonCopiar texto={enlaceInvitacion} etiqueta="Copiar enlace" describe="enlace-invitacion" />
            </div>
          </div>
        </Alerta>
      ) : null}

      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <ListaCargando etiqueta="Cargando operadores…" />
      ) : operadores.length === 0 ? (
        <ListaVacia titulo="No hay operadores" texto="Invita a la primera persona que operará la plataforma." />
      ) : (
        <TablaResponsiva
          etiqueta="Operadores"
          filas={operadores}
          columnas={columnas}
          clave={(o) => o.id}
          acciones={(o) =>
            !mismoCorreo(o.email, emailActual) && o.activo ? (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => setDesactivar(o)}
                aria-label={`Desactivar a ${o.nombre}`}
              >
                <UserMinus aria-hidden="true" />
                Desactivar
              </Button>
            ) : null
          }
        />
      )}

      <DialogoAccion
        idBase="invitar-op"
        abierto={invitar}
        onCambio={setInvitar}
        conMotivo={false}
        titulo="Invitar operador"
        descripcion="Le enviaremos un enlace para crear su cuenta. El enlace vence en 24 horas."
        textoBoton="Enviar invitación"
        textoPendiente="Enviando…"
        valido={correoValido(email)}
        onEnviar={() => onInvitar({ email: email.trim() })}
      >
        <CampoConEtiqueta id="invitar-op-email" etiqueta="Correo">
          <Input id="invitar-op-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
        </CampoConEtiqueta>
      </DialogoAccion>

      <DialogoAccion
        idBase="desactivar-op"
        abierto={!!desactivar}
        onCambio={(v) => {
          if (!v) setDesactivar(null);
        }}
        conMotivo={false}
        titulo={desactivar ? `Desactivar a ${desactivar.nombre}` : "Desactivar operador"}
        descripcion="Se cierran sus sesiones y ya no podrá entrar a la plataforma. Sus registros en la bitácora se conservan."
        textoBoton="Desactivar"
        textoPendiente="Desactivando…"
        destructivo
        onEnviar={async () => {
          if (desactivar) await onDesactivar(desactivar.id);
        }}
      />
    </>
  );
}
