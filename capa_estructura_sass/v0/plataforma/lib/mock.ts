import type {
  Cobro,
  Cuenta,
  EmpresaResumen,
  EntradaBitacora,
  EnvioAviso,
  EstadoCuenta,
  Miembro,
  Operador,
  PerfilFacturacion,
  Plan,
  ResumenPlataforma,
} from "@/lib/tipos-estructura"
import type {
  CobroPlataforma,
  DatosDetalleEmpresa,
  EntradaBitacoraPlataforma,
  OperadorActual,
  PagoPendiente,
  PruebaPorTerminar,
} from "@/lib/tipos-plataforma"

/* Datos ficticios para las páginas de demostración. */

export const nombreProductoDemo = "Folio"

/** Simula una llamada al servidor: espera 600 ms y, si `fallo` es verdadero, rechaza con `mensaje`. */
export function simularAccion(fallo = false, mensaje = "No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.") {
  return new Promise<void>((resolve, reject) => {
    setTimeout(() => (fallo ? reject(new Error(mensaje)) : resolve()), 600)
  })
}

export const operadorActual: OperadorActual = {
  id: "op_01",
  nombre: "Camila Rojas",
  email: "camila.rojas@ejemplo.cl",
}

export const planes: Plan[] = [
  {
    id: "plan_inicial",
    nombre: "Inicial",
    descripcion: "Para equipos pequeños que empiezan a ordenar sus documentos.",
    precioMensual: "49000",
    limites: { trabajosMes: 100, miembros: 3 },
    visible: true,
    orden: 1,
  },
  {
    id: "plan_equipo",
    nombre: "Equipo",
    descripcion: "Más trabajos al mes y espacio para todo el equipo.",
    precioMensual: "129000",
    limites: { trabajosMes: 500, miembros: 10 },
    visible: true,
    orden: 2,
  },
  {
    id: "plan_empresa",
    nombre: "Empresa",
    descripcion: "Límites a medida y facturación anual.",
    precioMensual: "",
    limites: { trabajosMes: 3000, miembros: 50 },
    visible: true,
    orden: 3,
  },
  {
    id: "plan_inicial_2024",
    nombre: "Inicial 2024",
    descripcion: "Plan anterior. Se mantiene para las empresas que lo tienen.",
    precioMensual: "39000",
    limites: { trabajosMes: 80, miembros: 3 },
    visible: false,
    orden: 4,
  },
]

const nombresEmpresas = [
  "Comercial Los Aromos SpA",
  "Distribuidora Pehuén Ltda.",
  "Servicios Andinos SpA",
  "Transportes Quillota Ltda.",
  "Importadora Austral SpA",
  "Gestión Cordillera SpA",
  "Inversiones Maitén Ltda.",
  "Logística Bío Bío SpA",
  "Asesorías Llanquihue Ltda.",
  "Comercializadora Atacama SpA",
  "Servicios Integrales Maule SpA",
  "Grupo Valle Central Ltda.",
  "Exportadora Los Ríos SpA",
  "Soluciones Patagonia SpA",
  "Agrícola Colchagua Ltda.",
  "Insumos del Norte SpA",
  "Administradora Costanera Ltda.",
  "Red Comercial Elqui SpA",
  "Operaciones Pacífico SpA",
  "Industrias Lircay Ltda.",
  "Servicios Chiloé SpA",
  "Comercial Tamarugal Ltda.",
  "Proveedora Aconcagua SpA",
  "Gestiones Ñuble SpA",
]

const estados: EstadoCuenta[] = ["activa", "prueba", "pago_pendiente", "suspendida", "activa", "activa", "prueba", "activa"]
const planesNombres = ["Equipo", "Inicial", "Inicial", "Inicial", "Empresa", "Equipo", "Inicial", "Inicial 2024"]

export const empresas: EmpresaResumen[] = nombresEmpresas.map((nombre, i) => {
  const plan = planesNombres[i % planesNombres.length]
  const limite = planes.find((p) => p.nombre === plan)?.limites.trabajosMes ?? 100
  const estado = estados[i % estados.length]
  const dia = String(28 - (i % 27)).padStart(2, "0")
  return {
    id: `emp_${String(i + 1).padStart(2, "0")}`,
    nombre,
    plan,
    estado,
    trabajosMes: estado === "suspendida" ? 0 : Math.min(limite, Math.round(limite * (((i * 37) % 100) / 100))),
    limiteTrabajos: limite,
    miembros: 1 + ((i * 3) % 9),
    ultimoIngreso: i % 9 === 5 ? undefined : `2026-12-0${(i % 5) + 1}T${String(9 + (i % 9)).padStart(2, "0")}:15:00-03:00`,
    alta: `2026-${String(1 + (i % 11)).padStart(2, "0")}-${dia}`,
  }
})

export const resumenPlataforma: ResumenPlataforma = {
  porEstado: { activa: 132, prueba: 27, pago_pendiente: 6, suspendida: 9 },
  altas30: 18,
  ingresoMensual: "11874000",
  cobrosMes: "9632000",
}

export const pruebasPorTerminar: PruebaPorTerminar[] = [
  { empresaId: "emp_02", empresa: "Distribuidora Pehuén Ltda.", plan: "Inicial", termina: "2026-12-07" },
  { empresaId: "emp_07", empresa: "Inversiones Maitén Ltda.", plan: "Inicial", termina: "2026-12-09" },
  { empresaId: "emp_10", empresa: "Comercializadora Atacama SpA", plan: "Inicial", termina: "2026-12-11" },
]

export const pagosPendientes: PagoPendiente[] = [
  { empresaId: "emp_03", empresa: "Servicios Andinos SpA", monto: "49000", desde: "2026-12-01", ultimoError: "Tarjeta rechazada por el banco emisor." },
  { empresaId: "emp_11", empresa: "Servicios Integrales Maule SpA", monto: "49000", desde: "2026-11-28" },
  { empresaId: "emp_19", empresa: "Operaciones Pacífico SpA", monto: "49000", desde: "2026-11-25", ultimoError: "Fondos insuficientes." },
]

export const cobros: CobroPlataforma[] = [
  { id: "cob_101", empresaId: "emp_01", empresa: "Comercial Los Aromos SpA", fecha: "2026-12-01", periodo: "2026-12", monto: "129000", estado: "pagado", folio: "10452", tieneFactura: true, manual: false },
  { id: "cob_102", empresaId: "emp_03", empresa: "Servicios Andinos SpA", fecha: "2026-12-01", periodo: "2026-12", monto: "49000", estado: "rechazado", tieneFactura: false, manual: false },
  { id: "cob_103", empresaId: "emp_05", empresa: "Importadora Austral SpA", fecha: "2026-12-02", periodo: "2026-12", monto: "890000", estado: "pagado", tieneFactura: false, manual: true },
  { id: "cob_104", empresaId: "emp_06", empresa: "Gestión Cordillera SpA", fecha: "2026-12-01", periodo: "2026-12", monto: "129000", estado: "pagado", tieneFactura: false, manual: false },
  { id: "cob_105", empresaId: "emp_11", empresa: "Servicios Integrales Maule SpA", fecha: "2026-11-28", periodo: "2026-12", monto: "49000", estado: "pendiente", tieneFactura: false, manual: false },
  { id: "cob_106", empresaId: "emp_09", empresa: "Asesorías Llanquihue Ltda.", fecha: "2026-11-30", periodo: "2026-11", monto: "49000", estado: "pagado", folio: "10431", tieneFactura: true, manual: true },
  { id: "cob_107", empresaId: "emp_13", empresa: "Exportadora Los Ríos SpA", fecha: "2026-11-15", periodo: "2026-11", monto: "890000", estado: "anulado", tieneFactura: false, manual: true },
  { id: "cob_108", empresaId: "emp_14", empresa: "Soluciones Patagonia SpA", fecha: "2026-11-01", periodo: "2026-11", monto: "129000", estado: "pagado", folio: "10398", tieneFactura: true, manual: false },
  { id: "cob_109", empresaId: "emp_16", empresa: "Insumos del Norte SpA", fecha: "2026-11-01", periodo: "2026-11", monto: "39000", estado: "pagado", folio: "10399", tieneFactura: true, manual: false },
  { id: "cob_110", empresaId: "emp_01", empresa: "Comercial Los Aromos SpA", fecha: "2026-11-01", periodo: "2026-11", monto: "129000", estado: "pagado", folio: "10388", tieneFactura: true, manual: false },
  { id: "cob_111", empresaId: "emp_17", empresa: "Administradora Costanera Ltda.", fecha: "2026-10-01", periodo: "2026-10", monto: "49000", estado: "pagado", tieneFactura: false, manual: true },
]

export const enviosAvisos: EnvioAviso[] = [
  { id: "env_01", fecha: "2026-12-05T09:12:00-03:00", empresa: "Servicios Andinos SpA", evento: "pago_rechazado", canal: "correo", estado: "fallido", intentos: 3, error: "El servidor de correo del destinatario rechazó el mensaje (buzón lleno)." },
  { id: "env_02", fecha: "2026-12-05T09:12:00-03:00", empresa: "Servicios Andinos SpA", evento: "pago_rechazado", canal: "app", estado: "leido", intentos: 1 },
  { id: "env_03", fecha: "2026-12-05T08:40:00-03:00", empresa: "Distribuidora Pehuén Ltda.", evento: "prueba_por_terminar", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "env_04", fecha: "2026-12-05T08:40:00-03:00", empresa: "Inversiones Maitén Ltda.", evento: "prueba_por_terminar", canal: "correo", estado: "pendiente", intentos: 0 },
  { id: "env_05", fecha: "2026-12-04T17:03:00-03:00", empresa: "Comercial Los Aromos SpA", evento: "trabajo_terminado", canal: "app", estado: "enviado", intentos: 1 },
  { id: "env_06", fecha: "2026-12-04T16:21:00-03:00", empresa: "Operaciones Pacífico SpA", evento: "pago_rechazado", canal: "correo", estado: "fallido", intentos: 2, error: "La dirección de correo no existe. Pide a la empresa que actualice su correo de facturación." },
  { id: "env_07", fecha: "2026-12-04T11:00:00-03:00", empresa: "Gestión Cordillera SpA", evento: "invitacion_miembro", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "env_08", fecha: "2026-12-03T10:45:00-03:00", empresa: "Transportes Quillota Ltda.", evento: "cuenta_suspendida", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "env_09", fecha: "2026-12-03T10:45:00-03:00", empresa: "Transportes Quillota Ltda.", evento: "cuenta_suspendida", canal: "app", estado: "leido", intentos: 1 },
]

export const etiquetasEvento: Record<string, string> = {
  pago_rechazado: "Pago rechazado",
  prueba_por_terminar: "Prueba por terminar",
  trabajo_terminado: "Trabajo terminado",
  invitacion_miembro: "Invitación a miembro",
  cuenta_suspendida: "Cuenta suspendida",
  cuota_cerca: "Cuota cerca del límite",
}

export const bitacoraPlataforma: EntradaBitacoraPlataforma[] = [
  { id: "bit_01", fecha: "2026-12-05T10:02:00-03:00", quien: "Camila Rojas", accion: "Extendió la prueba", detalle: "7 días más. Nuevo término: 14 dic 2026.", motivo: "Pidieron más tiempo para probar con todo el equipo.", empresa: "Distribuidora Pehuén Ltda." },
  { id: "bit_02", fecha: "2026-12-05T09:30:00-03:00", quien: "Matías Fuentes", accion: "Entró como soporte", detalle: "Modo solo lectura por 30 minutos.", motivo: "Revisar un trabajo que quedó detenido, según ticket 2231.", empresa: "Comercial Los Aromos SpA" },
  { id: "bit_03", fecha: "2026-12-04T18:12:00-03:00", quien: "Camila Rojas", accion: "Registró pago manual", detalle: "$890.000 por transferencia, período diciembre 2026.", motivo: "Transferencia recibida y conciliada.", empresa: "Importadora Austral SpA" },
  { id: "bit_04", fecha: "2026-12-03T10:44:00-03:00", quien: "Matías Fuentes", accion: "Suspendió la cuenta", detalle: "Motivo de suspensión: impago.", motivo: "Tres cobros rechazados y sin respuesta a los avisos.", empresa: "Transportes Quillota Ltda." },
  { id: "bit_05", fecha: "2026-12-02T15:20:00-03:00", quien: "Camila Rojas", accion: "Cambió el plan", detalle: "De Inicial a Equipo.", motivo: "La empresa lo pidió por correo.", empresa: "Gestión Cordillera SpA" },
  { id: "bit_06", fecha: "2026-12-01T09:05:00-03:00", quien: "Sistema", accion: "Sincronizó con el procesador de pagos", detalle: "38 suscripciones revisadas, sin diferencias." },
  { id: "bit_07", fecha: "2026-11-29T12:10:00-03:00", quien: "Camila Rojas", accion: "Invitó a un operador", detalle: "valentina.soto@ejemplo.cl" },
  { id: "bit_08", fecha: "2026-11-28T16:40:00-03:00", quien: "Matías Fuentes", accion: "Editó un plan", detalle: "Inicial 2024 ahora está oculto." },
]

export const operadores: Operador[] = [
  { id: "op_01", nombre: "Camila Rojas", email: "camila.rojas@ejemplo.cl", activo: true, creado: "2025-03-10" },
  { id: "op_02", nombre: "Matías Fuentes", email: "matias.fuentes@ejemplo.cl", activo: true, creado: "2025-06-22" },
  { id: "op_03", nombre: "Valentina Soto", email: "valentina.soto@ejemplo.cl", activo: true, creado: "2026-11-29" },
  { id: "op_04", nombre: "Ignacio Pérez", email: "ignacio.perez@ejemplo.cl", activo: false, creado: "2024-09-01" },
]

export const facturacionEjemplo: PerfilFacturacion = {
  razonSocial: "Comercial Los Aromos SpA",
  rut: "76.123.456-7",
  giro: "Comercialización de bienes y servicios",
  direccion: "Av. Providencia 1234, oficina 502",
  comuna: "Providencia",
  correoFacturacion: "facturacion@losaromos.cl",
}

const miembrosEjemplo: Miembro[] = [
  { id: "m_01", nombre: "Francisca Muñoz", email: "francisca.munoz@losaromos.cl", rol: "admin", ultimoIngreso: "2026-12-05T09:10:00-03:00", esTuCuenta: false },
  { id: "m_02", nombre: "Diego Contreras", email: "diego.contreras@losaromos.cl", rol: "editor", ultimoIngreso: "2026-12-04T17:45:00-03:00", esTuCuenta: false },
  { id: "m_03", nombre: "Josefa Araya", email: "josefa.araya@losaromos.cl", rol: "editor", ultimoIngreso: "2026-11-30T11:20:00-03:00", esTuCuenta: false },
  { id: "m_04", nombre: "Tomás Vergara", email: "tomas.vergara@losaromos.cl", rol: "lector", esTuCuenta: false },
]

/** Arma el detalle de una empresa a partir de su resumen. */
export function detalleEmpresaMock(id: string): DatosDetalleEmpresa | undefined {
  const empresa = empresas.find((e) => e.id === id)
  if (!empresa) return undefined
  const plan = planes.find((p) => p.nombre === empresa.plan) ?? planes[0]
  const dominio = empresa.nombre.toLowerCase().split(" ")[1]?.normalize("NFD").replace(/[^a-z]/g, "") || "empresa"

  const cuenta: Cuenta = {
    estado: empresa.estado,
    motivoSuspension: empresa.estado === "suspendida" ? "impago" : undefined,
    plan,
    pruebaDiasRestantes: empresa.estado === "prueba" ? 2 : undefined,
    periodoFin: empresa.estado === "prueba" ? "2026-12-07" : "2026-12-31",
    cancelarAlFinal: empresa.id === "emp_06",
    uso: { trabajosMes: empresa.trabajosMes, miembros: empresa.miembros },
    correoVerificado: true,
    franjas: [],
    ultimoErrorPago: empresa.estado === "pago_pendiente" || empresa.estado === "suspendida" ? "Tarjeta rechazada por el banco emisor." : undefined,
  }

  const cobrosEmpresa: Cobro[] = cobros
    .filter((c) => c.empresaId === id)
    .map(({ empresa: _e, empresaId: _id, manual: _m, ...c }) => c)

  const avisos = enviosAvisos.filter((a) => a.empresa === empresa.nombre)
  const bitacora: EntradaBitacora[] = bitacoraPlataforma
    .filter((b) => b.empresa === empresa.nombre)
    .map(({ empresa: _e, ...b }) => b)

  return {
    empresa,
    cuenta,
    facturacion:
      empresa.estado === "prueba"
        ? undefined
        : { ...facturacionEjemplo, razonSocial: empresa.nombre, correoFacturacion: `facturacion@${dominio}.cl` },
    miembros: miembrosEjemplo
      .slice(0, Math.min(empresa.miembros, miembrosEjemplo.length))
      .map((m) => ({ ...m, email: m.email.replace("losaromos", dominio) })),
    cobros: cobrosEmpresa,
    avisos,
    bitacora,
  }
}

export const claveTotpEjemplo = "JBSWY3DPEHPK3PXPJBSWY3DP"

export const codigosRespaldoEjemplo = [
  "k7m2-9qwd",
  "x4tp-hc8n",
  "r2vb-6jzs",
  "p9fe-3uly",
  "a5gk-w7xm",
  "n8cq-2dtr",
  "h3zj-v6pb",
  "e6sw-4nfk",
]

/** Código QR de ejemplo (otpauth ficticio). Usa currentColor para tomar el color del tema. */
export const qrSvgEjemplo =
  "<svg width=\"100%\" height=\"100%\" role=\"img\" aria-label=\"Código QR para configurar la app de autenticación\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 49 49\" shape-rendering=\"crispEdges\"><path fill=\"none\" d=\"M0 0h49v49H0z\"/><path stroke=\"currentColor\" d=\"M4 4.5h7m1 0h2m3 0h3m1 0h3m1 0h2m1 0h2m5 0h2m1 0h7M4 5.5h1m5 0h1m1 0h1m2 0h1m1 0h1m1 0h1m2 0h2m5 0h1m1 0h1m3 0h2m1 0h1m5 0h1M4 6.5h1m1 0h3m1 0h1m3 0h4m1 0h3m9 0h2m1 0h2m2 0h1m1 0h3m1 0h1M4 7.5h1m1 0h3m1 0h1m1 0h2m1 0h2m1 0h2m3 0h1m1 0h1m4 0h2m1 0h1m1 0h1m2 0h1m1 0h3m1 0h1M4 8.5h1m1 0h3m1 0h1m3 0h1m1 0h1m2 0h2m2 0h1m2 0h1m3 0h3m2 0h1m2 0h1m1 0h3m1 0h1M4 9.5h1m5 0h1m3 0h1m4 0h2m1 0h2m5 0h1m2 0h4m2 0h1m5 0h1M4 10.5h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7M12 11.5h1m1 0h2m4 0h5m2 0h2m1 0h1m2 0h2m1 0h1M4 12.5h1m1 0h2m1 0h3m2 0h1m3 0h1m2 0h3m1 0h1m1 0h2m4 0h1m1 0h1m2 0h1m2 0h1m1 0h2M6 13.5h3m3 0h1m4 0h3m2 0h3m2 0h1m1 0h1m2 0h1m1 0h2m2 0h2m1 0h3M4 14.5h1m2 0h1m2 0h5m1 0h1m1 0h5m1 0h5m4 0h2m1 0h1m3 0h2m2 0h1M5 15.5h1m7 0h1m1 0h1m2 0h1m3 0h1m6 0h1m4 0h1m2 0h1m1 0h1M4 16.5h3m2 0h2m1 0h4m1 0h1m1 0h1m1 0h1m2 0h1m1 0h1m1 0h6m1 0h3m3 0h4M4 17.5h1m1 0h1m4 0h1m4 0h3m3 0h1m1 0h1m1 0h3m1 0h1m2 0h1m2 0h1m5 0h1M4 18.5h1m3 0h1m1 0h3m5 0h4m1 0h2m1 0h2m1 0h1m3 0h1m2 0h4m1 0h1m1 0h1M5 19.5h2m2 0h1m3 0h2m2 0h1m1 0h2m4 0h3m1 0h3m2 0h2m4 0h2m1 0h1M4 20.5h2m1 0h1m1 0h4m1 0h2m1 0h1m1 0h2m4 0h1m4 0h1m4 0h1m1 0h1m2 0h1M5 21.5h3m4 0h2m1 0h1m1 0h4m2 0h1m1 0h1m1 0h1m1 0h3m1 0h1m2 0h2m1 0h1m1 0h1m1 0h1M5 22.5h2m2 0h7m1 0h2m1 0h1m1 0h3m1 0h1m4 0h4m4 0h4M5 23.5h4m2 0h1m2 0h1m4 0h7m1 0h1m3 0h1m1 0h2m1 0h1m2 0h1m1 0h4M6 24.5h1m2 0h4m6 0h1m4 0h1m4 0h1m7 0h2m1 0h4M4 25.5h3m1 0h1m2 0h2m1 0h1m3 0h2m3 0h3m1 0h1m1 0h2m1 0h3m1 0h3m4 0h2M5 26.5h1m4 0h3m1 0h1m3 0h4m5 0h3m2 0h1m1 0h1m1 0h2m2 0h2m1 0h1M4 27.5h1m1 0h4m1 0h6m1 0h1m3 0h1m4 0h1m1 0h2m3 0h1m2 0h2m1 0h1m2 0h2M4 28.5h2m2 0h3m2 0h2m1 0h2m1 0h4m1 0h1m1 0h1m1 0h1m1 0h1m1 0h2m2 0h2m1 0h2m1 0h1M5 29.5h4m3 0h4m1 0h1m1 0h5m4 0h2m1 0h2m1 0h9m1 0h1M5 30.5h3m2 0h1m1 0h3m1 0h1m1 0h3m1 0h5m3 0h1m2 0h1m1 0h1m3 0h1m1 0h1m1 0h1M7 31.5h1m3 0h1m1 0h3m1 0h1m1 0h2m1 0h5m3 0h1m1 0h1m1 0h1m3 0h1m1 0h2M4 32.5h2m1 0h1m1 0h4m1 0h1m4 0h2m2 0h4m1 0h4m2 0h2m3 0h3M5 33.5h1m1 0h3m4 0h1m1 0h1m3 0h5m1 0h1m2 0h1m3 0h1m2 0h2m1 0h1M4 34.5h1m4 0h3m1 0h2m1 0h1m3 0h4m5 0h2m3 0h1m1 0h1m4 0h1m1 0h1M7 35.5h1m1 0h1m2 0h1m1 0h2m1 0h1m1 0h1m2 0h2m2 0h2m1 0h1m1 0h3m1 0h2m2 0h1m1 0h3M5 36.5h1m1 0h4m2 0h2m1 0h1m2 0h2m3 0h1m3 0h1m1 0h2m1 0h1m1 0h6m1 0h2M12 37.5h1m1 0h3m1 0h1m1 0h2m3 0h1m1 0h4m2 0h2m1 0h1m3 0h1m2 0h2M4 38.5h7m1 0h3m1 0h2m4 0h2m3 0h3m2 0h2m1 0h2m1 0h1m1 0h1m2 0h1M4 39.5h1m5 0h1m1 0h1m4 0h3m1 0h1m6 0h1m2 0h1m3 0h2m3 0h3M4 40.5h1m1 0h3m1 0h1m2 0h2m2 0h1m1 0h2m2 0h1m1 0h1m2 0h1m1 0h1m3 0h1m1 0h5m1 0h3M4 41.5h1m1 0h3m1 0h1m1 0h2m2 0h2m1 0h3m1 0h1m2 0h1m1 0h1m1 0h4m1 0h3m1 0h2m1 0h3M4 42.5h1m1 0h3m1 0h1m1 0h2m2 0h2m3 0h1m1 0h3m3 0h1m4 0h2m3 0h1m2 0h1m1 0h1M4 43.5h1m5 0h1m2 0h3m1 0h2m1 0h2m2 0h2m1 0h1m3 0h2m1 0h3m1 0h1m1 0h1m2 0h1M4 44.5h7m1 0h3m3 0h2m4 0h3m2 0h1m4 0h6m2 0h2\"/></svg>\n"
