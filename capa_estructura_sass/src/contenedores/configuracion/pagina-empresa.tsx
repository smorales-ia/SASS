"use client";

/**
 * Contenedor de `/configuracion/empresa` (RF-38): nombre de la empresa y, solo para un administrador, sus datos de
 * facturación (RF-19: el núcleo responde 403 a los demás roles, así que ni se piden), si el pack declara plazos, los
 * días de aviso de vencimientos (#66 RF-72), la carpeta de entrega (#67 RF-77, `GET carpeta` solo para un admin) y, si el
 * pack tiene una plantilla que se crea desde un documento, la carpeta vigilada (#67 RF-78).
 */
import * as React from "react";
import { toast } from "sonner";
import {
  ApiError,
  SIN_CONEXION,
  api,
  diasAvisoVencimiento,
  type EstadoCarpeta,
  type PerfilFacturacion,
  type RespuestaPerfilFacturacion,
  type Session,
} from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { SeccionCarpeta, TITULO_CARPETA } from "../../componentes/configuracion/seccion-carpeta";
import { BloqueCarpetaVigilada, SeccionEmpresa } from "../../componentes/configuracion/seccion-empresa";

async function cargar() {
  const [sesion, pack] = await Promise.all([api.me(), api.pack()]);
  // #66 RF-72: los días de aviso solo existen si el pack declara plazos; #67 RF-78: la carpeta vigilada, si alguna
  // plantilla se crea desde un documento (`intake`)
  return { sesion, productName: pack.branding.productName, conPlazos: Boolean(pack.plazos), conIntake: Boolean(pack.templates?.some((t) => t.intake)) };
}

export function PaginaEmpresa() {
  const { estado, recargar } = useCarga(cargar);

  if (estado.tipo === "cargando") return <ListaCargando etiqueta="Cargando los datos de la empresa" filas={2} />;
  if (estado.tipo === "error") return <ListaError mensaje={estado.mensaje} onReintentar={recargar} />;
  const { sesion, productName, conPlazos, conIntake } = estado.datos;
  return sesion.user.role === "admin" ? (
    <EmpresaAdmin sesion={sesion} productName={productName} conPlazos={conPlazos} conIntake={conIntake} />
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

function EmpresaAdmin({ sesion, productName, conPlazos, conIntake }: PropsEmpresa & { conPlazos: boolean; conIntake: boolean }) {
  const nombre = useNombreEmpresa(sesion);
  const facturacion = useCarga<RespuestaPerfilFacturacion>(() => api.billingProfile());
  // el núcleo marca el perfil internacional (Lemon Squeezy, RF-44 · respuesta P2); la marca no se vuelve a enviar al guardar
  const perfil = facturacion.estado.tipo === "listo" ? facturacion.estado.datos : undefined;
  const { internacional, ...datosFacturacion } = perfil ?? ({} as RespuestaPerfilFacturacion);
  // una sola carga del estado de la carpeta: la usan la carpeta de entrega y la vigilada (Google Drive no la activa)
  const carpeta = useCarga<EstadoCarpeta>(() => api.folderConnection());
  const ajusteVigilada = sesion.org.settings?.carpetaVigilada;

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
        facturacion={perfil ? (datosFacturacion as PerfilFacturacion) : undefined}
        internacional={internacional === true}
        cargandoFacturacion={facturacion.estado.tipo === "cargando"}
        errorFacturacion={facturacion.estado.tipo === "error" ? facturacion.estado.mensaje : null}
        onReintentarFacturacion={facturacion.recargar}
        onGuardarFacturacion={async (datos) => {
          try {
            await api.saveBillingProfile(datos);
          } catch (e) {
            // un corte de la llamada (`TypeError` de fetch) no muestra su texto técnico: el mensaje canónico del SDK
            throw e instanceof TypeError ? new ApiError(0, SIN_CONEXION) : e;
          }
        }}
      />
      <CarpetaAdmin carga={carpeta} />
      {conIntake && carpeta.estado.tipo !== "cargando" ? (
        <BloqueCarpetaVigilada
          ajuste={ajusteVigilada ? { activa: ajusteVigilada.activa, ruta: ajusteVigilada.ruta } : undefined}
          conGoogleDrive={carpeta.estado.tipo === "listo" && carpeta.estado.datos.proveedor === "google_drive"}
          onGuardar={async (ajuste) => {
            await api.updateSettings({ carpetaVigilada: ajuste });
          }}
        />
      ) : null}
    </div>
  );
}

/** Lo que dice la vuelta del proveedor en `?carpeta=` (respuesta RF-77 · P1) */
const CONECTADA = "La carpeta quedó conectada.";
const NO_CONECTADA = "No se pudo conectar la carpeta. Inténtalo de nuevo.";

/** La carpeta de entrega (#67 RF-77): muestra su estado ya cargado, avisa el resultado de la vuelta y conecta o desconecta */
function CarpetaAdmin({ carga }: { carga: ReturnType<typeof useCarga<EstadoCarpeta>> }) {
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
      estado={carga.estado.datos}
      onConectar={(proveedor, carpeta) => api.connectFolder({ proveedor, carpeta })}
      onDesconectar={async () => {
        const nuevo = await api.disconnectFolder();
        carga.actualizar(() => nuevo);
        return nuevo;
      }}
    />
  );
}
