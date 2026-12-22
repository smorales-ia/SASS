/**
 * Invitaciones por enlace (Spec RF-08). Invitar ya no crea a la persona con una contraseña temporal: crea una invitación
 * de 7 días (un token `invitacion` de `auth/tokens.ts`, RF-09) y le envía el enlace por el aviso `invitacion` (RF-30).
 * La persona ve empresa, quién invita, rol y correo; al aceptar crea su usuario, ya con el correo verificado, con su
 * propia contraseña, y entra. Restablecer el acceso de un miembro le envía un enlace para crear una contraseña nueva.
 *
 * Quién puede hacer cada cosa (admin, correo confirmado) lo comprueba el motor antes de llamar aquí. Un correo pertenece a
 * una sola cuenta (RN-08): invitar o aceptar con un correo que ya tiene cuenta responde 409. Una invitación o un miembro
 * de otra empresa responden 404, como si no existieran (RN-01).
 */
import type { Avisos } from "../avisos/avisos";
import { SIN_DATO } from "../avisos/textos";
import { hashPassword } from "../auth/auth";
import type { Sesiones } from "../auth/sesiones";
import { INVITACION_VENCIDA, type TokenGuardado, consumeToken, createToken, listTokens, readToken, revokeTokens, tokenLink } from "../auth/tokens";
import type { Store } from "../store/store";
import type { DatosInvitacion, Invitacion, Org, PublicUser, Role, Session, User } from "../types";
import { HttpError, newId, nowIso } from "../util/misc";
import { sinPerfil } from "./facturacion";
import { enviarEnlaceRecuperacion } from "./recuperacion";

const ROLES: Role[] = ["admin", "editor", "lector"];
const CORREO_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const YA_EXISTE = "Ya existe una cuenta con ese correo";
const NO_EXISTE_INVITACION = "La invitación no existe";
const NO_EXISTE_PERSONA = "La persona no existe";

export interface OpcionesInvitaciones {
  store: Store;
  avisos: Pick<Avisos, "emitir">;
  sesiones: Pick<Sesiones, "crear">;
  /** Bitácora de la empresa (`logOrg` del motor) */
  bitacora: (orgId: string, by: string, action: string, detail?: string) => Promise<void>;
  /** La persona tal como se muestra (`publicUser` del motor) */
  publico: (u: User) => PublicUser;
}

/** Lo que se muestra de una invitación pendiente */
const item = (r: TokenGuardado): Invitacion => ({ id: r.id, email: r.email, rol: r.rol as Role, enviada: r.creado, vence: r.expira });

export class Invitaciones {
  constructor(private o: OpcionesInvitaciones) {}

  private get users() {
    return this.o.store.collection<User>("users");
  }
  private get orgs() {
    return this.o.store.collection<Org>("orgs");
  }

  /** `POST team`: crea la invitación (anula la anterior de ese correo en esta empresa), envía el enlace y la devuelve */
  async invitar(s: Session, input: { email?: unknown; name?: unknown; role?: unknown }): Promise<Invitacion> {
    const email = String(input?.email ?? "").trim().toLowerCase();
    if (!CORREO_VALIDO.test(email)) throw new HttpError(400, "Revisa el correo: no parece válido");
    if (await this.users.findOne({ email })) throw new HttpError(409, YA_EXISTE);
    const rol = input?.role as Role;
    if (!ROLES.includes(rol)) throw new HttpError(400, "Rol no válido");
    const nombre = typeof input?.name === "string" ? input.name.trim() : "";
    const { token, record } = await createToken(this.o.store, { tipo: "invitacion", email, oid: s.org.id, rol, invitadoPor: s.user.id, nombre });
    await this.o.bitacora(s.org.id, s.user.email, "persona invitada", `${email} (${rol})`);
    await this.enviar(record, token, s);
    return item(record);
  }

  /** Las invitaciones pendientes de la empresa: no aceptadas, no anuladas, no vencidas */
  async pendientes(orgId: string): Promise<Invitacion[]> {
    return (await listTokens(this.o.store, { tipo: "invitacion", oid: orgId })).map(item);
  }

  /** `POST team/invitations/:id/resend`: un enlace nuevo por 7 días más; el anterior deja de valer */
  async reenviar(s: Session, id: string): Promise<{ ok: true }> {
    const inv = await this.pendiente(s, id);
    if (await this.users.findOne({ email: inv.email })) throw new HttpError(409, YA_EXISTE);
    const { token, record } = await createToken(this.o.store, { tipo: "invitacion", email: inv.email, oid: s.org.id, rol: inv.rol, invitadoPor: s.user.id, nombre: inv.nombre });
    await this.enviar(record, token, s);
    return { ok: true };
  }

  /** `DELETE team/invitations/:id`: su enlace deja de valer */
  async anular(s: Session, id: string): Promise<{ ok: true }> {
    if (!(await revokeTokens(this.o.store, { tipo: "invitacion", oid: s.org.id, id }))) throw new HttpError(404, NO_EXISTE_INVITACION);
    return { ok: true };
  }

  /** `GET auth/invitation/:token`: lo que ve la persona invitada; un enlace que ya no sirve responde 410 */
  async datos(token: unknown): Promise<DatosInvitacion> {
    const inv = await readToken(this.o.store, "invitacion", token);
    const org = await this.empresa(inv);
    const invitador = inv.invitadoPor ? await this.users.get(inv.invitadoPor) : undefined;
    return { empresa: org.name, invitador: invitador?.name || SIN_DATO, rol: inv.rol as Role, email: inv.email };
  }

  /**
   * `POST auth/invitation/:token/accept`: crea a la persona en la empresa y con el rol de la invitación, con el correo
   * verificado, gasta el enlace y abre su sesión. Una contraseña corta o un correo que ya tiene cuenta no lo gastan.
   * `terminos`: la versión de los términos que la persona aceptó (RF-55); sin ella, la persona nace sin la clave.
   */
  async aceptar(
    token: unknown,
    input: { name?: unknown; password?: unknown },
    origen: { ip?: string; agente?: string } = {},
    terminos?: User["terminos"],
  ): Promise<{ token: string; session: Session }> {
    const inv = await readToken(this.o.store, "invitacion", token);
    const password = typeof input?.password === "string" ? input.password : "";
    if (password.length < 8) throw new HttpError(400, "La contraseña debe tener al menos 8 caracteres");
    if (await this.users.findOne({ email: inv.email })) throw new HttpError(409, YA_EXISTE);
    const org = await this.empresa(inv);
    const passwordHash = await hashPassword(password);
    const usada = await consumeToken(this.o.store, "invitacion", token);
    const nombre = (typeof input?.name === "string" ? input.name.trim() : "") || usada.nombre || usada.email.split("@")[0];
    return this.crearInvitado(org, usada, nombre, { passwordHash, ...(terminos ? { terminos } : {}) }, origen);
  }

  /**
   * Crea a la persona de una invitación ya gastada (empresa y rol de la invitación, correo verificado) y abre su sesión.
   * La usan `aceptar` (con su contraseña) y `aceptarConGoogle` (sin contraseña y con su `sub`).
   */
  private async crearInvitado(
    org: Org,
    usada: TokenGuardado,
    nombre: string,
    extra: { passwordHash: string; googleSub?: string; terminos?: User["terminos"] },
    origen: { ip?: string; agente?: string },
  ): Promise<{ token: string; session: Session }> {
    const user: User = { id: newId("usr_"), orgId: org.id, email: usada.email, name: nombre, role: usada.rol as Role, createdAt: nowIso(), correoVerificado: true, ...extra };
    await this.users.insert(user);
    return { token: await this.o.sesiones.crear(user, origen), session: { user: this.o.publico(user), org: sinPerfil(org) } };
  }

  /**
   * Vuelta de Google con una invitación y un correo sin cuenta (RF-50): solo si el correo de Google es el de la invitación
   * crea a la persona como `aceptar` (empresa y rol de la invitación, correo verificado, sin contraseña y con su `sub`),
   * gasta el enlace y abre su sesión. Una invitación vencida, anulada o de una empresa que ya no existe: `vencida`; otro
   * correo: `otro_correo`. En los dos casos no cambia nada. `terminos`: como en `aceptar` (RF-55).
   */
  async aceptarConGoogle(
    token: unknown,
    google: { sub: string; email: string; nombre?: string },
    origen: { ip?: string; agente?: string } = {},
    terminos?: User["terminos"],
  ): Promise<{ tipo: "sesion"; token: string; session: Session } | { tipo: "vencida" } | { tipo: "otro_correo" }> {
    try {
      const inv = await readToken(this.o.store, "invitacion", token);
      if (inv.email !== google.email) return { tipo: "otro_correo" };
      if (await this.users.findOne({ email: inv.email })) throw new HttpError(409, YA_EXISTE);
      const org = await this.empresa(inv);
      const usada = await consumeToken(this.o.store, "invitacion", token);
      const nombre = google.nombre || usada.nombre || usada.email.split("@")[0];
      return { tipo: "sesion", ...(await this.crearInvitado(org, usada, nombre, { passwordHash: "", googleSub: google.sub, ...(terminos ? { terminos } : {}) }, origen)) };
    } catch (e) {
      if (e instanceof HttpError && e.status === 410) return { tipo: "vencida" };
      throw e;
    }
  }

  /** `POST team/:id/reset-link`: envía al miembro un enlace para crear una contraseña nueva; la actual sigue valiendo */
  async enlaceRestablecer(s: Session, userId: string): Promise<{ ok: true }> {
    const u = await this.users.get(userId);
    if (!u || u.orgId !== s.org.id) throw new HttpError(404, NO_EXISTE_PERSONA);
    await enviarEnlaceRecuperacion(this.o.store, this.o.avisos, u);
    await this.o.bitacora(s.org.id, s.user.email, "acceso restablecido", u.email);
    return { ok: true };
  }

  /** Una invitación pendiente de la empresa de la sesión; la de otra empresa, vencida o inexistente: 404 */
  private async pendiente(s: Session, id: string): Promise<TokenGuardado> {
    const [inv] = await listTokens(this.o.store, { tipo: "invitacion", oid: s.org.id, id: String(id ?? "") });
    if (!inv) throw new HttpError(404, NO_EXISTE_INVITACION);
    return inv;
  }

  /** La empresa de la invitación; si ya no existe, el enlace no sirve */
  private async empresa(inv: TokenGuardado): Promise<Org> {
    const org = inv.oid ? await this.orgs.get(inv.oid) : undefined;
    if (!org) throw new HttpError(410, INVITACION_VENCIDA);
    return org;
  }

  /** El correo `invitacion` con su enlace; quien invita es quien la envía (al invitar o al reenviar) */
  private async enviar(r: { id: string; email: string; rol?: Role }, token: string, s: Session): Promise<void> {
    await this.o.avisos.emitir("invitacion", {
      orgId: s.org.id,
      email: r.email,
      invitador: s.user.name,
      empresa: s.org.name,
      rol: r.rol,
      enlace: tokenLink("invitacion", token),
      periodo: r.id,
    });
  }
}
