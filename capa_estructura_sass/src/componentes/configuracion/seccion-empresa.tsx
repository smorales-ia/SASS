"use client";

import * as React from "react";
import { toast } from "sonner";

import {
  CARPETA_VIGILADA_SIN_GOOGLE,
  DIAS_AVISO_VENCIMIENTO_OMISION,
  ROTULOS_PERFIL_INTERNACIONAL,
  RUTA_CARPETA_VIGILADA,
  normalizarDiasAviso,
  type PerfilFacturacion,
} from "@capabase/core/client";
import { ListaCargando, ListaError } from "../../comun/estados-lista";
import { BotonAccion, Campo, MensajeError } from "../../comun/piezas";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { correoValido, useAccion } from "../../comun/use-accion";
import { formatearRut, validarRut } from "../../lib/rut";
import { cn } from "../../lib/utils";
import { Label } from "../../ui/label";
import { Switch } from "../../ui/switch";
import { AvisoSoloAdmin } from "./configuracion-marco";

export interface SeccionEmpresaProps {
  productName: string;
  /** Solo un administrador cambia el nombre y ve los datos de facturación (RF-19). */
  puedeEditar: boolean;
  nombreEmpresa: string;
  onGuardarNombre: (nombre: string) => Promise<void>;
  /** Datos de facturación ya cargados; sin ellos se muestra la carga o el error. */
  facturacion?: PerfilFacturacion;
  /**
   * El perfil de una empresa que paga en dólares (Lemon Squeezy, RF-44 · respuesta P2): pide `pais`, `nombreLegal`,
   * dirección y correo de facturación, sin RUT, giro, comuna ni razón social. Lo dice el núcleo (`internacional` del perfil).
   */
  internacional?: boolean;
  cargandoFacturacion?: boolean;
  errorFacturacion?: string | null;
  onReintentarFacturacion?: () => Promise<void>;
  /** Solo hace falta si `puedeEditar`: sin permiso no se muestra la tarjeta de facturación. */
  onGuardarFacturacion?: (datos: PerfilFacturacion) => Promise<void>;
  /** Días de aviso de vencimientos de la empresa (#66 RF-72), de mayor a menor. */
  diasAviso?: number[];
  /** Solo para un administrador con un pack que declara plazos (#66 RF-72): sin él no se muestra «Avisos de vencimiento». */
  onGuardarDiasAviso?: (dias: number[]) => Promise<void>;
}

const CLASE_SOLO_LECTURA = "read-only:bg-muted read-only:text-foreground read-only:shadow-none read-only:focus-visible:ring-0";

/** Empresa: su nombre y, para un administrador, los datos de facturación. */
export function SeccionEmpresa(props: SeccionEmpresaProps) {
  return (
    <div className="flex flex-col gap-6">
      {!props.puedeEditar ? <AvisoSoloAdmin /> : null}
      <BloqueNombre {...props} />
      {props.puedeEditar && props.onGuardarDiasAviso ? (
        <BloqueDiasAviso dias={props.diasAviso ?? [...DIAS_AVISO_VENCIMIENTO_OMISION]} onGuardar={props.onGuardarDiasAviso} />
      ) : null}
      {props.puedeEditar && props.onGuardarFacturacion ? <BloqueFacturacion {...props} onGuardarFacturacion={props.onGuardarFacturacion} /> : null}
    </div>
  );
}

function BloqueNombre({ productName, puedeEditar, nombreEmpresa, onGuardarNombre }: SeccionEmpresaProps) {
  const [nombre, setNombre] = React.useState(nombreEmpresa);
  const [errorCampo, setErrorCampo] = React.useState<string | undefined>();
  const guardar = useAccion<string>(onGuardarNombre);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (limpio.length < 2) {
      setErrorCampo("Escribe el nombre con el que tu equipo reconoce a la empresa.");
      return;
    }
    setErrorCampo(undefined);
    if (await guardar.ejecutar(limpio)) toast.success("Nombre de la empresa guardado");
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo="Empresa"
        descripcion={`Es el nombre que ven los miembros y las personas que invitas a ${productName}.`}
        pie={
          puedeEditar ? (
            <>
              <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
              <BotonAccion
                type="submit"
                className="w-full sm:w-auto"
                pendiente={guardar.pendiente}
                textoPendiente="Guardando…"
                disabled={nombre.trim() === nombreEmpresa.trim()}
              >
                Guardar
              </BotonAccion>
            </>
          ) : undefined
        }
      >
        <div className="sm:max-w-md">
          <Campo
            id="empresa-nombre"
            etiqueta="Nombre de la empresa"
            error={errorCampo}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            readOnly={!puedeEditar}
            className={cn(!puedeEditar && CLASE_SOLO_LECTURA)}
            autoComplete="organization"
            maxLength={80}
          />
        </div>
      </TarjetaSeccion>
    </form>
  );
}

/** «10, 3» → [10, 3]; `null` si no son de uno a cuatro enteros distintos entre 1 y 90 (la regla del núcleo) */
function leerDiasAviso(texto: string): number[] | null {
  const partes = texto.split(",").map((p) => p.trim());
  if (!partes.every((p) => /^\d{1,3}$/.test(p))) return null;
  return normalizarDiasAviso(partes.map(Number));
}

/** Avisos de vencimiento (#66 RF-72): cuántos días antes de cada vencimiento se avisa. Solo un administrador. */
function BloqueDiasAviso({ dias, onGuardar }: { dias: number[]; onGuardar: (dias: number[]) => Promise<void> }) {
  const [texto, setTexto] = React.useState(dias.join(", "));
  const [referencia, setReferencia] = React.useState(dias.join(", "));
  const [errorCampo, setErrorCampo] = React.useState<string | undefined>();
  const guardar = useAccion<number[]>(onGuardar);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const leidos = leerDiasAviso(texto);
    if (!leidos) {
      setErrorCampo("Escribe de uno a cuatro números entre 1 y 90, separados por coma.");
      return;
    }
    setErrorCampo(undefined);
    if (await guardar.ejecutar(leidos)) {
      setReferencia(leidos.join(", "));
      toast.success("Días de aviso guardados");
    }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo="Avisos de vencimiento"
        descripcion="Cuántos días antes de cada vencimiento avisamos al responsable de la operación."
        pie={
          <>
            <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
            <BotonAccion type="submit" className="w-full sm:w-auto" pendiente={guardar.pendiente} textoPendiente="Guardando…" disabled={texto.trim() === referencia}>
              Guardar
            </BotonAccion>
          </>
        }
      >
        <div className="sm:max-w-md">
          <Campo
            id="empresa-dias-aviso"
            etiqueta="Días de aviso"
            ayuda="Separados por coma, por ejemplo 7, 1."
            error={errorCampo}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              if (errorCampo) setErrorCampo(undefined);
            }}
            autoComplete="off"
            maxLength={20}
          />
        </div>
      </TarjetaSeccion>
    </form>
  );
}

/** El ajuste de la carpeta vigilada que se guarda (#67 RF-78) */
export interface AjusteCarpetaVigilada {
  activa: boolean;
  ruta: string;
}

export interface BloqueCarpetaVigiladaProps {
  /** El ajuste guardado de la empresa; sin él, apagada y en la carpeta de entrada por omisión. */
  ajuste?: AjusteCarpetaVigilada;
  /** Con Google Drive conectado no se puede activar (respuesta INT-1 · P3); si ya estaba activa, sí se puede apagar. */
  conGoogleDrive: boolean;
  onGuardar: (ajuste: AjusteCarpetaVigilada) => Promise<void>;
}

/** Carpeta vigilada (#67 RF-78): activarla o apagarla y elegir la carpeta de entrada. Solo un administrador. */
export function BloqueCarpetaVigilada({ ajuste, conGoogleDrive, onGuardar }: BloqueCarpetaVigiladaProps) {
  const [activa, setActiva] = React.useState(ajuste?.activa === true);
  const [ruta, setRuta] = React.useState(ajuste?.ruta || RUTA_CARPETA_VIGILADA);
  const [referencia, setReferencia] = React.useState<AjusteCarpetaVigilada>({ activa, ruta });
  const guardar = useAccion<AjusteCarpetaVigilada>(onGuardar);

  const sinCambios = activa === referencia.activa && ruta.trim() === referencia.ruta;

  async function enviar() {
    if (guardar.pendiente || sinCambios) return;
    const datos = { activa, ruta: ruta.trim() || RUTA_CARPETA_VIGILADA };
    if (await guardar.ejecutar(datos)) {
      setReferencia(datos);
      setRuta(datos.ruta);
      toast.success("Carpeta vigilada guardada");
    }
  }

  // Sin <form>: el interruptor de radix-ui dentro de un formulario suma un campo oculto que mide su tamaño; Enter en el
  // campo de la ruta guarda igual que el botón
  return (
    <TarjetaSeccion
      titulo="Carpeta vigilada"
      descripcion="Cada 15 minutos revisamos la carpeta de entrada y creamos o completamos borradores con los archivos que se pueden asociar. Nada se aprueba solo."
      pie={
        <>
          <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
          <BotonAccion
            type="button"
            className="w-full sm:w-auto"
            pendiente={guardar.pendiente}
            textoPendiente="Guardando…"
            disabled={sinCambios}
            onClick={() => void enviar()}
          >
            Guardar
          </BotonAccion>
        </>
      }
    >
      <div className="flex flex-col gap-5 sm:max-w-md">
        {conGoogleDrive ? <p className="text-sm text-muted-foreground">{CARPETA_VIGILADA_SIN_GOOGLE}</p> : null}
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="empresa-carpeta-vigilada" className="leading-relaxed">
            Revisar la carpeta de entrada
          </Label>
          <Switch
            id="empresa-carpeta-vigilada"
            checked={activa}
            disabled={guardar.pendiente || (conGoogleDrive && !activa)}
            onCheckedChange={setActiva}
          />
        </div>
        <Campo
          id="empresa-carpeta-entrada"
          etiqueta="Carpeta de entrada"
          ayuda="Ruta dentro de la carpeta de la empresa."
          value={ruta}
          onChange={(e) => setRuta(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            void enviar();
          }}
          autoComplete="off"
          maxLength={200}
        />
      </div>
    </TarjetaSeccion>
  );
}

type Errores = Partial<Record<keyof PerfilFacturacion, string>>;

/** Solo se revisa el formato de lo escrito: los datos son obligatorios para contratar, no para guardar (RF-19). */
function validar(datos: PerfilFacturacion): Errores {
  const errores: Errores = {};
  if ((datos.rut ?? "").trim()) {
    const errorRut = validarRut(datos.rut);
    if (errorRut) errores.rut = errorRut;
  }
  if ((datos.correoFacturacion ?? "").trim() && !correoValido(datos.correoFacturacion)) {
    errores.correoFacturacion = "Escribe un correo válido, por ejemplo facturas@empresa.cl.";
  }
  return errores;
}

type CampoFacturacion = { clave: keyof PerfilFacturacion; etiqueta: string; autoComplete?: string; ayuda?: string; ancho?: boolean; tipo?: string };

const CAMPOS: CampoFacturacion[] = [
  { clave: "razonSocial", etiqueta: "Razón social", autoComplete: "organization", ancho: true },
  { clave: "rut", etiqueta: "RUT", ayuda: "Formato 12.345.678-9." },
  { clave: "giro", etiqueta: "Giro" },
  { clave: "direccion", etiqueta: "Dirección", autoComplete: "street-address", ancho: true },
  { clave: "comuna", etiqueta: "Comuna", autoComplete: "address-level2" },
  { clave: "correoFacturacion", etiqueta: "Correo de facturación", autoComplete: "email", tipo: "email", ayuda: "Enviaremos aquí cada factura." },
];

/** Los datos de una empresa de fuera de Chile, que paga en dólares (RF-44 · respuesta P2): sin RUT, giro ni comuna */
const CAMPOS_INTERNACIONAL: CampoFacturacion[] = [
  { clave: "pais", etiqueta: ROTULOS_PERFIL_INTERNACIONAL.pais, autoComplete: "country-name" },
  { clave: "nombreLegal", etiqueta: ROTULOS_PERFIL_INTERNACIONAL.nombreLegal, autoComplete: "organization" },
  { clave: "direccion", etiqueta: "Dirección", autoComplete: "street-address", ancho: true },
  { clave: "correoFacturacion", etiqueta: "Correo de facturación", autoComplete: "email", tipo: "email", ancho: true },
];

function BloqueFacturacion({
  facturacion,
  internacional,
  cargandoFacturacion,
  errorFacturacion,
  onReintentarFacturacion,
  onGuardarFacturacion,
}: SeccionEmpresaProps & { onGuardarFacturacion: (datos: PerfilFacturacion) => Promise<void> }) {
  const titulo = "Datos de facturación";
  const descripcion = "Los usamos para emitir tus facturas. Son obligatorios para contratar un plan.";

  if (cargandoFacturacion || (!facturacion && !errorFacturacion)) {
    return (
      <TarjetaSeccion titulo={titulo} descripcion={descripcion}>
        <ListaCargando etiqueta="Cargando los datos de facturación" filas={2} />
      </TarjetaSeccion>
    );
  }
  if (!facturacion) {
    return (
      <TarjetaSeccion titulo={titulo} descripcion={descripcion}>
        <ListaError mensaje={errorFacturacion ?? ""} onReintentar={onReintentarFacturacion} />
      </TarjetaSeccion>
    );
  }
  return <FormFacturacion titulo={titulo} descripcion={descripcion} facturacion={facturacion} internacional={internacional === true} onGuardar={onGuardarFacturacion} />;
}

function FormFacturacion({
  titulo,
  descripcion,
  facturacion,
  internacional,
  onGuardar,
}: {
  titulo: string;
  descripcion: string;
  facturacion: PerfilFacturacion;
  internacional: boolean;
  onGuardar: (datos: PerfilFacturacion) => Promise<void>;
}) {
  // con el perfil internacional, `pais` y `nombreLegal` parten en «» si no estaban guardados
  const [datos, setDatos] = React.useState<PerfilFacturacion>(() =>
    internacional ? { ...facturacion, pais: facturacion.pais ?? "", nombreLegal: facturacion.nombreLegal ?? "" } : facturacion,
  );
  const [errores, setErrores] = React.useState<Errores>({});
  const guardar = useAccion<PerfilFacturacion>(onGuardar);
  const campos = internacional ? CAMPOS_INTERNACIONAL : CAMPOS;

  function actualizar(clave: keyof PerfilFacturacion, valor: string) {
    setDatos((d) => ({ ...d, [clave]: clave === "rut" ? formatearRut(valor) : valor }));
    if (errores[clave]) setErrores((e) => ({ ...e, [clave]: undefined }));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const siguientes = validar(datos);
    setErrores(siguientes);
    const primero = campos.find((c) => siguientes[c.clave]);
    if (primero) {
      document.getElementById(`fact-${primero.clave}`)?.focus();
      return;
    }
    const limpios = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, String(v).trim()])) as unknown as PerfilFacturacion;
    if (await guardar.ejecutar(limpios)) toast.success("Datos de facturación guardados");
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo={titulo}
        descripcion={descripcion}
        pie={
          <>
            <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
            <BotonAccion type="submit" className="w-full sm:w-auto" pendiente={guardar.pendiente} textoPendiente="Guardando…">
              Guardar datos
            </BotonAccion>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {campos.map(({ clave, etiqueta, autoComplete, ayuda, ancho, tipo }) => (
            <div key={clave} className={cn("min-w-0", ancho && "sm:col-span-2")}>
              <Campo
                id={`fact-${clave}`}
                etiqueta={etiqueta}
                error={errores[clave]}
                ayuda={ayuda}
                type={tipo ?? "text"}
                autoComplete={autoComplete}
                value={datos[clave] ?? ""}
                onChange={(e) => actualizar(clave, e.target.value)}
                onBlur={
                  clave === "rut" && datos.rut
                    ? () => setErrores((e) => ({ ...e, rut: validarRut(datos.rut) ?? undefined }))
                    : undefined
                }
                placeholder={clave === "rut" ? "12.345.678-9" : undefined}
              />
            </div>
          ))}
        </div>
      </TarjetaSeccion>
    </form>
  );
}
