"use client";

/**
 * Contenedor de `/configuracion/empresa` (RF-38): nombre de la empresa y, solo para un administrador, sus datos de
 * facturación (RF-19: el núcleo responde 403 a los demás roles, así que ni se piden).
 */
import * as React from "react";
import { api, type PerfilFacturacion, type Session } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { SeccionEmpresa } from "../../componentes/configuracion/seccion-empresa";

async function cargar() {
  const [sesion, pack] = await Promise.all([api.me(), api.pack()]);
  return { sesion, productName: pack.branding.productName };
}

export function PaginaEmpresa() {
  const { estado, recargar } = useCarga(cargar);

  if (estado.tipo === "cargando") return <ListaCargando etiqueta="Cargando los datos de la empresa" filas={2} />;
  if (estado.tipo === "error") return <ListaError mensaje={estado.mensaje} onReintentar={recargar} />;
  const { sesion, productName } = estado.datos;
  return sesion.user.role === "admin" ? (
    <EmpresaAdmin sesion={sesion} productName={productName} />
  ) : (
    <EmpresaLectura sesion={sesion} productName={productName} />
  );
}

type PropsEmpresa = { sesion: Session; productName: string };

/** Nombre de la empresa con su guardado; el nombre guardado pasa a ser el de referencia. */
function useNombreEmpresa(sesion: Session) {
  const [nombreEmpresa, setNombreEmpresa] = React.useState(sesion.org.name);
  const onGuardarNombre = async (nombre: string) => {
    await api.updateSettings({ orgName: nombre });
    setNombreEmpresa(nombre);
  };
  return { nombreEmpresa, onGuardarNombre };
}

function EmpresaLectura({ sesion, productName }: PropsEmpresa) {
  const nombre = useNombreEmpresa(sesion);
  return <SeccionEmpresa productName={productName} puedeEditar={false} {...nombre} />;
}

function EmpresaAdmin({ sesion, productName }: PropsEmpresa) {
  const nombre = useNombreEmpresa(sesion);
  const facturacion = useCarga<PerfilFacturacion>(() => api.billingProfile());

  return (
    <SeccionEmpresa
      productName={productName}
      puedeEditar
      {...nombre}
      facturacion={facturacion.estado.tipo === "listo" ? facturacion.estado.datos : undefined}
      cargandoFacturacion={facturacion.estado.tipo === "cargando"}
      errorFacturacion={facturacion.estado.tipo === "error" ? facturacion.estado.mensaje : null}
      onReintentarFacturacion={facturacion.recargar}
      onGuardarFacturacion={async (datos) => {
        await api.saveBillingProfile(datos);
      }}
    />
  );
}
