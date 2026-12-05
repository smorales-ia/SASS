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

/* ---------- Utilidades de demostración ---------- */

export const RETARDO_DEMO_MS = 600;

export function esperar(ms: number = RETARDO_DEMO_MS): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

export async function simularAccion(): Promise<void> {
  await esperar();
}

export async function simularFallo(mensaje: string): Promise<void> {
  await esperar();
  throw new Error(mensaje);
}

export const productNameDemo = "Tramo";
export const diasPruebaDemo = 14;

export const hrefsPublicosDemo = {
  entrar: "/demo/destino?para=entrar",
  crearCuenta: "/demo/destino?para=crear-cuenta",
  contacto: "/demo/destino?para=contacto",
  terminos: "/demo/destino?para=terminos",
  privacidad: "/demo/destino?para=privacidad",
};

/* ---------- Planes ---------- */

export const planBasico: Plan = {
  id: "plan_basico",
  nombre: "Básico",
  descripcion: "Para empezar a generar documentos con un equipo pequeño.",
  precioMensual: "49000",
  limites: { trabajosMes: 100, miembros: 3 },
  visible: true,
  orden: 1,
};

export const planEquipo: Plan = {
  id: "plan_equipo",
  nombre: "Equipo",
  descripcion: "Para áreas que procesan documentos todas las semanas.",
  precioMensual: "129000",
  limites: { trabajosMes: 500, miembros: 10 },
  visible: true,
  orden: 2,
};

export const planEmpresa: Plan = {
  id: "plan_empresa",
  nombre: "Empresa",
  descripcion: "Para varias áreas trabajando con los mismos archivos.",
  precioMensual: "349000",
  limites: { trabajosMes: 2000, miembros: 30 },
  visible: true,
  orden: 3,
};

export const planCorporativo: Plan = {
  id: "plan_corporativo",
  nombre: "Corporativo",
  descripcion: "Para volúmenes altos o condiciones de contrato propias.",
  precioMensual: "",
  limites: { trabajosMes: 10000, miembros: 100 },
  visible: true,
  orden: 4,
};

export const planInterno: Plan = {
  id: "plan_interno",
  nombre: "Interno",
  descripcion: "Plan de uso interno, no se publica.",
  precioMensual: "0",
  limites: { trabajosMes: 50, miembros: 2 },
  visible: false,
  orden: 99,
};

/** Tres planes con precio (incluye uno oculto que no debe mostrarse). */
export const planesConPrecio: Plan[] = [planEquipo, planBasico, planEmpresa, planInterno];

/** Dos planes con precio y uno "A convenir". */
export const planesConConvenir: Plan[] = [planBasico, planEquipo, planCorporativo];

export const todosLosPlanes: Plan[] = [planBasico, planEquipo, planEmpresa, planCorporativo, planInterno];

/* ---------- Cuenta ---------- */

export const cuentaPrueba: Cuenta = {
  estado: "prueba",
  plan: planEquipo,
  pruebaDiasRestantes: 9,
  periodoFin: "2026-05-21",
  cancelarAlFinal: false,
  uso: { trabajosMes: 37, miembros: 4 },
  correoVerificado: true,
  franjas: [
    {
      tipo: "prueba",
      texto: "Te quedan 9 días de prueba.",
      accion: { etiqueta: "Elegir plan", href: "/demo/destino?para=elegir-plan" },
    },
  ],
};

export const cuentaActiva: Cuenta = {
  estado: "activa",
  plan: planEquipo,
  periodoFin: "2026-06-01",
  cancelarAlFinal: false,
  uso: { trabajosMes: 312, miembros: 7 },
  correoVerificado: true,
  franjas: [],
};

export const cuentaPagoPendiente: Cuenta = {
  estado: "pago_pendiente",
  plan: planEquipo,
  periodoFin: "2026-05-15",
  cancelarAlFinal: false,
  uso: { trabajosMes: 288, miembros: 7 },
  correoVerificado: true,
  ultimoErrorPago: "El banco rechazó la tarjeta terminada en 4821. Revisa el cupo o usa otro medio de pago.",
  franjas: [
    {
      tipo: "pago_pendiente",
      texto: "No pudimos cobrar tu plan. Actualiza el medio de pago antes del 15 de mayo.",
      accion: { etiqueta: "Revisar pago", href: "/demo/destino?para=facturacion" },
    },
  ],
};

export const cuentaSuspendida: Cuenta = {
  estado: "suspendida",
  motivoSuspension: "fin_prueba",
  plan: planBasico,
  cancelarAlFinal: false,
  uso: { trabajosMes: 0, miembros: 2 },
  correoVerificado: true,
  franjas: [
    {
      tipo: "suspendida",
      texto: "Tu prueba terminó. Tu cuenta está en solo lectura hasta que elijas un plan.",
      accion: { etiqueta: "Elegir plan", href: "/demo/destino?para=elegir-plan" },
    },
  ],
};

/* ---------- Miembros e invitaciones ---------- */

export const miembros: Miembro[] = [
  { id: "m1", nombre: "Camila Rojas Fuentes", email: "camila.rojas@andesur.cl", rol: "admin", ultimoIngreso: "2026-05-12T09:14:00-04:00", esTuCuenta: true },
  { id: "m2", nombre: "Matías Soto Pizarro", email: "matias.soto@andesur.cl", rol: "editor", ultimoIngreso: "2026-05-11T17:40:00-04:00", esTuCuenta: false },
  { id: "m3", nombre: "Francisca Muñoz Vera", email: "francisca.munoz@andesur.cl", rol: "editor", ultimoIngreso: "2026-05-08T11:02:00-04:00", esTuCuenta: false },
  { id: "m4", nombre: "Ignacio Contreras Silva", email: "ignacio.contreras@andesur.cl", rol: "lector", esTuCuenta: false },
];

export const invitaciones: Invitacion[] = [
  { id: "i1", email: "valentina.araya@andesur.cl", rol: "editor", enviada: "2026-05-10T10:00:00-04:00", vence: "2026-05-17T10:00:00-04:00" },
  { id: "i2", email: "tomas.reyes@andesur.cl", rol: "lector", enviada: "2026-05-11T15:30:00-04:00", vence: "2026-05-18T15:30:00-04:00" },
];

export const datosInvitacion: DatosInvitacion = {
  empresa: "Comercial Andesur SpA",
  invitador: "Camila Rojas Fuentes",
  rol: "editor",
  email: "valentina.araya@andesur.cl",
};

/* ---------- Seguridad ---------- */

export const sesionesActivas: SesionActiva[] = [
  { id: "s1", dispositivo: "Chrome en macOS", ip: "190.98.214.12", ultimoUso: "2026-05-12T09:14:00-04:00", actual: true },
  { id: "s2", dispositivo: "Safari en iPhone", ip: "201.215.33.87", ultimoUso: "2026-05-11T21:03:00-04:00", actual: false },
  { id: "s3", dispositivo: "Edge en Windows", ip: "190.161.40.5", ultimoUso: "2026-05-06T08:47:00-04:00", actual: false },
];

/* ---------- Avisos ---------- */

export const avisos: Aviso[] = [
  { id: "a1", evento: "trabajo_listo", titulo: "Trabajo terminado", texto: "El trabajo «Resumen de contratos de abril» generó 3 documentos.", fecha: "2026-05-12T08:55:00-04:00", leido: false, href: "/demo/destino?para=trabajo" },
  { id: "a2", evento: "invitacion_aceptada", titulo: "Invitación aceptada", texto: "Francisca Muñoz Vera se unió a tu empresa como editora.", fecha: "2026-05-11T12:20:00-04:00", leido: false },
  { id: "a3", evento: "cuota", titulo: "Uso del plan", texto: "Llevas el 80 % de los trabajos de este mes.", fecha: "2026-05-09T10:00:00-04:00", leido: true },
];

export const preferenciasAviso: PreferenciaAviso[] = [
  { evento: "trabajo_listo", etiqueta: "Trabajo terminado", descripcion: "Cuando un trabajo termina de generar sus documentos.", correo: true, bloqueado: false },
  { evento: "trabajo_fallido", etiqueta: "Trabajo con error", descripcion: "Cuando un trabajo no pudo completarse.", correo: true, bloqueado: false },
  { evento: "invitacion_aceptada", etiqueta: "Invitación aceptada", descripcion: "Cuando alguien se une a tu empresa.", correo: false, bloqueado: false },
  { evento: "facturacion", etiqueta: "Pagos y facturas", descripcion: "Cobros, pagos rechazados y facturas emitidas.", correo: true, bloqueado: true },
];

/* ---------- Facturación ---------- */

export const perfilFacturacion: PerfilFacturacion = {
  razonSocial: "Comercial Andesur SpA",
  rut: "76.123.456-7",
  giro: "Comercialización de bienes y servicios",
  direccion: "Av. Providencia 1234, oficina 502",
  comuna: "Providencia",
  correoFacturacion: "facturas@andesur.cl",
};

export const cobros: Cobro[] = [
  { id: "c1", fecha: "2026-05-01", periodo: "Mayo 2026", monto: "153510", estado: "pendiente", tieneFactura: false },
  { id: "c2", fecha: "2026-04-01", periodo: "Abril 2026", monto: "153510", estado: "pagado", folio: "10482", tieneFactura: true },
  { id: "c3", fecha: "2026-03-01", periodo: "Marzo 2026", monto: "153510", estado: "rechazado", tieneFactura: false },
  { id: "c4", fecha: "2026-03-03", periodo: "Marzo 2026", monto: "153510", estado: "pagado", folio: "10317", tieneFactura: true },
];

/* ---------- Bienvenida ---------- */

export const pasosBienvenida: PasoBienvenida[] = [
  { id: "empresa", titulo: "Datos de tu empresa", descripcion: "Nombre y RUT para identificar tu cuenta.", hecho: true, omitible: false },
  { id: "equipo", titulo: "Invita a tu equipo", descripcion: "Agrega a las personas que trabajarán contigo.", hecho: false, omitible: true },
  { id: "primer_trabajo", titulo: "Tu primer trabajo", descripcion: "Sube un archivo y genera tu primer documento.", hecho: false, omitible: true },
  { id: "listo", titulo: "Listo", descripcion: "Ya puedes trabajar con tus documentos.", hecho: false, omitible: false },
];

/* ---------- Plataforma (operadores) ---------- */

export const empresas: EmpresaResumen[] = [
  { id: "e1", nombre: "Comercial Andesur SpA", plan: "Equipo", estado: "activa", trabajosMes: 312, limiteTrabajos: 500, miembros: 7, ultimoIngreso: "2026-05-12T09:14:00-04:00", alta: "2025-11-03" },
  { id: "e2", nombre: "Distribuidora Los Aromos Ltda.", plan: "Básico", estado: "prueba", trabajosMes: 18, limiteTrabajos: 100, miembros: 2, ultimoIngreso: "2026-05-11T16:22:00-04:00", alta: "2026-05-04" },
  { id: "e3", nombre: "Servicios Integrales Biobío SpA", plan: "Empresa", estado: "pago_pendiente", trabajosMes: 1430, limiteTrabajos: 2000, miembros: 22, ultimoIngreso: "2026-05-10T10:05:00-04:00", alta: "2025-08-19" },
  { id: "e4", nombre: "Constructora Cordillera SpA", plan: "Básico", estado: "suspendida", trabajosMes: 0, limiteTrabajos: 100, miembros: 3, alta: "2026-03-22" },
];

export const resumenPlataforma: ResumenPlataforma = {
  porEstado: { prueba: 12, activa: 48, pago_pendiente: 3, suspendida: 5 },
  altas30: 9,
  ingresoMensual: "6840000",
  cobrosMes: "51",
};

export const bitacora: EntradaBitacora[] = [
  { id: "b1", fecha: "2026-05-12T10:12:00-04:00", quien: "Rodrigo Valdés", accion: "Extendió prueba", detalle: "Distribuidora Los Aromos Ltda.: 7 días más.", motivo: "Solicitud por correo del administrador." },
  { id: "b2", fecha: "2026-05-11T18:40:00-04:00", quien: "Sistema", accion: "Suspendió cuenta", detalle: "Constructora Cordillera SpA: fin de la prueba." },
  { id: "b3", fecha: "2026-05-10T09:03:00-04:00", quien: "Paula Herrera", accion: "Cambió plan", detalle: "Comercial Andesur SpA: de Básico a Equipo." },
];

export const operadores: Operador[] = [
  { id: "o1", nombre: "Rodrigo Valdés", email: "rodrigo.valdes@tramo.cl", activo: true, creado: "2025-06-01" },
  { id: "o2", nombre: "Paula Herrera", email: "paula.herrera@tramo.cl", activo: true, creado: "2025-09-15" },
  { id: "o3", nombre: "Diego Navarro", email: "diego.navarro@tramo.cl", activo: false, creado: "2025-07-10" },
];

export const enviosAviso: EnvioAviso[] = [
  { id: "ev1", fecha: "2026-05-12T08:55:00-04:00", empresa: "Comercial Andesur SpA", evento: "trabajo_listo", canal: "correo", estado: "enviado", intentos: 1 },
  { id: "ev2", fecha: "2026-05-12T08:55:00-04:00", empresa: "Comercial Andesur SpA", evento: "trabajo_listo", canal: "app", estado: "leido", intentos: 1 },
  { id: "ev3", fecha: "2026-05-11T07:00:00-04:00", empresa: "Servicios Integrales Biobío SpA", evento: "facturacion", canal: "correo", estado: "fallido", intentos: 3, error: "El servidor de correo del destinatario rechazó el mensaje: buzón lleno." },
  { id: "ev4", fecha: "2026-05-12T10:30:00-04:00", empresa: "Distribuidora Los Aromos Ltda.", evento: "cuota", canal: "correo", estado: "pendiente", intentos: 0 },
];
