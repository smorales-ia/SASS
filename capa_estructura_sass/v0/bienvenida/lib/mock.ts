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
} from "./tipos-estructura"

/* Datos ficticios para las páginas de demostración. */

export const productoDemo = "Redacta"
export const retardoDemo = 600

export function simularRetardo(ms: number = retardoDemo): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms))
}

export const empresaDemo = {
  nombre: "Comercial Los Aromos SpA",
  rut: "76.123.456-7",
}

/* ---------- Planes y cuenta ---------- */

export const planes: Plan[] = [
  {
    id: "basico",
    nombre: "Básico",
    descripcion: "Para equipos pequeños que están empezando.",
    precioMensual: "49000",
    limites: { trabajosMes: 100, miembros: 3 },
    visible: true,
    orden: 1,
  },
  {
    id: "equipo",
    nombre: "Equipo",
    descripcion: "Para equipos que trabajan con documentos todos los días.",
    precioMensual: "149000",
    limites: { trabajosMes: 500, miembros: 10 },
    visible: true,
    orden: 2,
  },
  {
    id: "empresa",
    nombre: "Empresa",
    descripcion: "Para empresas con varios equipos y mayor volumen.",
    precioMensual: "",
    limites: { trabajosMes: 5000, miembros: 50 },
    visible: true,
    orden: 3,
  },
]

export const cuentaDemo: Cuenta = {
  estado: "prueba",
  plan: planes[1],
  pruebaDiasRestantes: 9,
  periodoFin: "2026-05-21T23:59:00-04:00",
  cancelarAlFinal: false,
  uso: { trabajosMes: 42, miembros: 4 },
  correoVerificado: false,
  franjas: [
    {
      tipo: "prueba",
      texto: "Te quedan 9 días de prueba.",
      accion: { etiqueta: "Ver demostraciones", href: "/demo" },
    },
    {
      tipo: "correo_sin_verificar",
      texto: "Confirma tu correo para recibir avisos de la cuenta.",
    },
  ],
}

/* ---------- Miembros e invitaciones ---------- */

export const miembros: Miembro[] = [
  {
    id: "m1",
    nombre: "Valentina Muñoz",
    email: "valentina.munoz@losaromos.cl",
    rol: "admin",
    ultimoIngreso: "2026-05-12T09:14:00-04:00",
    esTuCuenta: true,
  },
  {
    id: "m2",
    nombre: "Diego Contreras",
    email: "diego.contreras@losaromos.cl",
    rol: "editor",
    ultimoIngreso: "2026-05-11T17:40:00-04:00",
    esTuCuenta: false,
  },
  {
    id: "m3",
    nombre: "Francisca Herrera",
    email: "francisca.herrera@losaromos.cl",
    rol: "lector",
    ultimoIngreso: "2026-05-06T11:02:00-04:00",
    esTuCuenta: false,
  },
  {
    id: "m4",
    nombre: "Joaquín Morales",
    email: "joaquin.morales@losaromos.cl",
    rol: "editor",
    esTuCuenta: false,
  },
]

export const invitaciones: Invitacion[] = [
  {
    id: "i1",
    email: "camila.rojas@losaromos.cl",
    rol: "editor",
    enviada: "2026-05-10T10:00:00-04:00",
    vence: "2026-05-17T10:00:00-04:00",
  },
  {
    id: "i2",
    email: "tomas.vargas@losaromos.cl",
    rol: "lector",
    enviada: "2026-05-08T15:30:00-04:00",
    vence: "2026-05-15T15:30:00-04:00",
  },
]

export const datosInvitacionDemo: DatosInvitacion = {
  empresa: empresaDemo.nombre,
  invitador: "Valentina Muñoz",
  rol: "editor",
  email: "camila.rojas@losaromos.cl",
}

/* ---------- Seguridad y avisos ---------- */

export const sesionesActivas: SesionActiva[] = [
  { id: "s1", dispositivo: "Chrome en macOS", ip: "190.98.12.44", ultimoUso: "2026-05-12T09:14:00-04:00", actual: true },
  { id: "s2", dispositivo: "Safari en iPhone", ip: "181.43.200.7", ultimoUso: "2026-05-11T21:03:00-04:00", actual: false },
  { id: "s3", dispositivo: "Edge en Windows", ip: "200.27.91.130", ultimoUso: "2026-05-02T08:45:00-04:00", actual: false },
]

export const avisos: Aviso[] = [
  {
    id: "a1",
    evento: "trabajo_listo",
    titulo: "Trabajo listo para revisar",
    texto: "El trabajo «Resumen de proveedores abril» terminó. Revísalo antes de usarlo.",
    fecha: "2026-05-12T08:50:00-04:00",
    leido: false,
    href: "/demo",
  },
  {
    id: "a2",
    evento: "invitacion_aceptada",
    titulo: "Diego Contreras se unió a la empresa",
    texto: "Aceptó la invitación como editor.",
    fecha: "2026-05-11T17:38:00-04:00",
    leido: true,
  },
  {
    id: "a3",
    evento: "prueba_por_terminar",
    titulo: "Tu prueba termina pronto",
    texto: "Quedan 9 días. Elige un plan para seguir trabajando sin interrupciones.",
    fecha: "2026-05-10T09:00:00-04:00",
    leido: true,
  },
]

export const preferenciasAviso: PreferenciaAviso[] = [
  { evento: "trabajo_listo", etiqueta: "Trabajos terminados", descripcion: "Cuando un trabajo queda listo para revisar.", correo: true, bloqueado: false },
  { evento: "invitacion_aceptada", etiqueta: "Nuevos miembros", descripcion: "Cuando alguien acepta una invitación.", correo: false, bloqueado: false },
  { evento: "cobro", etiqueta: "Cobros y facturas", descripcion: "Cuando se emite un cobro o falla un pago.", correo: true, bloqueado: true },
  { evento: "seguridad", etiqueta: "Seguridad de la cuenta", descripcion: "Ingresos desde dispositivos nuevos y cambios de contraseña.", correo: true, bloqueado: true },
]

/* ---------- Facturación ---------- */

export const perfilFacturacion: PerfilFacturacion = {
  razonSocial: empresaDemo.nombre,
  rut: empresaDemo.rut,
  giro: "Servicios de asesoría empresarial",
  direccion: "Av. Providencia 1234, oficina 501",
  comuna: "Providencia",
  correoFacturacion: "facturacion@losaromos.cl",
}

export const cobros: Cobro[] = [
  { id: "c4", fecha: "2026-05-01T00:00:00-04:00", periodo: "Mayo 2026", monto: "149000", estado: "pendiente", tieneFactura: false },
  { id: "c3", fecha: "2026-04-01T00:00:00-04:00", periodo: "Abril 2026", monto: "149000", estado: "pagado", folio: "10482", tieneFactura: true },
  { id: "c2", fecha: "2026-03-01T00:00:00-03:00", periodo: "Marzo 2026", monto: "149000", estado: "rechazado", tieneFactura: false },
  { id: "c1", fecha: "2026-02-01T00:00:00-03:00", periodo: "Febrero 2026", monto: "49000", estado: "pagado", folio: "10211", tieneFactura: true },
]

/* ---------- Bienvenida ---------- */

type IdPaso = PasoBienvenida["id"]

const basePasos: Omit<PasoBienvenida, "hecho">[] = [
  { id: "empresa", titulo: "Confirma tu empresa", descripcion: "Revisa el nombre con el que vas a trabajar.", omitible: false },
  { id: "equipo", titulo: "Invita a tu equipo", descripcion: "Suma a las personas que van a trabajar contigo.", omitible: true },
  { id: "primer_trabajo", titulo: "Haz una primera prueba", descripcion: "Prueba con un documento de muestra o con tus propios archivos.", omitible: true },
  { id: "listo", titulo: "Todo listo", descripcion: "Esto es lo que dejaste configurado.", omitible: false },
]

export function crearPasosBienvenida(hechos: Partial<Record<IdPaso, boolean>> = {}): PasoBienvenida[] {
  return basePasos.map((paso) => ({ ...paso, hecho: hechos[paso.id] ?? false }))
}

export const pasosBienvenidaNuevos = crearPasosBienvenida()
export const pasosBienvenidaAMedias = crearPasosBienvenida({ empresa: true })
export const pasosBienvenidaCompletos = crearPasosBienvenida({
  empresa: true,
  equipo: true,
  primer_trabajo: true,
  listo: true,
})

export const invitacionesConFallo = [
  { email: "camila.rojas@losaromos.cl", rol: "editor" as const },
  { email: "tomas.vargas@dominio-inexistente.cl", rol: "lector" as const },
  { email: "ignacia.pino@losaromos.cl", rol: "admin" as const },
]
export const dominioQueFalla = "dominio-inexistente.cl"

/* ---------- Plataforma (operadores) ---------- */

export const empresas: EmpresaResumen[] = [
  { id: "e1", nombre: empresaDemo.nombre, plan: "Equipo", estado: "prueba", trabajosMes: 42, limiteTrabajos: 500, miembros: 4, ultimoIngreso: "2026-05-12T09:14:00-04:00", alta: "2026-04-28T10:00:00-04:00" },
  { id: "e2", nombre: "Transportes Cordillera Ltda.", plan: "Básico", estado: "activa", trabajosMes: 88, limiteTrabajos: 100, miembros: 3, ultimoIngreso: "2026-05-11T16:20:00-04:00", alta: "2025-11-03T09:00:00-03:00" },
  { id: "e3", nombre: "Distribuidora Pehuén SpA", plan: "Empresa", estado: "activa", trabajosMes: 1290, limiteTrabajos: 5000, miembros: 27, ultimoIngreso: "2026-05-12T08:02:00-04:00", alta: "2025-06-15T12:00:00-04:00" },
  { id: "e4", nombre: "Servicios Integrales Maule SpA", plan: "Equipo", estado: "pago_pendiente", trabajosMes: 210, limiteTrabajos: 500, miembros: 8, ultimoIngreso: "2026-05-09T13:45:00-04:00", alta: "2025-09-20T10:30:00-03:00" },
  { id: "e5", nombre: "Comercializadora Austral Ltda.", plan: "Básico", estado: "suspendida", trabajosMes: 0, limiteTrabajos: 100, miembros: 2, alta: "2026-03-02T11:00:00-03:00" },
]

export const resumenPlataforma: ResumenPlataforma = {
  porEstado: { prueba: 1, activa: 2, pago_pendiente: 1, suspendida: 1 },
  altas30: 1,
  ingresoMensual: "1198000",
  cobrosMes: "4",
}

export const bitacora: EntradaBitacora[] = [
  { id: "b3", fecha: "2026-05-12T10:05:00-04:00", quien: "Rodrigo Saavedra", accion: "Extendió la prueba", detalle: `${empresaDemo.nombre}: 7 días más`, motivo: "Solicitud del cliente por correo" },
  { id: "b2", fecha: "2026-05-10T18:22:00-04:00", quien: "Sistema", accion: "Suspendió la cuenta", detalle: "Comercializadora Austral Ltda.", motivo: "Fin de la prueba sin plan elegido" },
  { id: "b1", fecha: "2026-05-08T09:40:00-04:00", quien: "Paula Cárdenas", accion: "Cambió el plan", detalle: "Distribuidora Pehuén SpA: Equipo → Empresa" },
]

export const operadores: Operador[] = [
  { id: "o1", nombre: "Rodrigo Saavedra", email: "rodrigo.saavedra@operaciones.cl", activo: true, creado: "2025-05-02T09:00:00-04:00" },
  { id: "o2", nombre: "Paula Cárdenas", email: "paula.cardenas@operaciones.cl", activo: true, creado: "2025-08-19T09:00:00-04:00" },
  { id: "o3", nombre: "Felipe Navarro", email: "felipe.navarro@operaciones.cl", activo: false, creado: "2025-01-10T09:00:00-03:00" },
]

export const enviosAviso: EnvioAviso[] = [
  { id: "v1", fecha: "2026-05-12T08:50:00-04:00", empresa: empresaDemo.nombre, evento: "trabajo_listo", canal: "app", estado: "leido", intentos: 1 },
  { id: "v2", fecha: "2026-05-12T08:50:00-04:00", empresa: empresaDemo.nombre, evento: "trabajo_listo", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "v3", fecha: "2026-05-11T07:00:00-04:00", empresa: "Servicios Integrales Maule SpA", evento: "cobro", canal: "correo", estado: "fallido", intentos: 3, error: "El servidor de correo del destinatario rechazó el mensaje (buzón lleno)." },
  { id: "v4", fecha: "2026-05-12T10:10:00-04:00", empresa: "Transportes Cordillera Ltda.", evento: "cuota", canal: "correo", estado: "pendiente", intentos: 0 },
]
