export type Rol = "admin" | "editor" | "lector";
export type EstadoCuenta = "prueba" | "activa" | "pago_pendiente" | "suspendida";
export type MotivoSuspension = "fin_prueba" | "impago" | "operador" | "cancelacion";
export interface Plan { id: string; nombre: string; descripcion: string; precioMensual: string; limites: { trabajosMes: number; miembros: number }; visible: boolean; orden: number }
export interface Franja { tipo: "prueba" | "pago_pendiente" | "suspendida" | "correo_sin_verificar" | "soporte" | "cuota"; texto: string; accion?: { etiqueta: string; href: string } }
export interface Cuenta { estado: EstadoCuenta; motivoSuspension?: MotivoSuspension; plan: Plan; pruebaDiasRestantes?: number; periodoFin?: string; cancelarAlFinal: boolean; uso: { trabajosMes: number; miembros: number }; correoVerificado: boolean; franjas: Franja[]; ultimoErrorPago?: string }
export interface Miembro { id: string; nombre: string; email: string; rol: Rol; ultimoIngreso?: string; esTuCuenta: boolean }
export interface Invitacion { id: string; email: string; rol: Rol; enviada: string; vence: string }
export interface SesionActiva { id: string; dispositivo: string; ip: string; ultimoUso: string; actual: boolean }
export interface Aviso { id: string; evento: string; titulo: string; texto: string; fecha: string; leido: boolean; href?: string }
export interface PreferenciaAviso { evento: string; etiqueta: string; descripcion: string; correo: boolean; bloqueado: boolean }
export interface PerfilFacturacion { razonSocial: string; rut: string; giro: string; direccion: string; comuna: string; correoFacturacion: string }
export interface Cobro { id: string; fecha: string; periodo: string; monto: string; estado: "pendiente" | "pagado" | "rechazado" | "anulado"; folio?: string; tieneFactura: boolean }
export interface PasoBienvenida { id: "empresa" | "equipo" | "primer_trabajo" | "listo"; titulo: string; descripcion: string; hecho: boolean; omitible: boolean }
export interface DatosInvitacion { empresa: string; invitador: string; rol: Rol; email: string }
export interface EmpresaResumen { id: string; nombre: string; plan: string; estado: EstadoCuenta; trabajosMes: number; limiteTrabajos: number; miembros: number; ultimoIngreso?: string; alta: string }
export interface ResumenPlataforma { porEstado: Record<EstadoCuenta, number>; altas30: number; ingresoMensual: string; cobrosMes: string }
export interface EntradaBitacora { id: string; fecha: string; quien: string; accion: string; detalle: string; motivo?: string }
export interface Operador { id: string; nombre: string; email: string; activo: boolean; creado: string }
export interface EnvioAviso { id: string; fecha: string; empresa: string; evento: string; canal: "app" | "correo"; estado: "pendiente" | "enviado" | "fallido" | "leido"; intentos: number; error?: string }
