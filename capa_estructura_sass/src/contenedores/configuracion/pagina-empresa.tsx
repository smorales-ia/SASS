"use client";

/**
 * Contenedor de `/configuracion/empresa` (RF-38): nombre de la empresa y, solo para un administrador, sus datos de
 * facturación (RF-19: el núcleo responde 403 a los demás roles, así que ni se piden) y, si el pack declara plazos, los
 * días de aviso de vencimientos (#66 RF-72).
 */
import * as React from "react";
import { api, diasAvisoVencimiento, type PerfilFacturacion, type Session } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { SeccionEmpresa } from "../../componentes/configuracion/seccion-empresa";

async function cargar() {
  const [sesion, pack] = await Promise.all([api.me(), api.pack()]);
  // #66 RF-72: los días de aviso solo existen si el pack declara plazos
  return { sesion, productName: pack.branding.productName, conPlazos: Boolean(pack.plazos) };
}

export function PaginaEmpresa() {
  const { estado, recargar } = useCarga(cargar);

  if (estado.tipo === "cargando") return <ListaCargando etiqueta="Cargando los datos de la empresa" filas={2} />;
  if (estado.tipo === "error") return <ListaError mensaje={estado.mensaje} onReintentar={recargar} />;
  const { sesion, productName, conPlazos } = estado.datos;
  return sesion.user.role === "admin" ? (
    <EmpresaAdmin sesion={sesion} productName={productName} conPlazos={conPlazos} />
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

function EmpresaAdmin({ sesion, productName, conPlazos }: PropsEmpresa & { conPlazos: boolean }) {
  const nombre = useNombreEmpresa(sesion);
  const facturacion = useCarga<PerfilFacturacion>(() => api.billingProfile());

  return (
    <SeccionEmpresa
      productName={productName}
      puedeEditar
      {...nombre}
      diasAviso={diasAvisoVencimiento(sesion.org.settings)}
      onGuardarDiasAviso={
        conPlazos
          ? async (dias) => {
              await api.updateSettings({ diasAvisoVencimiento: dias });
            }
          : undefined
      }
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
