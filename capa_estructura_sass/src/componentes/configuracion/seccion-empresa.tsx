"use client";

import * as React from "react";
import { toast } from "sonner";

import type { PerfilFacturacion } from "@capabase/core/client";
import { ListaCargando, ListaError } from "../../comun/estados-lista";
import { BotonAccion, Campo, MensajeError } from "../../comun/piezas";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { correoValido, useAccion } from "../../comun/use-accion";
import { formatearRut, validarRut } from "../../lib/rut";
import { cn } from "../../lib/utils";
import { AvisoSoloAdmin } from "./configuracion-marco";

export interface SeccionEmpresaProps {
  productName: string;
  /** Solo un administrador cambia el nombre y ve los datos de facturación (RF-19). */
  puedeEditar: boolean;
  nombreEmpresa: string;
  onGuardarNombre: (nombre: string) => Promise<void>;
  /** Datos de facturación ya cargados; sin ellos se muestra la carga o el error. */
  facturacion?: PerfilFacturacion;
  cargandoFacturacion?: boolean;
  errorFacturacion?: string | null;
  onReintentarFacturacion?: () => Promise<void>;
  /** Solo hace falta si `puedeEditar`: sin permiso no se muestra la tarjeta de facturación. */
  onGuardarFacturacion?: (datos: PerfilFacturacion) => Promise<void>;
}

const CLASE_SOLO_LECTURA = "read-only:bg-muted read-only:text-foreground read-only:shadow-none read-only:focus-visible:ring-0";

/** Empresa: su nombre y, para un administrador, los datos de facturación. */
export function SeccionEmpresa(props: SeccionEmpresaProps) {
  return (
    <div className="flex flex-col gap-6">
      {!props.puedeEditar ? <AvisoSoloAdmin /> : null}
      <BloqueNombre {...props} />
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

type Errores = Partial<Record<keyof PerfilFacturacion, string>>;

/** Solo se revisa el formato de lo escrito: los seis datos son obligatorios para contratar, no para guardar (RF-19). */
function validar(datos: PerfilFacturacion): Errores {
  const errores: Errores = {};
  if (datos.rut.trim()) {
    const errorRut = validarRut(datos.rut);
    if (errorRut) errores.rut = errorRut;
  }
  if (datos.correoFacturacion.trim() && !correoValido(datos.correoFacturacion)) {
    errores.correoFacturacion = "Escribe un correo válido, por ejemplo facturas@empresa.cl.";
  }
  return errores;
}

const CAMPOS: { clave: keyof PerfilFacturacion; etiqueta: string; autoComplete?: string; ayuda?: string; ancho?: boolean; tipo?: string }[] = [
  { clave: "razonSocial", etiqueta: "Razón social", autoComplete: "organization", ancho: true },
  { clave: "rut", etiqueta: "RUT", ayuda: "Formato 12.345.678-9." },
  { clave: "giro", etiqueta: "Giro" },
  { clave: "direccion", etiqueta: "Dirección", autoComplete: "street-address", ancho: true },
  { clave: "comuna", etiqueta: "Comuna", autoComplete: "address-level2" },
  { clave: "correoFacturacion", etiqueta: "Correo de facturación", autoComplete: "email", tipo: "email", ayuda: "Enviaremos aquí cada factura." },
];

function BloqueFacturacion({
  facturacion,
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
  return <FormFacturacion titulo={titulo} descripcion={descripcion} facturacion={facturacion} onGuardar={onGuardarFacturacion} />;
}

function FormFacturacion({
  titulo,
  descripcion,
  facturacion,
  onGuardar,
}: {
  titulo: string;
  descripcion: string;
  facturacion: PerfilFacturacion;
  onGuardar: (datos: PerfilFacturacion) => Promise<void>;
}) {
  const [datos, setDatos] = React.useState<PerfilFacturacion>(facturacion);
  const [errores, setErrores] = React.useState<Errores>({});
  const guardar = useAccion<PerfilFacturacion>(onGuardar);

  function actualizar(clave: keyof PerfilFacturacion, valor: string) {
    setDatos((d) => ({ ...d, [clave]: clave === "rut" ? formatearRut(valor) : valor }));
    if (errores[clave]) setErrores((e) => ({ ...e, [clave]: undefined }));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const siguientes = validar(datos);
    setErrores(siguientes);
    const primero = CAMPOS.find((c) => siguientes[c.clave]);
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
          {CAMPOS.map(({ clave, etiqueta, autoComplete, ayuda, ancho, tipo }) => (
            <div key={clave} className={cn("min-w-0", ancho && "sm:col-span-2")}>
              <Campo
                id={`fact-${clave}`}
                etiqueta={etiqueta}
                error={errores[clave]}
                ayuda={ayuda}
                type={tipo ?? "text"}
                autoComplete={autoComplete}
                value={datos[clave]}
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
