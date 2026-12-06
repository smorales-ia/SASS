import type {
  Cuenta,
  Invitacion,
  Miembro,
  PerfilFacturacion,
  Plan,
  PreferenciaAviso,
  SesionActiva,
} from "@/lib/tipos-estructura";

export const productNameDemo = "Documenta";

export const usuarioAdmin = {
  nombre: "Camila Rojas Fuentes",
  email: "camila.rojas@losaromos.cl",
};

export const usuarioLector = {
  nombre: "Matías Soto Pizarro",
  email: "matias.soto@losaromos.cl",
};

export const nombreEmpresa = "Comercial Los Aromos";

export const perfilFacturacion: PerfilFacturacion = {
  razonSocial: "Comercial Los Aromos SpA",
  rut: "76.123.456-7",
  giro: "Venta al por mayor de artículos de oficina",
  direccion: "Av. Providencia 1234, oficina 502",
  comuna: "Providencia",
  correoFacturacion: "facturas@losaromos.cl",
};

export const perfilFacturacionVacio: PerfilFacturacion = {
  razonSocial: "",
  rut: "",
  giro: "",
  direccion: "",
  comuna: "",
  correoFacturacion: "",
};

export const planEquipo: Plan = {
  id: "equipo",
  nombre: "Equipo",
  descripcion: "Para equipos que procesan documentos todas las semanas.",
  precioMensual: "49000",
  limites: { trabajosMes: 300, miembros: 5 },
  visible: true,
  orden: 2,
};

export const cuentaActiva: Cuenta = {
  estado: "activa",
  plan: planEquipo,
  periodoFin: "2026-12-31T23:59:00-03:00",
  cancelarAlFinal: false,
  uso: { trabajosMes: 112, miembros: 4 },
  correoVerificado: true,
  franjas: [],
};

export const miembros: Miembro[] = [
  {
    id: "m1",
    nombre: "Camila Rojas Fuentes",
    email: "camila.rojas@losaromos.cl",
    rol: "admin",
    ultimoIngreso: "2026-12-05T09:12:00-03:00",
    esTuCuenta: true,
  },
  {
    id: "m2",
    nombre: "Matías Soto Pizarro",
    email: "matias.soto@losaromos.cl",
    rol: "lector",
    ultimoIngreso: "2026-12-04T17:40:00-03:00",
    esTuCuenta: false,
  },
  {
    id: "m3",
    nombre: "Francisca Muñoz Araya",
    email: "francisca.munoz@losaromos.cl",
    rol: "editor",
    ultimoIngreso: "2026-11-28T11:05:00-03:00",
    esTuCuenta: false,
  },
];

export const miembroSinIngreso: Miembro = {
  id: "m4",
  nombre: "Ignacio Vergara Lagos",
  email: "ignacio.vergara@losaromos.cl",
  rol: "editor",
  esTuCuenta: false,
};

export const miembrosLimite: Miembro[] = [
  ...miembros,
  miembroSinIngreso,
  {
    id: "m5",
    nombre: "Josefa Contreras Díaz",
    email: "josefa.contreras@losaromos.cl",
    rol: "editor",
    ultimoIngreso: "2026-12-02T15:22:00-03:00",
    esTuCuenta: false,
  },
];

export const invitaciones: Invitacion[] = [
  {
    id: "i1",
    email: "benjamin.reyes@losaromos.cl",
    rol: "editor",
    enviada: "2026-12-01T10:00:00-03:00",
    vence: "2026-12-08T10:00:00-03:00",
  },
];

/** Miembros vistos desde la cuenta del lector, para las demos sin permisos. */
export const miembrosVistaLector: Miembro[] = miembros.map((m) => ({
  ...m,
  esTuCuenta: m.id === "m2",
}));

export const sesiones: SesionActiva[] = [
  {
    id: "s1",
    dispositivo: "Chrome en macOS",
    ip: "190.45.112.18",
    ultimoUso: "2026-12-05T09:12:00-03:00",
    actual: true,
  },
  {
    id: "s2",
    dispositivo: "Safari en iPhone",
    ip: "181.43.20.7",
    ultimoUso: "2026-12-04T21:30:00-03:00",
    actual: false,
  },
  {
    id: "s3",
    dispositivo: "Edge en Windows",
    ip: "200.73.55.140",
    ultimoUso: "2026-11-30T08:47:00-03:00",
    actual: false,
  },
  {
    id: "s4",
    dispositivo: "Firefox en Ubuntu",
    ip: "152.172.9.66",
    ultimoUso: "2026-11-21T16:03:00-03:00",
    actual: false,
  },
];

export const preferenciasAviso: PreferenciaAviso[] = [
  {
    evento: "trabajo_terminado",
    etiqueta: "Trabajo terminado",
    descripcion: "Cuando un trabajo que iniciaste termina y sus documentos están listos para descargar.",
    correo: true,
    bloqueado: false,
  },
  {
    evento: "trabajo_fallido",
    etiqueta: "Trabajo con error",
    descripcion: "Cuando un trabajo no se pudo completar y necesitas revisar los archivos.",
    correo: true,
    bloqueado: false,
  },
  {
    evento: "miembro_nuevo",
    etiqueta: "Nuevo miembro",
    descripcion: "Cuando alguien acepta una invitación y se une a la empresa.",
    correo: false,
    bloqueado: false,
  },
  {
    evento: "cuota_cercana",
    etiqueta: "Cuota del mes por agotarse",
    descripcion: "Cuando la empresa usó el 80 % de los trabajos incluidos en su plan.",
    correo: false,
    bloqueado: false,
  },
  {
    evento: "inicio_sesion_nuevo",
    etiqueta: "Ingreso desde un dispositivo nuevo",
    descripcion: "Cuando alguien entra a tu cuenta desde un navegador que no reconocemos.",
    correo: true,
    bloqueado: true,
  },
  {
    evento: "cobro",
    etiqueta: "Cobros y facturas",
    descripcion: "Cuando se emite una factura o un pago no se pudo procesar.",
    correo: true,
    bloqueado: true,
  },
];
