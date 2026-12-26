/**
 * Tabla de rutas de la API del núcleo: la única lista de endpoints (Spec RF-03). El enrutador (`handler.ts`)
 * resuelve cada petición contra ella y la prueba de aislamiento (`capabase_core/test/aislamiento.test.ts`) la
 * recorre: una ruta con sesión de empresa sin caso, o una pública fuera de la lista permitida, la hace fallar.
 */
export type Metodo = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export interface Ruta {
  metodo: Metodo;
  /** Segmentos separados por `/`, sin `/` inicial; `:nombre` es un segmento variable */
  patron: string;
  /** true: exige la sesión de una persona de una empresa (con `operador`, la sesión del operador) */
  sesion: boolean;
  /** true: ruta del operador de la plataforma (ni pública ni de sesión de empresa) */
  operador?: boolean;
}

const pub = (metodo: Metodo, patron: string): Ruta => ({ metodo, patron, sesion: false });
const emp = (metodo: Metodo, patron: string): Ruta => ({ metodo, patron, sesion: true });
/** Ruta del operador (RF-14): `sesion` aquí es la sesión de operador, nunca la de una empresa */
const opr = (metodo: Metodo, patron: string, sesion: boolean): Ruta => ({ metodo, patron, sesion, operador: true });

export const RUTAS: Ruta[] = [
  // públicas
  pub("GET", "health"),
  pub("GET", "pack"),
  pub("POST", "auth/login"),
  pub("POST", "auth/register"),
  pub("POST", "auth/logout"),
  pub("POST", "auth/verify"),
  pub("POST", "auth/forgot"),
  pub("POST", "auth/reset"),
  pub("GET", "auth/invitation/:token"),
  pub("POST", "auth/invitation/:token/accept"),
  pub("GET", "plans"),
  // cobro (RF-18): la notificación del proveedor y la vuelta del navegador desde la pasarela, sin sesión ni origen
  pub("POST", "cobro/:proveedor/notificacion"),
  pub("GET", "cobro/:proveedor/vuelta"),
  pub("POST", "cobro/:proveedor/vuelta"),
  // segundo paso de entrar con el segundo factor (RF-51): el `challenge` de `auth/login` y el código
  pub("POST", "auth/login/totp"),
  // ingreso con Google (RF-50): sin las dos variables de Google responden 404
  pub("GET", "auth/google"),
  pub("GET", "auth/google/vuelta"),
  pub("POST", "auth/google/cuenta"),
  // mensaje desde la página de contacto (RF-54): mismo origen, tope de cuerpo y 5 por hora por IP
  pub("POST", "contacto"),
  // aviso del proveedor de correo de entrada (#66 RF-69): el secreto va en la ruta; sin las variables o sin `inbound`, 404
  pub("POST", "entrada/correo/:secreto"),
  // vista de un enlace de seguimiento (#66 RF-73): el token va en la ruta; solo lee, con `X-Robots-Tag` noindex
  pub("GET", "seguimiento/:token"),
  // con sesión de empresa
  emp("GET", "auth/me"),
  emp("GET", "account"),
  emp("POST", "account/subscribe"),
  emp("POST", "account/change-plan"),
  emp("POST", "account/cancel"),
  emp("POST", "account/resume"),
  emp("GET", "account/payments"),
  emp("GET", "account/payments/:id/invoice"),
  emp("GET", "account/billing-profile"),
  emp("PUT", "account/billing-profile"),
  emp("POST", "auth/verify/resend"),
  emp("PATCH", "auth/profile"),
  emp("POST", "auth/password"),
  emp("GET", "auth/sessions"),
  emp("DELETE", "auth/sessions/:id"),
  emp("POST", "auth/sessions/close-others"),
  // segundo factor propio (RF-51): activar, desactivar y códigos de recuperación nuevos
  emp("POST", "auth/totp/setup"),
  emp("POST", "auth/totp/enable"),
  emp("POST", "auth/totp/disable"),
  emp("POST", "auth/totp/backup-codes"),
  emp("GET", "notifications"),
  emp("POST", "notifications/:id/read"),
  emp("POST", "notifications/read-all"),
  emp("GET", "notifications/preferences"),
  emp("PUT", "notifications/preferences"),
  emp("GET", "stats"),
  // bienvenida (RF-31, RF-32): el estado de la empresa, omitir `equipo`, ocultar la lista y el trabajo de muestra
  emp("GET", "onboarding"),
  emp("POST", "onboarding/skip"),
  emp("POST", "onboarding/hide"),
  emp("POST", "onboarding/sample-job"),
  emp("GET", "team"),
  emp("POST", "team"),
  emp("POST", "team/:id/reset-link"),
  emp("POST", "team/invitations/:id/resend"),
  emp("DELETE", "team/invitations/:id"),
  emp("PATCH", "team/:id"),
  emp("DELETE", "team/:id"),
  // un admin quita el segundo factor de otra persona de su empresa (RF-51)
  emp("DELETE", "team/:id/totp"),
  emp("GET", "org/export"),
  emp("DELETE", "org"),
  emp("GET", "audit"),
  emp("GET", "settings"),
  emp("PATCH", "settings"),
  emp("GET", "templates"),
  emp("GET", "templates/:id/docx"),
  emp("PUT", "templates/:id/docx"),
  emp("POST", "templates/:id/docx"),
  emp("DELETE", "templates/:id/docx"),
  // matrices por ítem de mantenedor (RF-58): todo rol lista; subir y cambiar el estado, solo admin
  emp("GET", "templates/:id/matrices"),
  emp("POST", "templates/:id/matrices"),
  emp("PATCH", "templates/:id/matrices/:matriz"),
  // proponer un trabajo desde un documento (RF-66): editor con la cuenta activa; lee con el lector local y no escribe nada
  emp("POST", "templates/:id/intake"),
  emp("GET", "folder"),
  emp("GET", "catalogs/:catalogo"),
  emp("POST", "catalogs/:catalogo"),
  emp("PATCH", "catalogs/:catalogo/:id"),
  emp("PUT", "catalogs/:catalogo/:id"),
  emp("DELETE", "catalogs/:catalogo/:id"),
  emp("GET", "jobs"),
  // reportes (#66 RF-74): la lista filtrada en Excel (editor o admin) y la vista mensual (todo rol); sin `reports`, 404
  emp("GET", "jobs/export"),
  emp("GET", "reports/monthly"),
  emp("POST", "jobs"),
  emp("GET", "jobs/:id"),
  emp("PATCH", "jobs/:id"),
  emp("DELETE", "jobs/:id"),
  // plazos de un trabajo y próximos vencimientos (#66 RF-72): leer, todo rol; guardar, editor con la cuenta activa
  emp("GET", "jobs/:id/plazos"),
  emp("PUT", "jobs/:id/plazos"),
  emp("GET", "plazos/proximos"),
  // enlaces de seguimiento de un trabajo (#66 RF-73): listar, todo rol; crear y anular, editor con la cuenta activa
  emp("GET", "jobs/:id/seguimiento"),
  emp("POST", "jobs/:id/seguimiento"),
  emp("DELETE", "jobs/:id/seguimiento/:enlace"),
  emp("POST", "jobs/:id/files"),
  emp("GET", "jobs/:id/files/:archivo"),
  emp("GET", "jobs/:id/files/:archivo/text"),
  emp("DELETE", "jobs/:id/files/:archivo"),
  emp("PATCH", "jobs/:id/files/:archivo"),
  emp("POST", "jobs/:id/files/:archivo/confirm-identity"),
  emp("GET", "jobs/:id/folder"),
  emp("POST", "jobs/:id/folder/import"),
  emp("POST", "jobs/:id/process"),
  emp("PATCH", "jobs/:id/fields"),
  emp("POST", "jobs/:id/approve"),
  emp("POST", "jobs/:id/regenerate"),
  emp("POST", "jobs/:id/cancel"),
  emp("POST", "jobs/:id/feedback"),
  emp("POST", "jobs/:id/compare"),
  // respuesta de un cotejo (#66 RF-70): preparar (todo rol) y enviar (editor con la cuenta activa)
  emp("GET", "jobs/:id/compare/:cotejo/reply"),
  emp("POST", "jobs/:id/compare/:cotejo/reply"),
  // correo de entrada «Por asociar» (#66 RF-69): listar (todo rol); asociar y descartar (editor con la cuenta activa)
  emp("GET", "inbox"),
  emp("POST", "inbox/:id/associate"),
  emp("DELETE", "inbox/:id"),
  // cierre dentro del mismo trabajo (#66 RF-71): editor con la cuenta activa
  emp("POST", "jobs/:id/closing/files"),
  emp("POST", "jobs/:id/closing/process"),
  emp("POST", "jobs/:id/closing/approve"),
  emp("GET", "jobs/:id/outputs/:salida"),
  // volver a guardar una salida en la carpeta (#67 RF-76): editor con la cuenta activa; un intento
  emp("POST", "jobs/:id/outputs/:salida/folder"),
  // la carpeta del cliente de la empresa (#67 RF-77): solo un admin; la vuelta del proveedor lleva su sesión (S2)
  emp("GET", "carpeta"),
  emp("POST", "carpeta/conectar"),
  emp("GET", "carpeta/vuelta"),
  emp("DELETE", "carpeta"),
  // trabajo nocturno (#67 RF-80): leer la lista, todo rol; guardarla y «Ahora», editor con la cuenta activa; la vista
  // previa, todo rol. Apagado, todas menos `GET night` responden 404
  emp("GET", "night"),
  emp("PUT", "night"),
  emp("POST", "night/now"),
  emp("GET", "jobs/:id/night-preview"),
  // envío del documento generado a un destinatario del mantenedor (#67 RF-81): preparar (todo rol) y enviar (editor con
  // la cuenta activa); una plantilla sin `send`, 404
  emp("GET", "jobs/:id/send"),
  emp("POST", "jobs/:id/send"),
  // correcciones que se repiten (#67 RF-82): las propuestas de la persona y las guardadas de la empresa (todo rol);
  // aceptar, descartar y quitar, editor con la cuenta activa
  emp("GET", "equivalences"),
  emp("POST", "equivalences/:id/accept"),
  emp("POST", "equivalences/:id/dismiss"),
  emp("GET", "equivalences/accepted"),
  emp("DELETE", "equivalences/:id"),
  // del operador de la plataforma (RF-14): sin sesión, el alta y la entrada en dos pasos; con su sesión, el resto
  opr("GET", "plataforma/auth/setup/:token", false),
  opr("POST", "plataforma/auth/setup/:token", false),
  opr("POST", "plataforma/auth/login", false),
  opr("POST", "plataforma/auth/totp", false),
  opr("POST", "plataforma/auth/logout", false),
  // quién es el operador de la sesión (respuesta RF-41 · P1): solo lectura, nombre y correo
  opr("GET", "plataforma/me", true),
  opr("GET", "plataforma/operators", true),
  opr("POST", "plataforma/operators", true),
  opr("DELETE", "plataforma/operators/:id", true),
  // consola: empresas (RF-15), acciones, planes, cobros, avisos y bitácora (RF-16), entrar como soporte (RF-17)
  opr("GET", "plataforma/summary", true),
  opr("GET", "plataforma/orgs", true),
  opr("GET", "plataforma/orgs/:id", true),
  opr("POST", "plataforma/orgs/:id/suspend", true),
  opr("POST", "plataforma/orgs/:id/reactivate", true),
  opr("POST", "plataforma/orgs/:id/change-plan", true),
  opr("POST", "plataforma/orgs/:id/extend-trial", true),
  opr("POST", "plataforma/orgs/:id/payments", true),
  opr("POST", "plataforma/orgs/:id/sync", true),
  opr("POST", "plataforma/orgs/:id/impersonate", true),
  // habilitar o deshabilitar el trabajo nocturno de la empresa, con motivo (#67 RF-80)
  opr("POST", "plataforma/orgs/:id/night-work", true),
  opr("GET", "plataforma/plans", true),
  opr("POST", "plataforma/plans", true),
  opr("PATCH", "plataforma/plans/:id", true),
  opr("GET", "plataforma/payments", true),
  opr("PATCH", "plataforma/payments/:id", true),
  opr("PUT", "plataforma/payments/:id/invoice", true),
  opr("GET", "plataforma/notifications", true),
  opr("POST", "plataforma/notifications/:id/retry", true),
  opr("GET", "plataforma/audit", true),
  // mensajes de la página de contacto (RF-54): la lista y marcar uno como respondido
  opr("GET", "plataforma/contacts", true),
  opr("POST", "plataforma/contacts/:id/answered", true),
  // tareas programadas (RF-28): sin sesión de operador y fuera de la lista de IP; su llave es el Bearer del secreto
  opr("POST", "plataforma/tareas", false),
];

/** Clave de una ruta: `"<METODO> <patron>"` */
export const claveRuta = (r: Pick<Ruta, "metodo" | "patron">) => `${r.metodo} ${r.patron}`;

/**
 * La ruta de la tabla que corresponde a un método y sus segmentos, con los valores de sus segmentos variables.
 * Si dos patrones calzan, gana el que tiene más segmentos fijos. `null` = la ruta no existe.
 */
export function resolverRuta(metodo: string, segs: string[], rutas: Ruta[] = RUTAS): { ruta: Ruta; params: Record<string, string> } | null {
  let mejor: { ruta: Ruta; params: Record<string, string>; fijos: number } | null = null;
  for (const ruta of rutas) {
    if (ruta.metodo !== metodo) continue;
    const partes = ruta.patron.split("/");
    if (partes.length !== segs.length) continue;
    const params: Record<string, string> = {};
    let fijos = 0;
    const calza = partes.every((p, i) => {
      if (p.startsWith(":")) return segs[i] !== "" && ((params[p.slice(1)] = segs[i]), true);
      fijos++;
      return p === segs[i];
    });
    if (calza && (!mejor || fijos > mejor.fijos)) mejor = { ruta, params, fijos };
  }
  return mejor && { ruta: mejor.ruta, params: mejor.params };
}
