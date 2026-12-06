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
} from "./tipos-estructura";

/* Marca de demostración. Cada producto entrega sus propios valores. */
export const marcaDemo = {
  productName: "Redacta",
  correoSoporte: "soporte@redacta.cl",
  puntos: [
    "Sube los documentos de tu empresa y quedan ordenados en un solo lugar.",
    "Elige el documento que necesitas y el sistema lo prepara a partir de tus archivos.",
    "Revisa, ajusta y descarga cada documento antes de usarlo.",
  ],
  diasPrueba: 14,
};

export const planes: Plan[] = [
  {
    id: "plan_inicial",
    nombre: "Inicial",
    descripcion: "Para equipos pequeños que generan documentos de vez en cuando.",
    precioMensual: "19000",
    limites: { trabajosMes: 50, miembros: 3 },
    visible: true,
    orden: 1,
  },
  {
    id: "plan_equipo",
    nombre: "Equipo",
    descripcion: "Para empresas que trabajan con documentos todas las semanas.",
    precioMensual: "49000",
    limites: { trabajosMes: 300, miembros: 10 },
    visible: true,
    orden: 2,
  },
  {
    id: "plan_empresa",
    nombre: "Empresa",
    descripcion: "Límites a medida y acompañamiento en la puesta en marcha.",
    precioMensual: "",
    limites: { trabajosMes: 2000, miembros: 50 },
    visible: true,
    orden: 3,
  },
];

export const cuentaDemo: Cuenta = {
  estado: "prueba",
  plan: planes[1],
  pruebaDiasRestantes: 9,
  periodoFin: "2026-05-21",
  cancelarAlFinal: false,
  uso: { trabajosMes: 37, miembros: 4 },
  correoVerificado: true,
  franjas: [
    {
      tipo: "prueba",
      texto: "Te quedan 9 días de prueba.",
      accion: { etiqueta: "Elegir un plan", href: "/demo" },
    },
  ],
};

export const miembros: Miembro[] = [
  { id: "mbr_1", nombre: "Camila Rojas Fuentes", email: "camila.rojas@losaromos.cl", rol: "admin", ultimoIngreso: "2026-05-12T09:14:00-04:00", esTuCuenta: true },
  { id: "mbr_2", nombre: "Matías González Pérez", email: "matias.gonzalez@losaromos.cl", rol: "editor", ultimoIngreso: "2026-05-11T17:40:00-04:00", esTuCuenta: false },
  { id: "mbr_3", nombre: "Valentina Muñoz Soto", email: "valentina.munoz@losaromos.cl", rol: "editor", ultimoIngreso: "2026-05-08T11:02:00-04:00", esTuCuenta: false },
  { id: "mbr_4", nombre: "Joaquín Díaz Araya", email: "joaquin.diaz@losaromos.cl", rol: "lector", esTuCuenta: false },
];

export const invitaciones: Invitacion[] = [
  { id: "inv_1", email: "fernanda.silva@losaromos.cl", rol: "editor", enviada: "2026-05-10T10:00:00-04:00", vence: "2026-05-17T10:00:00-04:00" },
  { id: "inv_2", email: "contabilidad@losaromos.cl", rol: "lector", enviada: "2026-05-09T15:30:00-04:00", vence: "2026-05-16T15:30:00-04:00" },
];

export const sesiones: SesionActiva[] = [
  { id: "ses_1", dispositivo: "Chrome en Windows", ip: "190.98.214.12", ultimoUso: "2026-05-12T09:14:00-04:00", actual: true },
  { id: "ses_2", dispositivo: "Safari en iPhone", ip: "181.43.120.7", ultimoUso: "2026-05-11T20:05:00-04:00", actual: false },
  { id: "ses_3", dispositivo: "Firefox en macOS", ip: "200.27.88.191", ultimoUso: "2026-05-06T08:47:00-04:00", actual: false },
];

export const avisos: Aviso[] = [
  { id: "avi_1", evento: "trabajo_listo", titulo: "Tu trabajo está listo", texto: "El documento que pediste ya se puede revisar y descargar.", fecha: "2026-05-12T08:55:00-04:00", leido: false, href: "/demo" },
  { id: "avi_2", evento: "miembro_unido", titulo: "Matías se unió a la empresa", texto: "Aceptó la invitación como editor.", fecha: "2026-05-10T12:20:00-04:00", leido: false },
  { id: "avi_3", evento: "prueba_por_vencer", titulo: "Tu prueba termina pronto", texto: "Elige un plan antes del 21 de mayo para seguir trabajando sin cortes.", fecha: "2026-05-07T09:00:00-04:00", leido: true, href: "/demo" },
];

export const preferenciasAviso: PreferenciaAviso[] = [
  { evento: "trabajo_listo", etiqueta: "Trabajos terminados", descripcion: "Cuando un documento queda listo para revisar.", correo: true, bloqueado: false },
  { evento: "miembro_unido", etiqueta: "Cambios en el equipo", descripcion: "Cuando alguien acepta una invitación o deja la empresa.", correo: false, bloqueado: false },
  { evento: "cobro", etiqueta: "Cobros y facturas", descripcion: "Pagos realizados, rechazados y facturas emitidas.", correo: true, bloqueado: true },
  { evento: "seguridad", etiqueta: "Seguridad de la cuenta", descripcion: "Cambios de contraseña e ingresos desde dispositivos nuevos.", correo: true, bloqueado: true },
];

export const perfilFacturacion: PerfilFacturacion = {
  razonSocial: "Comercial Los Aromos SpA",
  rut: "76.123.456-7",
  giro: "Venta al por mayor de artículos de oficina",
  direccion: "Av. Providencia 1234, oficina 502",
  comuna: "Providencia",
  correoFacturacion: "facturas@losaromos.cl",
};

export const cobros: Cobro[] = [
  { id: "cob_4", fecha: "2026-05-01", periodo: "Mayo 2026", monto: "49000", estado: "pendiente", tieneFactura: false },
  { id: "cob_3", fecha: "2026-04-01", periodo: "Abril 2026", monto: "49000", estado: "pagado", folio: "10482", tieneFactura: true },
  { id: "cob_2", fecha: "2026-03-01", periodo: "Marzo 2026", monto: "49000", estado: "rechazado", tieneFactura: false },
  { id: "cob_1", fecha: "2026-02-01", periodo: "Febrero 2026", monto: "19000", estado: "anulado", tieneFactura: false },
];

export const pasosBienvenida: PasoBienvenida[] = [
  { id: "empresa", titulo: "Datos de tu empresa", descripcion: "Nombre, RUT y giro para tus documentos.", hecho: true, omitible: false },
  { id: "equipo", titulo: "Invita a tu equipo", descripcion: "Suma a las personas que trabajarán contigo.", hecho: false, omitible: true },
  { id: "primer_trabajo", titulo: "Tu primer trabajo", descripcion: "Sube un archivo y genera un documento.", hecho: false, omitible: true },
  { id: "listo", titulo: "Todo listo", descripcion: "Ya puedes trabajar con tu equipo.", hecho: false, omitible: false },
];

export const datosInvitacion: DatosInvitacion = {
  empresa: "Comercial Los Aromos SpA",
  invitador: "Camila Rojas",
  rol: "editor",
  email: "fernanda.silva@losaromos.cl",
};

export const empresas: EmpresaResumen[] = [
  { id: "emp_1", nombre: "Comercial Los Aromos SpA", plan: "Equipo", estado: "prueba", trabajosMes: 37, limiteTrabajos: 300, miembros: 4, ultimoIngreso: "2026-05-12T09:14:00-04:00", alta: "2026-04-28" },
  { id: "emp_2", nombre: "Distribuidora Cordillera Ltda.", plan: "Inicial", estado: "activa", trabajosMes: 48, limiteTrabajos: 50, miembros: 3, ultimoIngreso: "2026-05-11T16:22:00-04:00", alta: "2025-11-03" },
  { id: "emp_3", nombre: "Servicios Integrales Pehuén SpA", plan: "Equipo", estado: "pago_pendiente", trabajosMes: 112, limiteTrabajos: 300, miembros: 8, ultimoIngreso: "2026-05-09T10:05:00-04:00", alta: "2025-08-19" },
  { id: "emp_4", nombre: "Transportes Maule Sur Ltda.", plan: "Inicial", estado: "suspendida", trabajosMes: 0, limiteTrabajos: 50, miembros: 2, alta: "2026-01-15" },
];

export const resumenPlataforma: ResumenPlataforma = {
  porEstado: { prueba: 12, activa: 41, pago_pendiente: 3, suspendida: 5 },
  altas30: 9,
  ingresoMensual: "2147000",
  cobrosMes: "44",
};

export const bitacora: EntradaBitacora[] = [
  { id: "bit_3", fecha: "2026-05-12T10:31:00-04:00", quien: "Ignacio Vera (operador)", accion: "Suspendió una empresa", detalle: "Transportes Maule Sur Ltda.", motivo: "Tres cobros rechazados seguidos." },
  { id: "bit_2", fecha: "2026-05-11T09:12:00-04:00", quien: "Camila Rojas", accion: "Cambió el rol de un miembro", detalle: "Valentina Muñoz pasó de lector a editor." },
  { id: "bit_1", fecha: "2026-05-10T12:20:00-04:00", quien: "Matías González", accion: "Aceptó una invitación", detalle: "Se unió como editor." },
];

export const operadores: Operador[] = [
  { id: "ope_1", nombre: "Ignacio Vera Castro", email: "ignacio.vera@redacta.cl", activo: true, creado: "2025-06-02" },
  { id: "ope_2", nombre: "Daniela Pizarro Lagos", email: "daniela.pizarro@redacta.cl", activo: true, creado: "2025-09-14" },
  { id: "ope_3", nombre: "Rodrigo Espinoza Mella", email: "rodrigo.espinoza@redacta.cl", activo: false, creado: "2025-03-20" },
];

export const enviosAviso: EnvioAviso[] = [
  { id: "env_3", fecha: "2026-05-12T08:55:00-04:00", empresa: "Comercial Los Aromos SpA", evento: "trabajo_listo", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "env_2", fecha: "2026-05-12T08:55:00-04:00", empresa: "Comercial Los Aromos SpA", evento: "trabajo_listo", canal: "app", estado: "leido", intentos: 1 },
  { id: "env_1", fecha: "2026-05-11T07:00:00-04:00", empresa: "Servicios Integrales Pehuén SpA", evento: "cobro", canal: "correo", estado: "fallido", intentos: 3, error: "El servidor de correo del destinatario rechazó el mensaje." },
];
