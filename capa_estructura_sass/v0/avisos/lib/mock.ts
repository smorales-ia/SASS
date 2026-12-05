import type {
  Aviso,
  Cobro,
  Cuenta,
  DatosInvitacion,
  EmpresaResumen,
  EntradaBitacora,
  EnvioAviso,
  Franja,
  Invitacion,
  Miembro,
  Operador,
  PasoBienvenida,
  PerfilFacturacion,
  Plan,
  PreferenciaAviso,
  ResumenPlataforma,
  SesionActiva,
} from "./tipos-estructura";
import { textoSoporte } from "./formato";

export const PRODUCTO_DEMO = "Documenta";
export const RETARDO_DEMO_MS = 600;

export function esperar(ms = RETARDO_DEMO_MS) {
  return new Promise<void>((resolver) => setTimeout(resolver, ms));
}

// ---------------------------------------------------------------------------
// Planes y cuenta
// ---------------------------------------------------------------------------

export const planes: Plan[] = [
  { id: "plan-basico", nombre: "Básico", descripcion: "Para empezar con pocos documentos al mes.", precioMensual: "19000", limites: { trabajosMes: 50, miembros: 3 }, visible: true, orden: 1 },
  { id: "plan-equipo", nombre: "Equipo", descripcion: "Para equipos que trabajan documentos todas las semanas.", precioMensual: "49000", limites: { trabajosMes: 200, miembros: 10 }, visible: true, orden: 2 },
  { id: "plan-empresa", nombre: "Empresa", descripcion: "Límites a medida y facturación anual.", precioMensual: "", limites: { trabajosMes: 2000, miembros: 100 }, visible: true, orden: 3 },
];

export const franjasDeEjemplo: Record<Franja["tipo"], Franja> = {
  prueba: {
    tipo: "prueba",
    texto: "Te quedan 9 días de prueba del plan Equipo. Elige un plan antes del 14 de diciembre para no perder el acceso.",
    accion: { etiqueta: "Elegir un plan", href: "/demo" },
  },
  correo_sin_verificar: {
    tipo: "correo_sin_verificar",
    texto: "Confirma tu correo para recibir avisos y poder recuperar tu contraseña. Te enviamos un enlace a valentina.munoz@ferreteriaelroble.cl.",
    accion: { etiqueta: "Reenviar enlace", href: "/demo" },
  },
  cuota: {
    tipo: "cuota",
    texto: "Usaste 180 de 200 trabajos de este mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de enero.",
    accion: { etiqueta: "Ver planes", href: "/demo" },
  },
  pago_pendiente: {
    tipo: "pago_pendiente",
    texto: "No pudimos cobrar tu tarjeta terminada en 4821 por fondos insuficientes. Actualiza tu medio de pago antes del 12 de diciembre para mantener el acceso.",
    accion: { etiqueta: "Actualizar medio de pago", href: "/demo" },
  },
  suspendida: {
    tipo: "suspendida",
    texto: "Tu cuenta está suspendida por un pago pendiente. Puedes ver tus documentos, pero no iniciar trabajos nuevos. Paga el saldo para reactivarla.",
    accion: { etiqueta: "Pagar saldo", href: "/demo" },
  },
  soporte: {
    tipo: "soporte",
    texto: textoSoporte("Andrés Castillo", "2026-12-05T18:30:00-03:00"),
  },
};

export const cuentaDeEjemplo: Cuenta = {
  estado: "prueba",
  plan: planes[1],
  pruebaDiasRestantes: 9,
  periodoFin: "2026-12-14T23:59:00-03:00",
  cancelarAlFinal: false,
  uso: { trabajosMes: 180, miembros: 4 },
  correoVerificado: false,
  franjas: [franjasDeEjemplo.prueba, franjasDeEjemplo.correo_sin_verificar],
};

// ---------------------------------------------------------------------------
// Equipo
// ---------------------------------------------------------------------------

export const miembros: Miembro[] = [
  { id: "m1", nombre: "Valentina Muñoz", email: "valentina.munoz@ferreteriaelroble.cl", rol: "admin", ultimoIngreso: "2026-12-05T09:12:00-03:00", esTuCuenta: true },
  { id: "m2", nombre: "Matías Fuentes", email: "matias.fuentes@ferreteriaelroble.cl", rol: "editor", ultimoIngreso: "2026-12-04T17:40:00-03:00", esTuCuenta: false },
  { id: "m3", nombre: "Camila Rojas", email: "camila.rojas@ferreteriaelroble.cl", rol: "editor", ultimoIngreso: "2026-12-05T08:03:00-03:00", esTuCuenta: false },
  { id: "m4", nombre: "Ignacio Pérez", email: "ignacio.perez@ferreteriaelroble.cl", rol: "lector", esTuCuenta: false },
];

export const invitaciones: Invitacion[] = [
  { id: "i1", email: "paula.soto@ferreteriaelroble.cl", rol: "editor", enviada: "2026-12-02T11:00:00-03:00", vence: "2026-12-09T11:00:00-03:00" },
  { id: "i2", email: "felipe.araya@ferreteriaelroble.cl", rol: "lector", enviada: "2026-12-04T15:20:00-03:00", vence: "2026-12-11T15:20:00-03:00" },
];

export const sesiones: SesionActiva[] = [
  { id: "s1", dispositivo: "Chrome en Windows", ip: "190.98.12.44", ultimoUso: "2026-12-05T09:12:00-03:00", actual: true },
  { id: "s2", dispositivo: "Safari en iPhone", ip: "181.43.220.7", ultimoUso: "2026-12-03T21:05:00-03:00", actual: false },
];

export const datosInvitacion: DatosInvitacion = {
  empresa: "Ferretería El Roble SpA",
  invitador: "Valentina Muñoz",
  rol: "editor",
  email: "paula.soto@ferreteriaelroble.cl",
};

export const pasosBienvenida: PasoBienvenida[] = [
  { id: "empresa", titulo: "Datos de la empresa", descripcion: "Nombre, RUT y giro de tu empresa.", hecho: true, omitible: false },
  { id: "equipo", titulo: "Invita a tu equipo", descripcion: "Suma a las personas que van a trabajar contigo.", hecho: false, omitible: true },
  { id: "primer_trabajo", titulo: "Tu primer trabajo", descripcion: "Sube un documento y genera tu primer resultado.", hecho: false, omitible: true },
  { id: "listo", titulo: "Listo", descripcion: "Revisa lo que configuraste.", hecho: false, omitible: false },
];

// ---------------------------------------------------------------------------
// Avisos
// ---------------------------------------------------------------------------

export const preferenciasAviso: PreferenciaAviso[] = [
  { evento: "trabajo_terminado", etiqueta: "Trabajo terminado", descripcion: "Cuando un trabajo que iniciaste está listo.", correo: true, bloqueado: false },
  { evento: "trabajo_fallido", etiqueta: "Trabajo con error", descripcion: "Cuando un trabajo no pudo terminar.", correo: true, bloqueado: false },
  { evento: "miembro_unido", etiqueta: "Nuevos miembros", descripcion: "Cuando alguien acepta una invitación.", correo: false, bloqueado: false },
  { evento: "cobro", etiqueta: "Cobros y pagos", descripcion: "Pagos recibidos, rechazados y facturas.", correo: true, bloqueado: true },
];

type PlantillaAviso = Omit<Aviso, "id" | "fecha" | "leido"> & { minutosAtras: number };

const plantillasAviso: PlantillaAviso[] = [
  { evento: "trabajo_terminado", titulo: "Trabajo terminado", texto: "«Resumen de documentos de noviembre» está listo para revisar.", href: "/demo/avisos/pagina", minutosAtras: 25 },
  { evento: "trabajo_fallido", titulo: "Un trabajo no pudo terminar", texto: "«Consolidado de planillas del tercer trimestre» se detuvo porque un archivo está dañado. Reemplaza el archivo y vuelve a ejecutarlo.", href: "/demo/avisos/pagina", minutosAtras: 130 },
  { evento: "miembro_unido", titulo: "Nuevo miembro en tu empresa", texto: "Camila Rojas aceptó tu invitación y se unió como editora.", minutosAtras: 310 },
  { evento: "cuota", titulo: "Llevas el 80 % de tus trabajos del mes", texto: "Usaste 160 de 200 trabajos. El contador se reinicia el 1 de enero.", minutosAtras: 60 * 26 },
  { evento: "archivos_leidos", titulo: "Archivos leídos", texto: "Se leyeron los 14 archivos que subió Matías Fuentes.", href: "/demo/avisos/pagina", minutosAtras: 60 * 30 },
  { evento: "cobro", titulo: "Pago recibido", texto: "Recibimos tu pago de $49.000 del período noviembre 2026. La factura ya está disponible.", minutosAtras: 60 * 52 },
  { evento: "invitacion_vencida", titulo: "Invitación vencida", texto: "La invitación para paula.soto@ferreteriaelroble.cl venció sin ser aceptada. Puedes enviarla de nuevo.", minutosAtras: 60 * 75 },
  { evento: "rol_cambiado", titulo: "Cambió tu rol", texto: "Ignacio Pérez cambió tu rol de lector a editor.", minutosAtras: 60 * 98 },
  { evento: "sesion_nueva", titulo: "Nuevo ingreso a tu cuenta", texto: "Ingresaste desde Chrome en Windows. Si no fuiste tú, cierra esa sesión y cambia tu contraseña.", minutosAtras: 60 * 140 },
  { evento: "trabajo_terminado", titulo: "Trabajo terminado", texto: "«Listado de proveedores actualizado» está listo para revisar.", href: "/demo/avisos/pagina", minutosAtras: 60 * 190 },
  { evento: "prueba", titulo: "Tu prueba termina en 14 días", texto: "Elige un plan antes del 14 de diciembre para no perder el acceso.", minutosAtras: 60 * 24 * 10 },
  { evento: "bienvenida", titulo: "Tu empresa quedó creada", texto: "Ya puedes subir documentos e invitar a tu equipo.", minutosAtras: 60 * 24 * 14 },
];

/**
 * Avisos con fechas relativas a `ahora`. Los `noLeidos` más recientes quedan sin leer.
 * Se generan en el servidor y se pasan como props, así la hidratación no cambia las fechas.
 */
export function avisosDeEjemplo(ahora: Date, cantidad = plantillasAviso.length, noLeidos = cantidad): Aviso[] {
  return plantillasAviso.slice(0, cantidad).map(({ minutosAtras, ...resto }, i) => ({
    ...resto,
    id: `aviso-${i + 1}`,
    fecha: new Date(ahora.getTime() - minutosAtras * 60000).toISOString(),
    leido: i >= noLeidos,
  }));
}

// ---------------------------------------------------------------------------
// Facturación
// ---------------------------------------------------------------------------

export const perfilFacturacion: PerfilFacturacion = {
  razonSocial: "Ferretería El Roble SpA",
  rut: "76.123.456-7",
  giro: "Venta al por menor de artículos de ferretería",
  direccion: "Av. Providencia 1234, oficina 502",
  comuna: "Providencia",
  correoFacturacion: "facturas@ferreteriaelroble.cl",
};

export const cobros: Cobro[] = [
  { id: "c4", fecha: "2026-12-01T08:00:00-03:00", periodo: "Diciembre 2026", monto: "49000", estado: "rechazado", tieneFactura: false },
  { id: "c3", fecha: "2026-11-01T08:00:00-03:00", periodo: "Noviembre 2026", monto: "49000", estado: "pagado", folio: "10482", tieneFactura: true },
  { id: "c2", fecha: "2026-10-01T08:00:00-03:00", periodo: "Octubre 2026", monto: "49000", estado: "pagado", folio: "10217", tieneFactura: true },
  { id: "c1", fecha: "2026-09-01T08:00:00-03:00", periodo: "Septiembre 2026", monto: "19000", estado: "anulado", tieneFactura: false },
];

// ---------------------------------------------------------------------------
// Operación de la plataforma
// ---------------------------------------------------------------------------

export const empresas: EmpresaResumen[] = [
  { id: "e1", nombre: "Ferretería El Roble SpA", plan: "Equipo", estado: "prueba", trabajosMes: 180, limiteTrabajos: 200, miembros: 4, ultimoIngreso: "2026-12-05T09:12:00-03:00", alta: "2026-11-21T10:00:00-03:00" },
  { id: "e2", nombre: "Transportes Cordillera Ltda.", plan: "Empresa", estado: "activa", trabajosMes: 812, limiteTrabajos: 2000, miembros: 23, ultimoIngreso: "2026-12-05T08:45:00-03:00", alta: "2025-03-14T10:00:00-03:00" },
  { id: "e3", nombre: "Comercial Los Aromos SpA", plan: "Básico", estado: "pago_pendiente", trabajosMes: 41, limiteTrabajos: 50, miembros: 2, ultimoIngreso: "2026-12-02T16:30:00-03:00", alta: "2026-06-02T10:00:00-03:00" },
  { id: "e4", nombre: "Distribuidora Austral SpA", plan: "Equipo", estado: "suspendida", trabajosMes: 0, limiteTrabajos: 200, miembros: 6, alta: "2025-11-08T10:00:00-03:00" },
];

export const resumenPlataforma: ResumenPlataforma = {
  porEstado: { prueba: 1, activa: 1, pago_pendiente: 1, suspendida: 1 },
  altas30: 1,
  ingresoMensual: "117000",
  cobrosMes: "4",
};

export const bitacora: EntradaBitacora[] = [
  { id: "b1", fecha: "2026-12-04T12:10:00-03:00", quien: "Andrés Castillo", accion: "Suspendió una cuenta", detalle: "Distribuidora Austral SpA", motivo: "Impago de dos períodos" },
  { id: "b2", fecha: "2026-12-03T10:02:00-03:00", quien: "Andrés Castillo", accion: "Inició sesión de soporte", detalle: "Comercial Los Aromos SpA", motivo: "Solicitud del administrador de la empresa" },
];

export const operadores: Operador[] = [
  { id: "o1", nombre: "Andrés Castillo", email: "andres.castillo@ejemplo.cl", activo: true, creado: "2025-01-10T10:00:00-03:00" },
  { id: "o2", nombre: "Francisca Vega", email: "francisca.vega@ejemplo.cl", activo: false, creado: "2025-04-22T10:00:00-03:00" },
];

export const enviosAviso: EnvioAviso[] = [
  { id: "env1", fecha: "2026-12-05T08:40:00-03:00", empresa: "Ferretería El Roble SpA", evento: "trabajo_terminado", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "env2", fecha: "2026-12-05T06:15:00-03:00", empresa: "Comercial Los Aromos SpA", evento: "cobro", canal: "correo", estado: "fallido", intentos: 3, error: "El servidor de correo del destinatario rechazó el mensaje." },
  { id: "env3", fecha: "2026-12-04T19:00:00-03:00", empresa: "Transportes Cordillera Ltda.", evento: "miembro_unido", canal: "app", estado: "leido", intentos: 1 },
];
