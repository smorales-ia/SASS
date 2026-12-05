"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { AltaOperador } from "@/components/estructura/plataforma/alta-operador"
import { BitacoraPlataforma } from "@/components/estructura/plataforma/bitacora-plataforma"
import { ConsolaPlataforma } from "@/components/estructura/plataforma/consola-plataforma"
import { type AccionEmpresa, DetalleEmpresa } from "@/components/estructura/plataforma/detalle-empresa"
import { EntrarOperador } from "@/components/estructura/plataforma/entrar-operador"
import { ListaCobros } from "@/components/estructura/plataforma/lista-cobros"
import { ListaEmpresas } from "@/components/estructura/plataforma/lista-empresas"
import { ListaEnviosAvisos } from "@/components/estructura/plataforma/lista-envios-avisos"
import { ListaOperadores } from "@/components/estructura/plataforma/lista-operadores"
import { ListaPlanes } from "@/components/estructura/plataforma/lista-planes"
import { ResumenPlataforma } from "@/components/estructura/plataforma/resumen-plataforma"
import {
  bitacoraPlataforma,
  claveTotpEjemplo,
  cobros,
  codigosRespaldoEjemplo,
  detalleEmpresaMock,
  empresas,
  enviosAvisos,
  etiquetasEvento,
  nombreProductoDemo,
  operadorActual,
  operadores,
  pagosPendientes,
  planes,
  pruebasPorTerminar,
  qrSvgEjemplo,
  resumenPlataforma,
  simularAccion,
} from "@/lib/mock"
import type { SeccionPlataforma } from "@/lib/tipos-plataforma"

export type EstadoDemo = "normal" | "cargando" | "error" | "vacio"

export interface PropsDemo {
  estado?: EstadoDemo
  /** Si es verdadero, las acciones simuladas fallan para ver el mensaje de error. */
  fallo?: boolean
}

const base = "/demo/plataforma"
const rutas: Record<SeccionPlataforma, string> = {
  resumen: base,
  empresas: `${base}/empresas`,
  planes: `${base}/planes`,
  cobros: `${base}/cobros`,
  avisos: `${base}/avisos`,
  bitacora: `${base}/bitacora`,
  operadores: `${base}/operadores`,
}
const hrefEmpresa = (id: string) => `${base}/empresas/${id}`
const errorCarga = "El servidor no respondió a tiempo. Revisa tu conexión y vuelve a intentarlo."

function accion(fallo: boolean | undefined, ok?: string, mensaje?: string) {
  return async () => {
    await simularAccion(fallo, mensaje)
    if (ok) toast.success(ok)
  }
}

function Consola({ seccion, children }: { seccion?: SeccionPlataforma; children: React.ReactNode }) {
  const router = useRouter()
  return (
    <ConsolaPlataforma
      productName={nombreProductoDemo}
      seccionActiva={seccion}
      rutas={rutas}
      operador={operadorActual}
      onSalir={async () => {
        await simularAccion()
        router.push(`${base}/entrar`)
      }}
    >
      {children}
    </ConsolaPlataforma>
  )
}

function estadoLista(estado: EstadoDemo | undefined) {
  return {
    cargando: estado === "cargando",
    error: estado === "error" ? errorCarga : undefined,
    onReintentar: () => simularAccion(true, errorCarga),
  }
}

export function DemoEntrar({ paso = 1, fallo }: PropsDemo & { paso?: 1 | 2 }) {
  const router = useRouter()
  return (
    <EntrarOperador
      productName={nombreProductoDemo}
      pasoInicial={paso}
      emailInicial={paso === 2 ? operadorActual.email : ""}
      onEntrar={() => simularAccion(fallo, "El correo o la contraseña no coinciden. Revisa ambos e inténtalo de nuevo.")}
      onVerificar={async () => {
        await simularAccion(fallo, "El código no es válido o ya venció. Espera el siguiente código de tu app y vuelve a escribirlo.")
        router.push(base)
      }}
    />
  )
}

export function DemoAlta({ fallo, conCodigos }: PropsDemo & { conCodigos?: boolean }) {
  const [codigos, setCodigos] = React.useState<string[] | undefined>(conCodigos ? codigosRespaldoEjemplo : undefined)
  return (
    <AltaOperador
      productName={nombreProductoDemo}
      email="valentina.soto@ejemplo.cl"
      qrSvg={qrSvgEjemplo}
      claveSecreta={claveTotpEjemplo}
      codigosRespaldo={codigos}
      hrefContinuar={base}
      onConfirmar={async () => {
        await simularAccion(fallo, "El código no coincide con tu app de autenticación. Revisa que la hora de tu teléfono esté bien y escribe el código nuevo.")
        setCodigos(codigosRespaldoEjemplo)
      }}
    />
  )
}

export function DemoResumen({ estado }: PropsDemo) {
  const vacio = estado === "vacio"
  return (
    <Consola seccion="resumen">
      <ResumenPlataforma
        {...estadoLista(estado)}
        resumen={resumenPlataforma}
        pruebasPorTerminar={vacio ? [] : pruebasPorTerminar}
        pagosPendientes={vacio ? [] : pagosPendientes}
        hrefEmpresa={hrefEmpresa}
        hrefEmpresas={rutas.empresas}
        hrefCobros={rutas.cobros}
      />
    </Consola>
  )
}

export function DemoEmpresas({ estado }: PropsDemo) {
  return (
    <Consola seccion="empresas">
      <ListaEmpresas {...estadoLista(estado)} empresas={estado === "vacio" ? [] : empresas} planes={planes.map((p) => p.nombre)} hrefEmpresa={hrefEmpresa} />
    </Consola>
  )
}

export function DemoDetalleEmpresa({ id, accion: accionInicial, fallo }: PropsDemo & { id: string; accion?: AccionEmpresa }) {
  const datos = detalleEmpresaMock(id)
  if (!datos) {
    return (
      <Consola seccion="empresas">
        <p className="text-sm text-muted-foreground">No existe una empresa con ese identificador. Vuelve a la lista de empresas.</p>
      </Consola>
    )
  }
  const msg = "El procesador de pagos no respondió. Espera unos minutos y vuelve a intentarlo."
  return (
    <Consola seccion="empresas">
      <DetalleEmpresa
        datos={datos}
        planes={planes}
        etiquetasEvento={etiquetasEvento}
        hrefVolver={rutas.empresas}
        accionInicial={accionInicial}
        onSuspender={accion(fallo, "Cuenta suspendida.")}
        onReactivar={accion(fallo, "Cuenta reactivada.")}
        onCambiarPlan={accion(fallo, "Plan cambiado.")}
        onExtenderPrueba={accion(fallo, "Prueba extendida.")}
        onRegistrarPago={accion(fallo, "Pago registrado.")}
        onSincronizar={accion(fallo, "Sincronización terminada, sin diferencias.", msg)}
        onEntrarSoporte={accion(fallo, "Modo soporte activo por 30 minutos.")}
      />
    </Consola>
  )
}

export function DemoPlanes({ estado, fallo, dialogo }: PropsDemo & { dialogo?: "nuevo" | "editar" }) {
  return (
    <Consola seccion="planes">
      <ListaPlanes
        {...estadoLista(estado)}
        planes={estado === "vacio" ? [] : planes}
        dialogoInicial={dialogo === "nuevo" ? "nuevo" : dialogo === "editar" ? { editar: "plan_equipo" } : undefined}
        onGuardar={accion(fallo, "Plan guardado.", "Ya existe un plan con ese nombre. Usa otro nombre y vuelve a guardar.")}
      />
    </Consola>
  )
}

export function DemoCobros({ estado, fallo, dialogo }: PropsDemo & { dialogo?: "factura" | "anular" }) {
  return (
    <Consola seccion="cobros">
      <ListaCobros
        {...estadoLista(estado)}
        cobros={estado === "vacio" ? [] : cobros}
        hrefEmpresa={hrefEmpresa}
        dialogoInicial={dialogo ? { tipo: dialogo, cobroId: dialogo === "factura" ? "cob_103" : "cob_106" } : undefined}
        onRegistrarFactura={accion(fallo, "Factura registrada.", "Ese folio ya está asociado a otro cobro. Revisa el número y vuelve a intentarlo.")}
        onAnular={accion(fallo, "Cobro anulado.")}
      />
    </Consola>
  )
}

export function DemoAvisos({ estado, fallo }: PropsDemo) {
  return (
    <Consola seccion="avisos">
      <ListaEnviosAvisos
        {...estadoLista(estado)}
        envios={estado === "vacio" ? [] : enviosAvisos}
        etiquetasEvento={etiquetasEvento}
        onReintentarEnvio={() => simularAccion(fallo, "El reintento volvió a fallar. Revisa el correo de la empresa antes de intentarlo otra vez.")}
      />
    </Consola>
  )
}

export function DemoBitacora({ estado }: PropsDemo) {
  return (
    <Consola seccion="bitacora">
      <BitacoraPlataforma {...estadoLista(estado)} entradas={estado === "vacio" ? [] : bitacoraPlataforma} />
    </Consola>
  )
}

export function DemoOperadores({ estado, fallo, dialogo }: PropsDemo & { dialogo?: "invitar" | "desactivar" }) {
  return (
    <Consola seccion="operadores">
      <ListaOperadores
        {...estadoLista(estado)}
        operadores={estado === "vacio" ? [] : operadores}
        idActual={operadorActual.id}
        dialogoInicial={dialogo === "invitar" ? "invitar" : dialogo === "desactivar" ? { desactivar: "op_02" } : undefined}
        onInvitar={accion(fallo, "Invitación enviada.", "Ese correo ya pertenece a un operador. Usa otro correo.")}
        onDesactivar={accion(fallo, "Operador desactivado.")}
      />
    </Consola>
  )
}
