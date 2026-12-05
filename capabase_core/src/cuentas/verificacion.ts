/**
 * Verificación de correo (Spec RF-06). Crear una cuenta envía a quien la crea un enlace de 24 h y la deja entrar igual;
 * mientras no confirme, usa la prueba pero no puede invitar (ni, cuando existan, contratar o cambiar de plan): esa regla
 * vive solo en `exigirCorreoVerificado`. Confirma con `POST auth/verify` y pide otro enlace con
 * `POST auth/verify/resend` (uno cada 60 s; el nuevo anula el anterior). Las personas que ya existían antes del cambio
 * (sin el dato) cuentan como verificadas (respuesta RF-06 · P1). El token lo maneja `auth/tokens.ts` (RF-09) y el correo
 * sale por el aviso `verificar_correo` (RF-25, RF-30), que no guarda el enlace ni se reintenta.
 */
import type { Avisos } from "../avisos/avisos";
import { ENLACE_VENCIDO, consumeToken, countTokens, createToken, tokenLink } from "../auth/tokens";
import type { Store } from "../store/store";
import type { Session, User } from "../types";
import { HttpError } from "../util/misc";

const SIN_VERIFICAR = "Confirma tu correo para continuar";
/** El mismo texto del límite de intentos de ingreso (RF-05, `auth/intentos.ts`) */
const DEMASIADOS_PEDIDOS = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
/** Entre dos enlaces de verificación de la misma persona */
const ESPERA_REENVIO_MS = 60_000;

/** La única regla de lo que exige el correo confirmado: 403 si la persona aún no lo confirma */
export function exigirCorreoVerificado(s: Pick<Session, "user">): void {
  if (s.user.correoVerificado === false) throw new HttpError(403, SIN_VERIFICAR);
}

/** La persona tal como se muestra: sin el dato (cuenta anterior a la verificación), verificada */
export function conCorreoVerificado<T extends { correoVerificado?: boolean }>(u: T): T {
  return u.correoVerificado === undefined ? { ...u, correoVerificado: true } : u;
}

export class Verificacion {
  constructor(
    private store: Store,
    private avisos: Pick<Avisos, "emitir">,
  ) {}

  private get users() {
    return this.store.collection<User>("users");
  }

  /**
   * Crea un enlace nuevo (anula los anteriores de ese correo) y lo envía. No lanza: sin correo la cuenta funciona igual
   * (RN-09); un error queda en el log sin el correo ni el enlace.
   */
  async enviar(u: Pick<User, "id" | "orgId" | "email" | "name">): Promise<void> {
    try {
      const { token, record } = await createToken(this.store, { tipo: "verificacion", email: u.email, uid: u.id, oid: u.orgId });
      await this.avisos.emitir("verificar_correo", { orgId: u.orgId, uid: u.id, nombre: u.name, enlace: tokenLink("verificacion", token), periodo: record.id });
    } catch (e) {
      console.error(`[capabase] no se pudo enviar el enlace de verificación (persona ${u.id}): ${e instanceof Error ? e.message : "error desconocido"}`);
    }
  }

  /** `POST auth/verify`: un token vigente confirma el correo de su dueño; si no, 410 sin cambios */
  async verificar(token: unknown): Promise<void> {
    const r = await consumeToken(this.store, "verificacion", token);
    if (!r.uid) throw new HttpError(410, ENLACE_VENCIDO);
    await this.users
      .update(r.uid, (u) => {
        u.correoVerificado = true;
      })
      .catch((e: unknown) => {
        // la persona ya no existe: el enlace no sirve
        throw e instanceof HttpError && e.status === 404 ? new HttpError(410, ENLACE_VENCIDO) : e;
      });
  }

  /** `POST auth/verify/resend`: otro enlace a la persona de la sesión, como mucho uno cada 60 s (si no, 429) */
  async reenviar(s: Session): Promise<void> {
    const u = await this.users.get(s.user.id);
    // ya confirmada (o anterior al cambio): no hay nada que enviar
    if (!u || u.correoVerificado !== false) return;
    const recientes = await countTokens(this.store, { tipo: "verificacion", email: u.email }, new Date(Date.now() - ESPERA_REENVIO_MS));
    if (recientes > 0) throw new HttpError(429, DEMASIADOS_PEDIDOS);
    await this.enviar(u);
  }
}
