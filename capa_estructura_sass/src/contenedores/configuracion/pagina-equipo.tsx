"use client";

/**
 * Contenedor de `/configuracion/equipo` (RF-38): miembros e invitaciones con el SDK del núcleo. El límite del contador
 * sale de `api.account().limites.miembros` y lo usado son los miembros más las invitaciones pendientes (RF-12). Las
 * acciones las valida el núcleo (`requireRole`): la pantalla solo las oculta a quien no es administrador. Un admin puede
 * quitar el segundo factor de otro miembro que lo tiene activo (RF-51).
 */
import * as React from "react";
import { api, type Equipo, type Role } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { mensajeDeError } from "../../comun/use-accion";
import { SeccionEquipo, type Miembro } from "../../componentes/configuracion/seccion-equipo";

const HREF_CAMBIAR_PLAN = "/configuracion/plan";

async function cargar() {
  const [sesion, pack, equipo, cuenta] = await Promise.all([
    api.me(),
    api.pack(),
    api.team(),
    // Sin la cuenta no hay contador; invitar sigue y el núcleo responde 402 si el plan no lo permite.
    api.account().catch(() => null),
  ]);
  return { sesion, productName: pack.branding.productName, equipo, limite: cuenta?.limites?.miembros ?? null };
}

export function PaginaEquipo() {
  const { estado, recargar, actualizar } = useCarga(cargar);
  const [errorRecarga, setErrorRecarga] = React.useState<string | null>(null);

  /** Tras una acción se vuelve a pedir solo el equipo; si falla, la lista muestra el error con «Reintentar». */
  const recargarEquipo = React.useCallback(async () => {
    try {
      const equipo = await api.team();
      setErrorRecarga(null);
      actualizar((d) => ({ ...d, equipo }));
    } catch (e) {
      setErrorRecarga(mensajeDeError(e));
    }
  }, [actualizar]);

  if (estado.tipo !== "listo") {
    return (
      <TarjetaSeccion titulo="Equipo">
        {estado.tipo === "cargando" ? (
          <ListaCargando etiqueta="Cargando miembros" />
        ) : (
          <ListaError mensaje={estado.mensaje} onReintentar={recargar} />
        )}
      </TarjetaSeccion>
    );
  }

  const { sesion, productName, equipo, limite } = estado.datos;
  const miembros: Miembro[] = equipo.miembros.map((u) => ({
    id: u.id,
    nombre: u.name,
    email: u.email,
    rol: u.role,
    ultimoIngreso: u.lastLoginAt,
    esTuCuenta: u.id === sesion.user.id,
    segundoFactor: Boolean(u.segundoFactor),
  }));

  const conRol = (e: Equipo, id: string, rol: Role): Equipo => ({
    ...e,
    miembros: e.miembros.map((u) => (u.id === id ? { ...u, role: rol } : u)),
  });

  return (
    <SeccionEquipo
      productName={productName}
      empresa={sesion.org.name}
      puedeEditar={sesion.user.role === "admin"}
      limite={limite}
      miembros={miembros}
      invitaciones={equipo.invitaciones}
      hrefCambiarPlan={HREF_CAMBIAR_PLAN}
      error={errorRecarga}
      onReintentar={recargarEquipo}
      onInvitar={async ({ email, nombre, rol }) => {
        await api.invite({ email, name: nombre, role: rol });
        void recargarEquipo();
      }}
      onCambiarRol={async (id, rol) => {
        await api.setRole(id, rol);
        actualizar((d) => ({ ...d, equipo: conRol(d.equipo, id, rol) }));
      }}
      onEnviarRestablecer={async (id) => {
        await api.sendResetLink(id);
      }}
      onQuitar={async (id) => {
        await api.removeMember(id);
        void recargarEquipo();
      }}
      onQuitarSegundoFactor={async (id) => {
        await api.removeMemberTotp(id);
        actualizar((d) => ({ ...d, equipo: { ...d.equipo, miembros: d.equipo.miembros.map((u) => (u.id === id ? { ...u, segundoFactor: false } : u)) } }));
      }}
      onReenviarInvitacion={async (id) => {
        await api.resendInvitation(id);
      }}
      onAnularInvitacion={async (id) => {
        await api.cancelInvitation(id);
        void recargarEquipo();
      }}
    />
  );
}
