import type {
  Aviso,
  Cobro,
  Cuenta,
  DatosInvitacion,
  EmpresaResumen,
  EntradaBitacora,
  EnvioAviso,
  Invitacion,
  Miembro,
  Operador,
  PasoBienvenida,
  PerfilFacturacion,
  Plan,
  PreferenciaAviso,
  ResumenPlataforma,
  SesionActiva,
} from "@/lib/tipos-estructura"

/** Todos los datos son ficticios. */

export const productNameDemo = "Pliego"

// ---------- Planes ----------

export const planes: Plan[] = [
  {
    id: "inicial-2024",
    nombre: "Inicial 2024",
    descripcion: "Plan anterior, ya no disponible para nuevas contrataciones.",
    precioMensual: "29000",
    limites: { trabajosMes: 50, miembros: 2 },
    visible: false,
    orden: 0,
  },
  {
    id: "basico",
    nombre: "Básico",
    descripcion: "Para empezar a trabajar tus documentos con un equipo pequeño.",
    precioMensual: "49000",
    limites: { trabajosMes: 100, miembros: 3 },
    visible: true,
    orden: 1,
  },
  {
    id: "equipo",
    nombre: "Equipo",
    descripcion: "Para equipos que generan documentos todas las semanas.",
    precioMensual: "129000",
    limites: { trabajosMes: 500, miembros: 10 },
    visible: true,
    orden: 2,
  },
  {
    id: "empresa",
    nombre: "Empresa",
    descripcion: "Límites ajustados al volumen de tu empresa.",
    precioMensual: "",
    limites: { trabajosMes: 5000, miembros: 50 },
    visible: true,
    orden: 3,
  },
]

const plan = (id: string): Plan => {
  const encontrado = planes.find((p) => p.id === id)
  if (!encontrado) throw new Error(`Plan de ejemplo no encontrado: ${id}`)
  return encontrado
}

// ---------- Cuentas ----------

export const cuentaPrueba: Cuenta = {
  estado: "prueba",
  plan: plan("basico"),
  pruebaDiasRestantes: 5,
  cancelarAlFinal: false,
  uso: { trabajosMes: 34, miembros: 2 },
  correoVerificado: true,
  franjas: [
    {
      tipo: "prueba",
      texto: "Te quedan 5 días de prueba.",
      accion: { etiqueta: "Ver planes", href: "/demo/plan/prueba" },
    },
  ],
}

export const cuentaActiva: Cuenta = {
  estado: "activa",
  plan: plan("equipo"),
  periodoFin: "2027-01-05",
  cancelarAlFinal: false,
  uso: { trabajosMes: 412, miembros: 6 },
  correoVerificado: true,
  franjas: [],
}

export const cuentaPagoPendiente: Cuenta = {
  estado: "pago_pendiente",
  plan: plan("equipo"),
  periodoFin: "2027-01-05",
  cancelarAlFinal: false,
  uso: { trabajosMes: 120, miembros: 10 },
  correoVerificado: true,
  franjas: [{ tipo: "pago_pendiente", texto: "No pudimos cobrar tu plan." }],
  ultimoErrorPago: "el banco emisor rechazó la tarjeta terminada en 4821",
}

export const cuentaSuspendida: Cuenta = {
  estado: "suspendida",
  motivoSuspension: "impago",
  plan: plan("basico"),
  periodoFin: "2026-11-20",
  cancelarAlFinal: false,
  uso: { trabajosMes: 100, miembros: 3 },
  correoVerificado: true,
  franjas: [{ tipo: "suspendida", texto: "Tu cuenta está suspendida." }],
  ultimoErrorPago: "la tarjeta registrada está vencida",
}

export const cuentaCancelacionPendiente: Cuenta = {
  estado: "activa",
  plan: plan("equipo"),
  periodoFin: "2026-12-28",
  cancelarAlFinal: true,
  uso: { trabajosMes: 88, miembros: 4 },
  correoVerificado: true,
  franjas: [],
}

// ---------- Facturación y cobros ----------

export const perfilFacturacion: PerfilFacturacion = {
  razonSocial: "Servicios Andinos SpA",
  rut: "76.123.456-7",
  giro: "Servicios de asesoría empresarial",
  direccion: "Av. Providencia 1234, oficina 502",
  comuna: "Providencia",
  correoFacturacion: "facturas@serviciosandinos.cl",
}

export const cobros: Cobro[] = [
  { id: "cob-6", fecha: "2026-12-05", periodo: "Diciembre 2026", monto: "129000", estado: "pendiente", tieneFactura: false },
  { id: "cob-5", fecha: "2026-11-05", periodo: "Noviembre 2026", monto: "129000", estado: "pagado", folio: "10482", tieneFactura: true },
  { id: "cob-4", fecha: "2026-10-05", periodo: "Octubre 2026", monto: "129000", estado: "pagado", folio: "10317", tieneFactura: true },
  { id: "cob-3", fecha: "2026-09-07", periodo: "Septiembre 2026", monto: "49000", estado: "pagado", folio: "10166", tieneFactura: true },
  { id: "cob-2", fecha: "2026-09-05", periodo: "Septiembre 2026", monto: "49000", estado: "rechazado", tieneFactura: false },
  { id: "cob-1", fecha: "2026-08-05", periodo: "Agosto 2026", monto: "49000", estado: "anulado", folio: "9988", tieneFactura: false },
]

export const instruccionesPagoManual = [
  "Transfiere $129.000 a la siguiente cuenta:",
  "Titular: Pliego Software SpA",
  "RUT: 77.654.321-K",
  "Banco: Banco de Ejemplo",
  "Cuenta corriente: 0012345678",
  "Correo: pagos@pliego.cl",
  "En el asunto de la transferencia indica el RUT de tu empresa (76.123.456-7).",
].join("\n")

// ---------- Escenarios de la demo de Plan ----------

export type EscenarioPlanId =
  | "prueba"
  | "activo"
  | "pago-pendiente"
  | "suspendido"
  | "cancelacion-pendiente"
  | "contratar-sin-datos"
  | "contratar-instrucciones"
  | "contratar-redirigir"
  | "historial-vacio"
  | "historial"
  | "cargando"
  | "error"

export interface EscenarioPlan {
  titulo: string
  descripcion: string
  cuenta: Cuenta
  cobros: Cobro[]
  perfilCompleto: boolean
  modoContratar: "redirigir" | "instrucciones"
  abrirContratar?: string
  estadoListas?: "cargando" | "error"
}

export const escenariosPlan: Record<EscenarioPlanId, EscenarioPlan> = {
  prueba: {
    titulo: "En prueba con 5 días",
    descripcion: "Cuenta en período de prueba. Elegir un plan abre el diálogo de contratación.",
    cuenta: cuentaPrueba,
    cobros: [],
    perfilCompleto: true,
    modoContratar: "redirigir",
  },
  activo: {
    titulo: "Plan activo",
    descripcion: "Uso de trabajos sobre el 80 %. Elegir Básico muestra el bloqueo por cantidad de personas.",
    cuenta: cuentaActiva,
    cobros,
    perfilCompleto: true,
    modoContratar: "redirigir",
  },
  "pago-pendiente": {
    titulo: "Pago pendiente con error",
    descripcion: "El último cobro falló y el equipo llegó al límite de personas.",
    cuenta: cuentaPagoPendiente,
    cobros,
    perfilCompleto: true,
    modoContratar: "redirigir",
  },
  suspendido: {
    titulo: "Cuenta suspendida",
    descripcion: "Suspendida por impago, con todos los límites usados.",
    cuenta: cuentaSuspendida,
    cobros: cobros.slice(3),
    perfilCompleto: true,
    modoContratar: "redirigir",
  },
  "cancelacion-pendiente": {
    titulo: "Con cancelación pendiente",
    descripcion: "El plan termina al final del período y se puede reanudar.",
    cuenta: cuentaCancelacionPendiente,
    cobros,
    perfilCompleto: true,
    modoContratar: "redirigir",
  },
  "contratar-sin-datos": {
    titulo: "Contratar sin datos de facturación",
    descripcion: "El diálogo pide completar los datos de la empresa antes de contratar.",
    cuenta: cuentaPrueba,
    cobros: [],
    perfilCompleto: false,
    modoContratar: "redirigir",
    abrirContratar: "equipo",
  },
  "contratar-instrucciones": {
    titulo: "Contratar con pago manual",
    descripcion: "El procesador devuelve instrucciones de pago en lugar de una página de pago.",
    cuenta: cuentaPrueba,
    cobros: [],
    perfilCompleto: true,
    modoContratar: "instrucciones",
    abrirContratar: "equipo",
  },
  "contratar-redirigir": {
    titulo: "Contratar con página de pago",
    descripcion: "Al continuar, la demo te lleva al aviso de vuelta del pago.",
    cuenta: cuentaPrueba,
    cobros: [],
    perfilCompleto: true,
    modoContratar: "redirigir",
    abrirContratar: "equipo",
  },
  "historial-vacio": {
    titulo: "Historial vacío",
    descripcion: "Cuenta sin cobros registrados.",
    cuenta: cuentaPrueba,
    cobros: [],
    perfilCompleto: true,
    modoContratar: "redirigir",
  },
  historial: {
    titulo: "Historial con cobros",
    descripcion: "Cobros en todos los estados, con y sin factura.",
    cuenta: cuentaActiva,
    cobros,
    perfilCompleto: true,
    modoContratar: "redirigir",
  },
  cargando: {
    titulo: "Cargando",
    descripcion: "Skeletons de todas las piezas mientras llegan los datos.",
    cuenta: cuentaActiva,
    cobros,
    perfilCompleto: true,
    modoContratar: "redirigir",
    estadoListas: "cargando",
  },
  error: {
    titulo: "Error al cargar las listas",
    descripcion: "Planes e historial no se pudieron cargar; se pueden reintentar.",
    cuenta: cuentaActiva,
    cobros,
    perfilCompleto: true,
    modoContratar: "redirigir",
    estadoListas: "error",
  },
}

// ---------- Datos de ejemplo de otros grupos ----------

export const miembros: Miembro[] = [
  { id: "m-1", nombre: "Camila Rojas Fuentes", email: "camila.rojas@serviciosandinos.cl", rol: "admin", ultimoIngreso: "2026-12-05T09:12:00-03:00", esTuCuenta: true },
  { id: "m-2", nombre: "Matías Soto Pizarro", email: "matias.soto@serviciosandinos.cl", rol: "editor", ultimoIngreso: "2026-12-04T17:40:00-03:00", esTuCuenta: false },
  { id: "m-3", nombre: "Javiera Muñoz Araya", email: "javiera.munoz@serviciosandinos.cl", rol: "editor", ultimoIngreso: "2026-11-28T11:05:00-03:00", esTuCuenta: false },
  { id: "m-4", nombre: "Diego Contreras Vera", email: "diego.contreras@serviciosandinos.cl", rol: "lector", esTuCuenta: false },
]

export const invitaciones: Invitacion[] = [
  { id: "inv-1", email: "fernanda.diaz@serviciosandinos.cl", rol: "editor", enviada: "2026-12-02", vence: "2026-12-09" },
]

export const sesionesActivas: SesionActiva[] = [
  { id: "s-1", dispositivo: "Chrome en macOS", ip: "190.98.12.45", ultimoUso: "2026-12-05T09:12:00-03:00", actual: true },
  { id: "s-2", dispositivo: "Safari en iPhone", ip: "181.43.210.7", ultimoUso: "2026-12-03T20:31:00-03:00", actual: false },
]

export const avisos: Aviso[] = [
  { id: "a-1", evento: "trabajo_listo", titulo: "Tu trabajo está listo", texto: "Se generaron 3 documentos a partir de los archivos que subiste.", fecha: "2026-12-05T08:50:00-03:00", leido: false },
  { id: "a-2", evento: "cobro_pagado", titulo: "Registramos tu pago", texto: "Pagaste $129.000 por noviembre de 2026.", fecha: "2026-11-05T10:02:00-03:00", leido: true, href: "/demo/plan/historial" },
]

export const preferenciasAviso: PreferenciaAviso[] = [
  { evento: "trabajo_listo", etiqueta: "Trabajo listo", descripcion: "Cuando terminamos de generar tus documentos.", correo: true, bloqueado: false },
  { evento: "cobro", etiqueta: "Cobros", descripcion: "Pagos registrados y cobros rechazados.", correo: true, bloqueado: true },
]

export const pasosBienvenida: PasoBienvenida[] = [
  { id: "empresa", titulo: "Datos de tu empresa", descripcion: "Razón social, RUT y giro para tus facturas.", hecho: true, omitible: false },
  { id: "equipo", titulo: "Invita a tu equipo", descripcion: "Suma a las personas que trabajarán contigo.", hecho: false, omitible: true },
  { id: "primer_trabajo", titulo: "Tu primer trabajo", descripcion: "Sube archivos y genera tus primeros documentos.", hecho: false, omitible: false },
  { id: "listo", titulo: "Listo", descripcion: "Ya puedes trabajar con tu equipo.", hecho: false, omitible: false },
]

export const datosInvitacion: DatosInvitacion = {
  empresa: "Servicios Andinos SpA",
  invitador: "Camila Rojas Fuentes",
  rol: "editor",
  email: "fernanda.diaz@serviciosandinos.cl",
}

export const empresasResumen: EmpresaResumen[] = [
  { id: "e-1", nombre: "Servicios Andinos SpA", plan: "Equipo", estado: "activa", trabajosMes: 412, limiteTrabajos: 500, miembros: 6, ultimoIngreso: "2026-12-05T09:12:00-03:00", alta: "2026-03-14" },
  { id: "e-2", nombre: "Comercial Los Aromos Ltda.", plan: "Básico", estado: "prueba", trabajosMes: 34, limiteTrabajos: 100, miembros: 2, ultimoIngreso: "2026-12-04T15:20:00-03:00", alta: "2026-11-30" },
  { id: "e-3", nombre: "Distribuidora Pehuén SpA", plan: "Básico", estado: "suspendida", trabajosMes: 100, limiteTrabajos: 100, miembros: 3, alta: "2026-05-02" },
]

export const resumenPlataforma: ResumenPlataforma = {
  porEstado: { prueba: 12, activa: 48, pago_pendiente: 3, suspendida: 5 },
  altas30: 9,
  ingresoMensual: "4870000",
  cobrosMes: "51",
}

export const bitacora: EntradaBitacora[] = [
  { id: "b-1", fecha: "2026-12-04T12:10:00-03:00", quien: "Rodrigo Álvarez", accion: "Suspendió cuenta", detalle: "Distribuidora Pehuén SpA", motivo: "Cobro sin pagar por más de 15 días" },
]

export const operadores: Operador[] = [
  { id: "o-1", nombre: "Rodrigo Álvarez", email: "rodrigo@pliego.cl", activo: true, creado: "2026-01-10" },
]

export const enviosAviso: EnvioAviso[] = [
  { id: "env-1", fecha: "2026-12-05T08:50:00-03:00", empresa: "Servicios Andinos SpA", evento: "trabajo_listo", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "env-2", fecha: "2026-12-05T08:51:00-03:00", empresa: "Comercial Los Aromos Ltda.", evento: "cobro", canal: "correo", estado: "fallido", intentos: 3, error: "El servidor de correo rechazó la dirección de destino." },
]
