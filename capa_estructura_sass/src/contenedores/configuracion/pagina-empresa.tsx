"use client";

/**
 * Contenedor de `/configuracion/empresa` (RF-38): nombre de la empresa y, solo para un administrador, sus datos de
 * facturación (RF-19: el núcleo responde 403 a los demás roles, así que ni se piden), si el pack declara plazos, los
 * días de aviso de vencimientos (#66 RF-72) y la carpeta de entrega (#67 RF-77, `GET carpeta` solo para un admin).
 */
import * as React from "react";
import { toast } from "sonner";
import { api, diasAvisoVencimiento, type EstadoCarpeta, type PerfilFacturacion, type Session } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { SeccionCarpeta } from "../../componentes/configuracion/seccion-carpeta";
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
    <div className="flex flex-col gap-6">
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
      <CarpetaAdmin />
    </div>
  );
}

const TITULO_CARPETA = "Carpeta de entrega";
/** Lo que dice la vuelta del proveedor en `?carpeta=` (respuesta RF-77 · P1) */
const CONECTADA = "La carpeta quedó conectada.";
const NO_CONECTADA = "No se pudo conectar la carpeta. Inténtalo de nuevo.";

/** La carpeta de entrega (#67 RF-77): carga su estado, avisa el resultado de la vuelta y conecta o desconecta */
function CarpetaAdmin() {
  const carga = useCarga<EstadoCarpeta>(() => api.folderConnection());
  const [actual, setActual] = React.useState<EstadoCarpeta | null>(null);
  const avisado = React.useRef(false);

  // la vuelta del proveedor trae `?carpeta=conectada|error`: se avisa una vez y se quita de la dirección
  React.useEffect(() => {
    if (avisado.current) return;
    avisado.current = true;
    const params = new URLSearchParams(window.location.search);
    const resultado = params.get("carpeta");
    if (resultado !== "conectada" && resultado !== "error") return;
    if (resultado === "conectada") toast.success(CONECTADA);
    else toast.error(NO_CONECTADA);
    params.delete("carpeta");
    const resto = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${resto ? `?${resto}` : ""}${window.location.hash}`);
  }, []);

  if (carga.estado.tipo === "cargando") return null;
  if (carga.estado.tipo === "error") {
    return (
      <TarjetaSeccion titulo={TITULO_CARPETA}>
        <ListaError mensaje={carga.estado.mensaje} onReintentar={carga.recargar} />
      </TarjetaSeccion>
    );
  }
  return (
    <SeccionCarpeta
      estado={actual ?? carga.estado.datos}
      onConectar={(proveedor, carpeta) => api.connectFolder({ proveedor, carpeta })}
      onDesconectar={async () => {
        const nuevo = await api.disconnectFolder();
        setActual(nuevo);
        return nuevo;
      }}
    />
  );
}
