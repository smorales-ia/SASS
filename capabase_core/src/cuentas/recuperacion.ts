/**
 * Recuperar la contraseña (Spec RF-07). `POST auth/forgot` responde siempre lo mismo, exista o no el correo, y si es de
 * una cuenta envía un enlace de 1 hora (como mucho 3 por correo en la hora móvil previa, contando todo enlace creado
 * aunque su correo haya fallado o se haya anulado: respuesta RF-07 · P1). `POST auth/reset` guarda la contraseña nueva,
 * cierra todas las sesiones de la persona y le avisa; no abre sesión. El token lo maneja `auth/tokens.ts` (RF-09) y los
 * correos salen por los avisos `recuperar_contrasena` y `contrasena_cambiada` (RF-25, RF-30).
 */
import type { Avisos } from "../avisos/avisos";
import { avisarContrasenaCambiada } from "../avisos/contrasena";
import { hashPassword } from "../auth/auth";
import type { Sesiones } from "../auth/sesiones";
import { ENLACE_VENCIDO, consumeToken, countTokens, createToken, tokenLink } from "../auth/tokens";
import type { Store } from "../store/store";
import type { User } from "../types";
import { HttpError } from "../util/misc";

/** La respuesta de todo pedido de enlace: no dice si el correo tiene cuenta ni si se llegó al límite */
const RESPUESTA_PEDIDO = "Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.";
const CONTRASENA_CORTA = "La contraseña debe tener al menos 8 caracteres";
const MAX_ENLACES_POR_HORA = 3;
const HORA_MS = 3_600_000;

/**
 * Crea un enlace de recuperación para la persona (anula los anteriores de su correo) y se lo envía. Lo usan
 * `POST auth/forgot` y el restablecimiento de acceso que pide un admin (`POST team/:id/reset-link`, RF-08).
 */
export async function enviarEnlaceRecuperacion(store: Store, avisos: Pick<Avisos, "emitir">, u: Pick<User, "id" | "orgId" | "email">): Promise<void> {
  const { token, record } = await createToken(store, { tipo: "recuperacion", email: u.email, uid: u.id, oid: u.orgId });
  await avisos.emitir("recuperar_contrasena", { orgId: u.orgId, uid: u.id, enlace: tokenLink("recuperacion", token), periodo: record.id });
}

export interface OpcionesRecuperacion {
  store: Store;
  avisos: Pick<Avisos, "emitir">;
  sesiones: Pick<Sesiones, "revocarTodas">;
}

export class Recuperacion {
  constructor(private o: OpcionesRecuperacion) {}

  private get users() {
    return this.o.store.collection<User>("users");
  }

  /**
   * `POST auth/forgot`: siempre la misma respuesta, exista o no el correo, haya fallado o no el envío y aunque el límite
   * rechace el pedido (un pedido rechazado no crea enlace, así que no cuenta).
   */
  async pedir(emailIn: unknown): Promise<{ ok: true; mensaje: string }> {
    const email = typeof emailIn === "string" ? emailIn.trim().toLowerCase() : "";
    const u = email ? await this.users.findOne({ email }) : undefined;
    if (u) {
      const creados = await countTokens(this.o.store, { tipo: "recuperacion", email }, new Date(Date.now() - HORA_MS));
      if (creados < MAX_ENLACES_POR_HORA) {
        try {
          await enviarEnlaceRecuperacion(this.o.store, this.o.avisos, u);
        } catch (e) {
          console.error(`[capabase] no se pudo enviar el enlace de recuperación (persona ${u.id}): ${e instanceof Error ? e.message : "error desconocido"}`);
        }
      }
    }
    return { ok: true, mensaje: RESPUESTA_PEDIDO };
  }

  /**
   * `POST auth/reset`: con un enlace vigente y una contraseña de 8 caracteres o más, guarda la contraseña, gasta el
   * enlace, cierra todas las sesiones de la persona y le avisa. Una contraseña corta no gasta el enlace.
   */
  async restablecer(token: unknown, password: unknown): Promise<void> {
    const nueva = typeof password === "string" ? password : "";
    if (nueva.length < 8) throw new HttpError(400, CONTRASENA_CORTA);
    const r = await consumeToken(this.o.store, "recuperacion", token);
    const u = r.uid ? await this.users.get(r.uid) : undefined;
    if (!u) throw new HttpError(410, ENLACE_VENCIDO);
    const hash = await hashPassword(nueva);
    await this.users.update(u.id, (x) => {
      x.passwordHash = hash;
    });
    await this.o.sesiones.revocarTodas(u.id);
    await avisarContrasenaCambiada(this.o.avisos, u);
  }
}
