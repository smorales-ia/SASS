/**
 * Solo lectura de una cuenta suspendida (Spec RF-13 · RN-02). Con la suscripción de la empresa en estado suspendida,
 * toda mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar personas y anular invitaciones) responde
 * 402 `cuenta_suspendida` antes de escribir nada; ver, descargar, exportar, ajustes, perfil, avisos y la baja de la
 * empresa siguen. Esta es la única regla y el único lugar del texto: el motor llama a `exigirCuentaActiva` al empezar
 * cada una de esas mutaciones, y la franja de `GET account` (`plataforma/cuenta.ts`) importa el texto de aquí.
 *
 * El estado se lee en cada llamada por la puerta de `plataforma/suscripciones.ts` (al reactivar, la siguiente mutación
 * funciona sin reiniciar). Solo el estado suspendida bloquea: prueba, activa y pago pendiente siguen mutando.
 */
import type { Session } from "../types";
import { HttpError } from "../util/misc";
import type { Suscripciones } from "./suscripciones";

export const CUENTA_SUSPENDIDA = "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.";
export const CODIGO_CUENTA_SUSPENDIDA = "cuenta_suspendida";

/** 402 `cuenta_suspendida` si la empresa de la sesión está suspendida */
export async function exigirCuentaActiva(suscripciones: Pick<Suscripciones, "deEmpresa">, s: Pick<Session, "org">): Promise<void> {
  const sus = await suscripciones.deEmpresa(s.org.id);
  if (sus.estado === "suspendida") throw new HttpError(402, CUENTA_SUSPENDIDA, CODIGO_CUENTA_SUSPENDIDA);
}
