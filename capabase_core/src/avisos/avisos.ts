/**
 * Registro de avisos (Spec RF-25): `emitir(evento, datos)` deja un aviso por destinatario y canal (app, correo) en la
 * colección `avisos`, sin duplicar (clave evento + empresa + persona + período), y hace el primer envío de cada correo.
 * `reintentar(ahora)` (la tarea horaria de RF-28) reenvía los correos pendientes con esperas de 1, 2, 4, 8 y 16 h;
 * después quedan `fallido`. Los correos con token (verificar correo, recuperar contraseña, invitación) no guardan el
 * enlace y no se reintentan (respuesta INT-1 · P7). A quién va, por dónde y con qué texto lo dice el catálogo
 * (RF-29); las preferencias de cada persona, RF-27. La colección solo se abre por `paraEmpresa`.
 */
import type { Store } from "../store/store";
import type { AvisoConsola, Org, User } from "../types";
import { HttpError, nowIso, sha256 } from "../util/misc";
import type { CanalAviso, CatalogoAvisos, EntradaCatalogo } from "./catalogo";
import { type Correo, botonCorreo, htmlCorreo } from "./correo";
import { Preferencias, recibeCorreo } from "./preferencias";
import { armarTexto } from "./textos";

export type EstadoAviso = "pendiente" | "enviado" | "fallido" | "leido";

/** Un registro de la colección `avisos` (diseño §3). Fechas ISO 8601 en UTC */
export interface Aviso {
  id: string;
  orgId: string;
  /** La persona destinataria; un invitado sin cuenta no tiene */
  uid?: string;
  /** El operador destinatario (destinatario `operadores`): su id, nunca su correo (respuesta RF-20 · P2) */
  operadorId?: string;
  evento: string;
  canal: CanalAviso;
  /** app: `enviado` hasta que se lee (`leido`) · correo: `pendiente`, `enviado` o `fallido` */
  estado: EstadoAviso;
  /** Envíos de correo intentados (el primero incluido) */
  intentos: number;
  asunto: string;
  /** El texto del aviso; en un correo con token, con `{enlace}` en lugar del enlace */
  cuerpo: string;
  /** Huella de evento + empresa + persona + período: la misma emisión no se repite */
  clave: string;
  creado: string;
  enviado?: string;
  error?: string;
  /** Correo pendiente: desde cuándo se puede volver a intentar */
  proximoIntento?: string;
  /** Correo sin token con botón: el enlace, para que el reintento lleve el mismo botón */
  enlace?: string;
}

/** Lo que ve la persona en `GET notifications` */
export type AvisoApp = Pick<Aviso, "id" | "evento" | "estado" | "asunto" | "cuerpo" | "creado">;

/** Lo que ve el operador de un aviso: el registro del envío, nunca su asunto, su cuerpo, su clave ni su enlace */
const vistaConsola = (r: Aviso): AvisoConsola => ({
  id: r.id,
  fecha: r.creado,
  evento: r.evento,
  canal: r.canal,
  estado: r.estado,
  intentos: r.intentos,
  ...(r.error ? { error: r.error } : {}),
});

/**
 * Datos de una emisión: `orgId` y `periodo` (lo pone quien emite; un evento sin período natural pasa uno propio de
 * cada ocurrencia) siempre; `uid` (destinatario `usuario`, o un solo admin de un evento de `admins`) o `email`
 * (`invitado`); `enlace` y el resto son las
 * variables del texto. `periodo` es a la vez el período de la clave y la variable `{periodo}` del texto, salvo que
 * venga `periodoTexto`: entonces esa es la variable y `periodo` queda solo para la clave (respuesta RF-18 · P2).
 * `producto` no se toma de aquí: es el del módulo.
 */
export type DatosAviso = Record<string, unknown>;

/** Un operador de la plataforma como lo necesita el destinatario `operadores` (de `Operadores.listar()`) */
export type OperadorAviso = { id: string; email: string; activo: boolean };

export interface OpcionesAvisos {
  store: Store;
  correo: Correo;
  catalogo: CatalogoAvisos;
  /** `{producto}` de todo texto y del HTML del correo (`pack.branding.productName`) */
  producto: string;
  /** Los operadores de la plataforma (el motor pasa `Operadores.listar`, único que abre su colección); sin ella, ninguno */
  operadores?: () => Promise<OperadorAviso[]>;
}

const AVISOS = "avisos";
/** Eventos cuyo enlace lleva un token de un solo uso (RF-09): no se guarda ni se reintenta */
const CON_TOKEN = new Set(["verificar_correo", "recuperar_contrasena", "invitacion"]);
/** El primer envío más 5 reintentos */
const MAX_INTENTOS = 6;
const HORA_MS = 3_600_000;
/** Mismo 404 que da un registro inexistente: un aviso ajeno no se distingue de uno que no existe */
const NO_EXISTE = "No encontramos lo que buscas";
/** Reintento de un correo a un operador que ya no existe o está inactivo (respuesta RF-20 · P2) */
const OPERADOR_INACTIVO = "El operador ya no está activo";

interface Destinatario {
  uid?: string;
  operadorId?: string;
  email: string;
  preferencias?: Record<string, boolean>;
}

export class Avisos {
  readonly preferencias: Preferencias;
  private store: Store;
  private correo: Correo;
  private catalogo: CatalogoAvisos;
  private producto: string;
  private operadores: () => Promise<OperadorAviso[]>;

  constructor(o: OpcionesAvisos) {
    this.store = o.store;
    this.correo = o.correo;
    this.catalogo = o.catalogo;
    this.producto = o.producto;
    this.operadores = o.operadores ?? (async () => []);
    this.preferencias = new Preferencias(o.store, o.catalogo);
  }

  /** El correo actual de un operador activo, por su id; `undefined` si ya no existe o está inactivo */
  private async correoDeOperador(id: string): Promise<string | undefined> {
    const op = (await this.operadores()).find((x) => x.id === id);
    return op?.activo ? op.email : undefined;
  }

  private col(orgId: string) {
    return this.store.paraEmpresa(orgId).collection<Aviso>(AVISOS);
  }

  private get users() {
    return this.store.collection<User>("users");
  }

  /**
   * Crea los avisos de un evento y envía sus correos. Un evento fuera del catálogo o una persona de otra empresa
   * rechazan sin crear nada; un correo que falla no rechaza (queda `pendiente`, o `fallido` si lleva token).
   */
  async emitir(evento: string, datos: DatosAviso): Promise<void> {
    if (!Object.hasOwn(this.catalogo, evento)) throw new Error(`El evento de aviso «${evento}» no está en el catálogo`);
    const entrada = this.catalogo[evento];
    const orgId = String(datos.orgId ?? "");
    const periodo = String(datos.periodo ?? "");
    if (!orgId || !periodo) throw new Error("Un aviso necesita la empresa (orgId) y su período (periodo)");
    const destinatarios = await this.destinatarios(entrada, datos, orgId);

    const { periodoTexto, ...resto } = datos;
    const vars = { ...resto, ...(periodoTexto !== undefined ? { periodo: periodoTexto } : {}), producto: this.producto };
    const texto = armarTexto(entrada, vars);
    const conToken = CON_TOKEN.has(evento);
    const enlace = typeof datos.enlace === "string" && datos.enlace ? datos.enlace : undefined;
    // lo que se guarda: en un correo con token, el texto con `{enlace}` en lugar del enlace
    const guardado = conToken ? armarTexto(entrada, { ...vars, enlace: "{enlace}" }) : texto;

    for (const d of destinatarios) {
      const quien = d.uid ?? (d.operadorId ? `operador:${d.operadorId}` : `correo:${d.email.toLowerCase()}`);
      const clave = sha256(`${evento}|${orgId}|${quien}|${periodo}`);
      for (const canal of entrada.canales) {
        if (canal === "app" && !d.uid) continue;
        if (canal === "correo" && !recibeCorreo(this.catalogo, evento, d.preferencias)) continue;
        const creado = nowIso();
        const reg: Aviso = {
          id: `av_${sha256(`${clave}|${canal}`).slice(0, 32)}`,
          orgId,
          ...(d.uid ? { uid: d.uid } : {}),
          ...(d.operadorId ? { operadorId: d.operadorId } : {}),
          evento,
          canal,
          estado: canal === "app" ? "enviado" : "pendiente",
          intentos: 0,
          asunto: guardado.asunto,
          cuerpo: guardado.cuerpo,
          clave,
          creado,
          ...(canal === "correo" ? { proximoIntento: creado } : {}),
          ...(canal === "correo" && enlace && !conToken ? { enlace } : {}),
        };
        if (!(await this.crear(reg))) continue; // ya estaba: la misma clave no se repite ni se reenvía
        if (canal === "correo") await this.enviarRegistro(reg, d.email, new Date(), { texto: texto.cuerpo, enlace });
      }
    }
  }

  /** Inserta el registro; `false` si ya existía (también si otra emisión igual lo insertó al mismo tiempo) */
  private async crear(reg: Aviso): Promise<boolean> {
    const col = this.col(reg.orgId);
    if (await col.get(reg.id)) return false;
    try {
      await col.insert(reg);
      return true;
    } catch (e) {
      if (/Duplicado/.test(String((e as Error)?.message))) return false;
      throw e;
    }
  }

  private async destinatarios(entrada: EntradaCatalogo, datos: DatosAviso, orgId: string): Promise<Destinatario[]> {
    const deUsuario = (u: User): Destinatario => ({ uid: u.id, email: u.email, preferencias: u.preferenciasAvisos });
    switch (entrada.destinatarios) {
      case "admins": {
        const admins = await this.users.find({ orgId, role: "admin" });
        if (datos.uid === undefined) return admins.map(deUsuario);
        // con `uid`, solo ese admin (respuesta RF-33 · P4); si no es admin de esa empresa, nada se crea
        const uno = admins.find((u) => u.id === String(datos.uid));
        if (!uno) throw new Error("La persona del aviso no es admin de esa empresa");
        return [deUsuario(uno)];
      }
      case "usuario": {
        const u = datos.uid ? await this.users.get(String(datos.uid)) : undefined;
        if (!u || u.orgId !== orgId) throw new Error("La persona del aviso no es de esa empresa");
        return [deUsuario(u)];
      }
      case "invitado": {
        const email = String(datos.email ?? "").trim();
        if (!email) throw new Error("El aviso a un invitado necesita su correo");
        return [{ email }];
      }
      // los operadores activos de la plataforma; el registro guarda su id, nunca su correo (respuesta RF-20 · P2)
      case "operadores":
        return (await this.operadores()).filter((o) => o.activo).map((o) => ({ operadorId: o.id, email: o.email }));
    }
  }

  /**
   * Envía el correo de un registro y anota el resultado: única función que arma el HTML (con el botón del evento y el
   * producto) y envía; la usan `emitir` y `reintentar`. `texto` y `enlace` del primer envío pueden no estar guardados
   * (correo con token); en un reintento salen del registro.
   */
  private async enviarRegistro(reg: Aviso, para: string, ahora: Date, primer?: { texto: string; enlace?: string }, manual = false): Promise<void> {
    const texto = primer?.texto ?? reg.cuerpo;
    const enlace = primer ? primer.enlace : reg.enlace;
    const html = htmlCorreo(reg.asunto, texto, botonCorreo(reg.evento, enlace, this.producto), this.producto);
    let error: string | undefined;
    try {
      await this.correo.enviar({ para, asunto: reg.asunto, texto, html });
    } catch (e) {
      error = (e instanceof Error && e.message ? e.message : "El envío falló").slice(0, 300);
    }
    await this.col(reg.orgId).update(reg.id, (x) => {
      x.intentos += 1;
      if (!error) {
        x.estado = "enviado";
        x.enviado = ahora.toISOString();
        delete x.error;
        delete x.proximoIntento;
      } else if (manual || CON_TOKEN.has(x.evento) || x.intentos >= MAX_INTENTOS) {
        // un reintento manual desde la consola que falla deja el aviso `fallido`: no vuelve a la cola horaria
        x.estado = "fallido";
        x.error = error;
        delete x.proximoIntento;
      } else {
        x.estado = "pendiente";
        x.error = error;
        x.proximoIntento = new Date(ahora.getTime() + 2 ** (x.intentos - 1) * HORA_MS).toISOString();
      }
    });
  }

  /** Deja un correo `fallido` sin enviarlo */
  private async descartar(reg: Aviso, error: string): Promise<void> {
    await this.col(reg.orgId).update(reg.id, (x) => {
      x.estado = "fallido";
      x.error = error;
      delete x.proximoIntento;
    });
  }

  /**
   * Reenvía los correos `pendiente` de toda empresa cuya espera venció en `ahora`. Devuelve cuántos intentó.
   * La llama la tarea horaria (RF-28).
   */
  async reintentar(ahora: Date = new Date()): Promise<{ intentados: number }> {
    let intentados = 0;
    for (const org of await this.store.collection<Org>("orgs").find()) {
      for (const r of await this.col(org.id).find({ canal: "correo", estado: "pendiente" })) {
        if (r.proximoIntento && Date.parse(r.proximoIntento) > ahora.getTime()) continue;
        // un correo con token que no alcanzó su primer envío no tiene el enlace: no se puede reenviar
        if (CON_TOKEN.has(r.evento)) {
          await this.descartar(r, "El enlace de un solo uso no se guarda: no se reintenta");
          continue;
        }
        // un correo a un operador va a su correo actual, por su id; si ya no está activo, no se envía
        if (r.operadorId) {
          const para = await this.correoDeOperador(r.operadorId);
          if (!para) await this.descartar(r, OPERADOR_INACTIVO);
          else {
            await this.enviarRegistro(r, para, ahora);
            intentados++;
          }
          continue;
        }
        const u = r.uid ? await this.users.get(r.uid) : undefined;
        if (!u || u.orgId !== org.id) {
          await this.descartar(r, "La persona ya no está en la empresa");
          continue;
        }
        await this.enviarRegistro(r, u.email, ahora);
        intentados++;
      }
    }
    return { intentados };
  }

  // ───────────────────────── canal app ─────────────────────────

  /** `GET notifications`: los avisos de la app de la persona, del más nuevo al más viejo, y cuántos no leyó */
  async listar(orgId: string, uid: string): Promise<{ items: AvisoApp[]; unread: number }> {
    const regs = (await this.col(orgId).find({ uid, canal: "app" })).sort((a, b) => b.creado.localeCompare(a.creado));
    return {
      items: regs.map(({ id, evento, estado, asunto, cuerpo, creado }) => ({ id, evento, estado, asunto, cuerpo, creado })),
      unread: regs.filter((r) => r.estado !== "leido").length,
    };
  }

  /** Marca leído un aviso de la app de la persona; uno de otra persona o de otra empresa responde 404 */
  async marcarLeido(orgId: string, uid: string, id: string): Promise<void> {
    await this.col(orgId).update(id, (x) => {
      if (x.uid !== uid || x.canal !== "app") throw new HttpError(404, NO_EXISTE);
      x.estado = "leido";
    });
  }

  async marcarTodosLeidos(orgId: string, uid: string): Promise<void> {
    for (const r of await this.col(orgId).find({ uid, canal: "app" })) {
      if (r.estado !== "leido") await this.marcarLeido(orgId, uid, r.id);
    }
  }

  // ───────────────────────── consola del operador (RF-15, RF-16) ─────────────────────────

  /** Los avisos de una empresa para el detalle de la consola: los `limite` más recientes, sin asunto, cuerpo ni clave */
  async paraConsola(orgId: string, limite = 100): Promise<AvisoConsola[]> {
    const regs = (await this.col(orgId).find()).sort((a, b) => b.creado.localeCompare(a.creado));
    return regs.slice(0, limite).map(vistaConsola);
  }

  /** `GET plataforma/notifications`: los avisos de todas las empresas (filtro `estado`), con el nombre de su empresa */
  async deTodas(filtro: { estado?: string } = {}): Promise<Array<AvisoConsola & { orgId: string; empresa: string }>> {
    const out: Array<AvisoConsola & { orgId: string; empresa: string }> = [];
    for (const org of await this.store.collection<Org>("orgs").find()) {
      const regs = await this.col(org.id).find(filtro.estado ? { estado: filtro.estado } : {});
      for (const r of regs) out.push({ ...vistaConsola(r), orgId: org.id, empresa: org.name });
    }
    return out.sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  /**
   * `POST plataforma/notifications/:id/retry`: vuelve a enviar un correo `fallido` por la misma función de envío (con el
   * botón y el producto). Si sale, queda `enviado`; si falla, sigue `fallido` con el error nuevo. Inexistente → 404; que
   * no es de correo, no está `fallido`, lleva token (no se guarda) o su persona ya no está → 409. Devuelve su empresa.
   */
  async reintentarFallido(id: string): Promise<{ orgId: string; estado: EstadoAviso }> {
    let reg: Aviso | undefined;
    for (const org of await this.store.collection<Org>("orgs").find()) {
      reg = await this.col(org.id).get(id);
      if (reg) break;
    }
    if (!reg) throw new HttpError(404, "El aviso no existe");
    if (reg.canal !== "correo" || reg.estado !== "fallido") throw new HttpError(409, "Solo se reintenta un correo fallido");
    if (CON_TOKEN.has(reg.evento) || reg.evento === "alta_operador") throw new HttpError(409, "Un correo con enlace de un solo uso no se reintenta: se pide de nuevo");
    let para: string | undefined;
    if (reg.operadorId) {
      para = await this.correoDeOperador(reg.operadorId);
      if (!para) {
        // queda `fallido` con el motivo y responde lo mismo (respuesta RF-20 · P2)
        await this.descartar(reg, OPERADOR_INACTIVO);
        throw new HttpError(409, OPERADOR_INACTIVO);
      }
    } else {
      const u = reg.uid ? await this.users.get(reg.uid) : undefined;
      if (!u || u.orgId !== reg.orgId) throw new HttpError(409, "La persona ya no está en la empresa");
      para = u.email;
    }
    await this.enviarRegistro(reg, para, new Date(), undefined, true);
    const despues = await this.col(reg.orgId).get(reg.id);
    return { orgId: reg.orgId, estado: despues?.estado ?? reg.estado };
  }

  /** La baja de la empresa borra todos sus avisos (respuesta RF-25 · P2) */
  async borrarDeEmpresa(orgId: string): Promise<void> {
    const col = this.col(orgId);
    for (const r of await col.find()) await col.remove(r.id);
  }
}
