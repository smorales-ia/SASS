"use client";

/** Contenedor de `/configuracion/perfil` (RF-38): carga la sesión con el SDK del núcleo y guarda con él. */
import { api } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { SeccionPerfil } from "../../componentes/configuracion/seccion-perfil";

async function cargar() {
  const [sesion, pack] = await Promise.all([api.me(), api.pack()]);
  return { sesion, productName: pack.branding.productName };
}

export function PaginaPerfil() {
  const { estado, recargar, actualizar } = useCarga(cargar);

  if (estado.tipo === "cargando") return <ListaCargando etiqueta="Cargando tu perfil" filas={2} />;
  if (estado.tipo === "error") return <ListaError mensaje={estado.mensaje} onReintentar={recargar} />;

  const { sesion, productName } = estado.datos;
  const { user } = sesion;
  return (
    <SeccionPerfil
      productName={productName}
      nombre={user.name}
      email={user.email}
      // Sin el campo (personas que ya existían) el correo cuenta como confirmado.
      correoVerificado={user.correoVerificado !== false}
      onGuardarNombre={async (nombre) => {
        await api.updateProfile({ name: nombre });
        actualizar((d) => ({ ...d, sesion: { ...d.sesion, user: { ...d.sesion.user, name: nombre } } }));
      }}
      onReenviarConfirmacion={async () => {
        await api.resendVerification();
      }}
      onCambiarContrasena={async ({ actual, nueva }) => {
        await api.changePassword(actual, nueva);
      }}
    />
  );
}
