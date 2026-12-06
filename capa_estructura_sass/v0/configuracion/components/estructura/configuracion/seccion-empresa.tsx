"use client";

import * as React from "react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import type { PerfilFacturacion } from "@/lib/tipos-estructura";
import { formatearRut, validarRut } from "@/lib/rut";
import { cn } from "@/lib/utils";
import {
  BotonAccion,
  Campo,
  MensajeError,
  TarjetaSeccion,
  claseSoloLectura,
  propsDeCampo,
  useAccion,
} from "./compartido";

export interface SeccionEmpresaProps {
  productName: string;
  puedeEditar: boolean;
  nombreEmpresa: string;
  facturacion: PerfilFacturacion;
  onGuardarNombre: (nombre: string) => Promise<void>;
  onGuardarFacturacion: (datos: PerfilFacturacion) => Promise<void>;
}

export function SeccionEmpresa(props: SeccionEmpresaProps) {
  return (
    <div className="flex flex-col gap-6">
      <BloqueNombre {...props} />
      <BloqueFacturacion {...props} />
    </div>
  );
}

function BloqueNombre({ productName, puedeEditar, nombreEmpresa, onGuardarNombre }: SeccionEmpresaProps) {
  const [nombre, setNombre] = React.useState(nombreEmpresa);
  const [errorCampo, setErrorCampo] = React.useState<string | null>(null);
  const guardar = useAccion(onGuardarNombre);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (limpio.length < 2) {
      setErrorCampo("Escribe el nombre con el que tu equipo reconoce a la empresa.");
      return;
    }
    setErrorCampo(null);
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
        <Campo id="empresa-nombre" etiqueta="Nombre de la empresa" error={errorCampo} className="sm:max-w-md">
          <Input
            {...propsDeCampo("empresa-nombre", errorCampo)}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            readOnly={!puedeEditar}
            className={cn(!puedeEditar && claseSoloLectura)}
            autoComplete="organization"
            maxLength={80}
          />
        </Campo>
      </TarjetaSeccion>
    </form>
  );
}

type Errores = Partial<Record<keyof PerfilFacturacion, string>>;

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validar(datos: PerfilFacturacion): Errores {
  const errores: Errores = {};
  if (!datos.razonSocial.trim()) errores.razonSocial = "Escribe la razón social tal como aparece en el SII.";
  const errorRut = validarRut(datos.rut);
  if (errorRut) errores.rut = errorRut;
  if (!datos.giro.trim()) errores.giro = "Escribe el giro registrado en el SII.";
  if (!datos.direccion.trim()) errores.direccion = "Escribe la calle y el número.";
  if (!datos.comuna.trim()) errores.comuna = "Escribe la comuna.";
  if (!CORREO.test(datos.correoFacturacion.trim())) {
    errores.correoFacturacion = "Escribe un correo válido, por ejemplo facturas@empresa.cl.";
  }
  return errores;
}

const CAMPOS: {
  clave: keyof PerfilFacturacion;
  etiqueta: string;
  autoComplete?: string;
  ayuda?: string;
  ancho?: boolean;
  tipo?: string;
}[] = [
  { clave: "razonSocial", etiqueta: "Razón social", autoComplete: "organization", ancho: true },
  { clave: "rut", etiqueta: "RUT", ayuda: "Formato 12.345.678-9." },
  { clave: "giro", etiqueta: "Giro" },
  { clave: "direccion", etiqueta: "Dirección", autoComplete: "street-address", ancho: true },
  { clave: "comuna", etiqueta: "Comuna", autoComplete: "address-level2" },
  {
    clave: "correoFacturacion",
    etiqueta: "Correo de facturación",
    autoComplete: "email",
    tipo: "email",
    ayuda: "Enviaremos aquí cada factura.",
  },
];

function BloqueFacturacion({ puedeEditar, facturacion, onGuardarFacturacion }: SeccionEmpresaProps) {
  const [datos, setDatos] = React.useState<PerfilFacturacion>(facturacion);
  const [errores, setErrores] = React.useState<Errores>({});
  const guardar = useAccion(onGuardarFacturacion);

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
    const limpios = Object.fromEntries(
      Object.entries(datos).map(([k, v]) => [k, v.trim()]),
    ) as unknown as PerfilFacturacion;
    if (await guardar.ejecutar(limpios)) toast.success("Datos de facturación guardados");
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo="Datos de facturación"
        descripcion="Los usamos para emitir tus facturas. Son obligatorios para contratar un plan."
        pie={
          puedeEditar ? (
            <>
              <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
              <BotonAccion type="submit" pendiente={guardar.pendiente} textoPendiente="Guardando…">
                Guardar datos
              </BotonAccion>
            </>
          ) : undefined
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {CAMPOS.map(({ clave, etiqueta, autoComplete, ayuda, ancho, tipo }) => {
            const id = `fact-${clave}`;
            return (
              <Campo
                key={clave}
                id={id}
                etiqueta={etiqueta}
                error={errores[clave]}
                ayuda={puedeEditar ? ayuda : undefined}
                className={cn(ancho && "sm:col-span-2")}
              >
                <Input
                  {...propsDeCampo(id, errores[clave], Boolean(ayuda && puedeEditar))}
                  type={tipo ?? "text"}
                  inputMode={clave === "rut" ? "text" : undefined}
                  autoComplete={autoComplete}
                  value={datos[clave]}
                  onChange={(e) => actualizar(clave, e.target.value)}
                  onBlur={
                    clave === "rut" && datos.rut
                      ? () => setErrores((e) => ({ ...e, rut: validarRut(datos.rut) ?? undefined }))
                      : undefined
                  }
                  readOnly={!puedeEditar}
                  placeholder={puedeEditar && clave === "rut" ? "12.345.678-9" : undefined}
                  className={cn(!puedeEditar && claseSoloLectura)}
                />
              </Campo>
            );
          })}
        </div>
      </TarjetaSeccion>
    </form>
  );
}
