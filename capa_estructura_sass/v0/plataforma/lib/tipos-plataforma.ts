import type {
  Cobro,
  Cuenta,
  EmpresaResumen,
  EntradaBitacora,
  EnvioAviso,
  Miembro,
  PerfilFacturacion,
  Plan,
} from "@/lib/tipos-estructura"

/** Tipos propios de la consola de plataforma, construidos sobre lib/tipos-estructura.ts. */

export type SeccionPlataforma =
  | "resumen"
  | "empresas"
  | "planes"
  | "cobros"
  | "avisos"
  | "bitacora"
  | "operadores"

export interface OperadorActual {
  id: string
  nombre: string
  email: string
}

export interface CobroPlataforma extends Cobro {
  empresaId: string
  empresa: string
  /** Cobro registrado a mano por un operador; solo estos se pueden anular. */
  manual: boolean
}

export interface EntradaBitacoraPlataforma extends EntradaBitacora {
  empresa?: string
}

export interface PruebaPorTerminar {
  empresaId: string
  empresa: string
  plan: string
  termina: string
}

export interface PagoPendiente {
  empresaId: string
  empresa: string
  monto: string
  desde: string
  ultimoError?: string
}

export interface DatosDetalleEmpresa {
  empresa: EmpresaResumen
  cuenta: Cuenta
  facturacion?: PerfilFacturacion
  miembros: Miembro[]
  cobros: Cobro[]
  avisos: EnvioAviso[]
  bitacora: EntradaBitacora[]
}

export type MedioPago = "transferencia" | "deposito" | "otro"

export interface ConMotivo {
  motivo: string
}

export interface DatosCambiarPlan extends ConMotivo {
  planId: string
}

export interface DatosExtenderPrueba extends ConMotivo {
  dias: number
}

export interface DatosPagoManual extends ConMotivo {
  monto: string
  fecha: string
  medio: MedioPago
  periodo: string
}

export interface DatosPlan extends Omit<Plan, "id"> {
  id?: string
}

export interface DatosFactura {
  cobroId: string
  folio: string
  archivo: File
}

export interface DatosAnularCobro extends ConMotivo {
  cobroId: string
}

/** Estado de carga común a todas las listas. */
export interface EstadoLista {
  cargando?: boolean
  error?: string
  onReintentar?: () => Promise<void>
}
