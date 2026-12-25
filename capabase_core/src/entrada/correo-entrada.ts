/**
 * Correo de entrada (#66 RF-69): cada empresa recibe una dirección propia e imposible de adivinar, a la que se reenvían
 * los correos con el borrador que se coteja. La app recibe el aviso del proveedor (`entrada/brevo.ts`) y nunca lee la
 * casilla de nadie. Sin `pack.inbound`, o sin `CORREO_ENTRADA_DOMINIO` y `CORREO_ENTRADA_SECRETO` (leídas en cada
 * petición), nada de esto existe y el borrador se sigue subiendo a mano en el cotejo.
 *
 * - Remitente autorizado (sin distinguir mayúsculas): el correo del campo `senderField` de un ítem del mantenedor
 *   `senderCatalog` de la empresa, o un miembro de la empresa con rol editor o admin y el correo verificado.
 * - Un mismo `MessageId` se procesa una sola vez por empresa: el id del registro sale de la empresa y el `MessageId`
 *   (RO-106), se confirma con una lectura antes de escribir y, dentro del proceso, un aviso repetido que llega mientras
 *   el primero sigue en curso (bajando el adjunto o cotejando) espera a ese primero y no coteja otra vez (`enCurso`).
 * - Con una sola coincidencia el motor coteja (con los datos de origen y el hecho de etapa) y avisa al responsable; sin
 *   adjunto, sin coincidencia o con varias, queda «Por asociar» y una persona decide. Los no asociados se borran a los
 *   30 días (tarea `limpieza`) y todo se borra con la baja de la empresa. El cuerpo del correo no se guarda.
 *
 * Es el único módulo que abre `direcciones_entrada` (global: la dirección lleva a su empresa) y `correos_entrada` (por
 * empresa, solo por `paraEmpresa`).
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Store } from "../store/store";
import { type FileStorage, joinRel } from "../storage/storage";
import type { CatalogItem, CompareMailOrigin, CompareResult, FieldDef, InboundMailConfig, InboxItem, InboxReason, Job, Pack, User } from "../types";
import { isSupported, readDocument } from "../readers";
import { HttpError, jobCode, nowIso, safeFileName } from "../util/misc";
import { normalizeText } from "../util/text";
import { cleanRut } from "../util/chile";
import { rutsInText } from "../ingreso/propuesta";
import { type CorreoAviso, bajarAdjunto } from "./brevo";

type Env = Record<string, string | undefined>;

/** La configuración vigente: la del pack y las dos variables; `null` = el correo de entrada no existe */
export interface ConfigEntrada {
  dominio: string;
  secreto: string;
  inbound: InboundMailConfig;
}

/** Un correo guardado en `correos_entrada` (sin el cuerpo) */
export interface CorreoGuardado {
  id: string;
  orgId: string;
  messageId: string;
  inReplyTo?: string;
  subject: string;
  /** `From.Address` tal como llegó */
  from: string;
  fromName?: string;
  /** `true` si pasó como remitente autorizado por ser miembro de la empresa */
  deMiembro: boolean;
  /** `ReplyTo.Address`, solo sin `deMiembro` */
  replyTo?: string;
  references?: string[];
  receivedAt: string;
  attachmentName: string | null;
  /** Ruta interna del adjunto en el almacenamiento de la empresa */
  attachmentPath?: string;
  status: "por_asociar" | "asociado";
  reason?: InboxReason;
  jobId?: string;
}

/** La dirección de una empresa: `id` = id de la empresa */
interface Direccion {
  id: string;
  token: string;
  createdAt: string;
}

export interface DepsEntrada {
  store: Store;
  storage: FileStorage;
  pack: Pick<Pack, "inbound" | "fields">;
  maxFileBytes: number;
  /** La empresa existe y su cuenta no está suspendida */
  cuentaActiva(orgId: string): Promise<boolean>;
  /**
   * Coteja el archivo en el trabajo con los datos de origen y el hecho de etapa; `por` = correo de la persona que asocia,
   * o `null` si el cotejo nace solo del correo (entonces el motor también avisa al responsable)
   */
  cotejar(job: Job, archivo: { name: string; data: Buffer }, origen: { mailId: string; correo: CompareMailOrigin }, por: string | null): Promise<CompareResult>;
}

/** Días que se guarda un correo sin asociar */
export const DIAS_POR_ASOCIAR = 30;
const DIA_MS = 86_400_000;
const NO_HAY_RUTA = "Ruta no encontrada";
const CORREO_NO_EXISTE = "El correo no existe";
const TRABAJO_NO_EXISTE = "No encontramos este documento";

const huella = (t: string) => createHash("sha256").update(t, "utf8").digest();
const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** `true` si `aguja` aparece en `pajar` como palabra o frase completa (ya normalizados) */
const comoPalabra = (pajar: string, aguja: string) => new RegExp(`(^|[^a-z0-9])${escapar(aguja)}($|[^a-z0-9])`).test(pajar);

/** La configuración leída del pack y del entorno en cada llamada */
export function configEntrada(pack: Pick<Pack, "inbound">, env: Env = process.env): ConfigEntrada | null {
  const dominio = (env.CORREO_ENTRADA_DOMINIO ?? "").trim().toLowerCase();
  const secreto = (env.CORREO_ENTRADA_SECRETO ?? "").trim();
  return pack.inbound && dominio && secreto ? { dominio, secreto, inbound: pack.inbound } : null;
}

/** Id determinista del registro de un correo: la misma empresa y el mismo `MessageId` dan el mismo id */
function idCorreo(orgId: string, messageId: string): string {
  return `cin_${createHash("sha256").update(`${orgId}|${messageId}`, "utf8").digest("hex").slice(0, 32)}`;
}

/** Los datos de origen que lleva el cotejo, con los nombres de `CompareMailOrigin` y sin claves vacías */
function origenDe(r: Pick<CorreoGuardado, "messageId" | "subject" | "from" | "deMiembro" | "replyTo" | "references">): CompareMailOrigin {
  return {
    messageId: r.messageId,
    asunto: r.subject,
    de: r.from,
    ...(r.deMiembro ? { deMiembro: true as const } : r.replyTo ? { responderA: r.replyTo } : {}),
    ...(r.references?.length ? { referencias: r.references } : {}),
  };
}

const aItem = (r: CorreoGuardado): InboxItem => ({
  id: r.id,
  from: r.from,
  subject: r.subject,
  receivedAt: r.receivedAt,
  attachmentName: r.attachmentName,
  reason: r.reason ?? "sin_coincidencia",
});

export class CorreoEntrada {
  /** Correos que este proceso está procesando, por id de registro: un aviso repetido espera al primero */
  private enCurso = new Map<string, Promise<void>>();

  constructor(private d: DepsEntrada) {}

  private get direcciones() {
    return this.d.store.collection<Direccion>("direcciones_entrada");
  }
  private correos(orgId: string) {
    return this.d.store.paraEmpresa(orgId).collection<CorreoGuardado>("correos_entrada");
  }

  /** La configuración vigente; sin ella, 404 «Ruta no encontrada» */
  exigirConfig(): ConfigEntrada {
    const cfg = configEntrada(this.d.pack);
    if (!cfg) throw new HttpError(404, NO_HAY_RUTA);
    return cfg;
  }

  /** El secreto de la ruta del aviso, comparado en tiempo constante sobre sus huellas; si no calza, 404 */
  exigirSecreto(dado: string): ConfigEntrada {
    const cfg = this.exigirConfig();
    if (!timingSafeEqual(huella(dado ?? ""), huella(cfg.secreto))) throw new HttpError(404, NO_HAY_RUTA);
    return cfg;
  }

  /** La dirección de la empresa: se crea la primera vez y después es siempre la misma */
  async direccion(orgId: string): Promise<string> {
    const cfg = this.exigirConfig();
    let d = await this.direcciones.get(orgId);
    if (!d) {
      try {
        await this.direcciones.insert({ id: orgId, token: randomBytes(16).toString("hex"), createdAt: nowIso() });
      } catch (e) {
        if (!/Duplicado/.test(String((e as Error)?.message))) throw e;
      }
      d = (await this.direcciones.get(orgId))!;
    }
    return `${d.token}@${cfg.dominio}`;
  }

  /** `GET inbox`: la dirección y los correos «Por asociar», del más nuevo al más viejo */
  async listar(orgId: string): Promise<{ address: string; items: InboxItem[] }> {
    const address = await this.direccion(orgId);
    const items = (await this.correos(orgId).find({ status: "por_asociar" })).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).map(aItem);
    return { address, items };
  }

  /** La empresa de la primera dirección con el dominio configurado que corresponde a una empresa */
  private async empresaDe(destinatarios: string[], dominio: string): Promise<string | null> {
    for (const dir of destinatarios) {
      const [local, dom] = [dir.slice(0, dir.lastIndexOf("@")), dir.slice(dir.lastIndexOf("@") + 1)].map((x) => x.trim().toLowerCase());
      if (!local || dom !== dominio || !dir.includes("@")) continue;
      const d = await this.direcciones.findOne({ token: local });
      if (d) return d.id;
    }
    return null;
  }

  /** Si el remitente está autorizado: `"mantenedor"`, `"miembro"` o `null` */
  private async remitente(orgId: string, de: string, inbound: InboundMailConfig): Promise<"mantenedor" | "miembro" | null> {
    const correo = de.trim().toLowerCase();
    if (!correo) return null;
    const items = await this.d.store.paraEmpresa(orgId).collection<CatalogItem>("catalog_items").find({ catalogId: inbound.senderCatalog });
    if (items.some((i) => String(i.data?.[inbound.senderField] ?? "").trim().toLowerCase() === correo)) return "mantenedor";
    const personas = await this.d.store.collection<User>("users").find({ orgId });
    const miembro = personas.find((u) => u.email.trim().toLowerCase() === correo && (u.role === "editor" || u.role === "admin") && u.correoVerificado !== false);
    return miembro ? "miembro" : null;
  }

  /** Los trabajos que pueden recibir el correo: no archivados, de una plantilla de `inbound.templates` y con datos */
  private async candidatas(orgId: string, inbound: InboundMailConfig): Promise<Job[]> {
    const jobs = await this.d.store.paraEmpresa(orgId).collection<Job>("jobs").find();
    return jobs.filter((j) => !j.archivedAt && inbound.templates.includes(j.templateId) && Object.keys(j.fields ?? {}).length > 0);
  }

  /** Si el trabajo corresponde al correo: su identificador como palabra, o un valor de `matchFields` en el adjunto */
  private coincide(job: Job, inbound: InboundMailConfig, t: { asunto: string; cuerpo: string; adjunto: string }): boolean {
    const codigo = jobCode(job.id).toLowerCase();
    if ([t.asunto, t.cuerpo, t.adjunto].some((x) => comoPalabra(normalizeText(x), codigo))) return true;
    const adjunto = normalizeText(t.adjunto);
    const ruts = rutsInText(t.adjunto);
    const defs = new Map<string, FieldDef>(this.d.pack.fields.map((f) => [f.key, f]));
    for (const key of inbound.matchFields) {
      const valor = job.fields?.[key]?.value;
      if (!valor) continue;
      if (defs.get(key)?.type === "rut") {
        const limpio = cleanRut(valor);
        if (limpio && ruts.has(limpio)) return true;
      } else {
        const v = normalizeText(valor);
        if (v.length >= 3 && comoPalabra(adjunto, v)) return true;
      }
    }
    return false;
  }

  /**
   * `POST entrada/correo/:secreto`, después del secreto, el tope y el JSON: procesa cada correo. Lo que no pasa
   * (destinatario desconocido, remitente no autorizado, sin `MessageId`, ya recibido o cuenta no activa) se ignora sin
   * escribir. Una descarga que falla lanza antes de escribir nada de ese correo, para que el proveedor reintente
   */
  async recibir(correos: CorreoAviso[]): Promise<void> {
    const cfg = this.exigirConfig();
    const clave = (process.env.BREVO_API_KEY ?? "").trim();
    for (const c of correos) {
      if (!c.messageId) continue;
      const orgId = await this.empresaDe(c.destinatarios, cfg.dominio);
      if (!orgId) continue;
      const tipo = await this.remitente(orgId, c.de, cfg.inbound);
      if (!tipo) continue;
      const id = idCorreo(orgId, c.messageId);
      // proceso único por id: un reintento del mismo correo mientras el primero sigue en curso lo espera y no coteja
      // otra vez; si el primero falla, su error sale aquí también y el proveedor reintenta
      const previo = this.enCurso.get(id);
      if (previo) {
        await previo;
        continue;
      }
      const curso = this.procesar(cfg, clave, c, orgId, tipo, id);
      this.enCurso.set(id, curso);
      try {
        await curso;
      } finally {
        this.enCurso.delete(id);
      }
    }
  }

  /** Un correo ya ubicado en su empresa y con remitente autorizado: lo guarda y, con una sola coincidencia, lo coteja */
  private async procesar(cfg: ConfigEntrada, clave: string, c: CorreoAviso, orgId: string, tipo: "mantenedor" | "miembro", id: string): Promise<void> {
    if (await this.correos(orgId).get(id)) return;
    if (!(await this.d.cuentaActiva(orgId))) return;

    // el primer adjunto que el cotejo admite; grande, sin clave para bajarlo o más largo al bajarlo: «sin adjunto»
    const elegido = c.adjuntos.find((a) => isSupported(safeFileName(a.nombre)));
    let archivo: { name: string; data: Buffer } | null = null;
    if (elegido && elegido.largo <= this.d.maxFileBytes && clave) {
      const data = await bajarAdjunto(elegido.token, clave, this.d.maxFileBytes);
      if (data) archivo = { name: safeFileName(elegido.nombre), data };
    }

    const r: CorreoGuardado = {
      id,
      orgId,
      messageId: c.messageId,
      ...(c.inReplyTo ? { inReplyTo: c.inReplyTo } : {}),
      subject: c.asunto,
      from: c.de,
      ...(c.nombreDe ? { fromName: c.nombreDe } : {}),
      deMiembro: tipo === "miembro",
      ...(tipo !== "miembro" && c.responderA ? { replyTo: c.responderA } : {}),
      ...(c.referencias?.length ? { references: c.referencias } : {}),
      receivedAt: nowIso(),
      attachmentName: archivo?.name ?? null,
      status: "por_asociar",
    };

    let elegida: Job | null = null;
    if (!archivo) r.reason = "sin_adjunto";
    else {
      const leido = (await readDocument(archivo.data, archivo.name)).text ?? "";
      const coinciden = (await this.candidatas(orgId, cfg.inbound)).filter((j) => this.coincide(j, cfg.inbound, { asunto: c.asunto, cuerpo: c.texto, adjunto: leido }));
      if (coinciden.length === 1) elegida = coinciden[0];
      else r.reason = coinciden.length ? "varias" : "sin_coincidencia";
      r.attachmentPath = joinRel("orgs", orgId, "correos", id, archivo.name);
      await this.d.storage.put(r.attachmentPath, archivo.data);
    }
    if (elegida && archivo) {
      try {
        await this.d.cotejar(elegida, archivo, { mailId: id, correo: origenDe(r) }, null);
        r.status = "asociado";
        r.jobId = elegida.id;
      } catch (e) {
        // un adjunto que el cotejo no puede leer queda para que una persona decida
        if (!(e instanceof HttpError)) throw e;
        r.reason = "sin_coincidencia";
      }
    }
    try {
      await this.correos(orgId).insert(r);
    } catch (e) {
      if (!/Duplicado/.test(String((e as Error)?.message))) throw e;
    }
  }

  /** Un correo «Por asociar» de la empresa; lo ajeno, lo inexistente o lo ya asociado, 404 */
  private async porAsociar(orgId: string, id: string): Promise<CorreoGuardado> {
    const r = await this.correos(orgId).get(id);
    if (!r || r.status !== "por_asociar") throw new HttpError(404, CORREO_NO_EXISTE);
    return r;
  }

  /**
   * `POST inbox/:id/associate` (rol y cuenta los exige el motor antes): con adjunto, coteja como la persona `por` y
   * devuelve el cotejo; sin adjunto, solo asocia
   */
  async asociar(orgId: string, id: string, jobId: unknown, por: string): Promise<{ jobId: string; comparison: CompareResult | null }> {
    this.exigirConfig();
    const r = await this.porAsociar(orgId, id);
    const job = typeof jobId === "string" && jobId ? await this.d.store.paraEmpresa(orgId).collection<Job>("jobs").get(jobId) : undefined;
    if (!job) throw new HttpError(404, TRABAJO_NO_EXISTE);
    let comparison: CompareResult | null = null;
    if (r.attachmentPath && r.attachmentName) {
      const data = await this.d.storage.get(r.attachmentPath);
      comparison = await this.d.cotejar(job, { name: r.attachmentName, data }, { mailId: r.id, correo: origenDe(r) }, por);
    }
    await this.correos(orgId).update(r.id, (x) => {
      x.status = "asociado";
      x.jobId = job.id;
      delete x.reason;
    });
    return { jobId: job.id, comparison };
  }

  /** `DELETE inbox/:id` (rol y cuenta los exige el motor antes): borra el correo y su adjunto, sin vuelta atrás */
  async descartar(orgId: string, id: string): Promise<void> {
    this.exigirConfig();
    const r = await this.porAsociar(orgId, id);
    await this.borrar(orgId, r);
  }

  private async borrar(orgId: string, r: CorreoGuardado): Promise<void> {
    await this.d.storage.remove(joinRel("orgs", orgId, "correos", r.id)).catch(() => undefined);
    await this.correos(orgId).remove(r.id);
  }

  /** Tarea `limpieza`: borra los «Por asociar» con más de 30 días desde su recepción, con su adjunto */
  async borrarViejos(ahora: Date = new Date()): Promise<number> {
    const limite = new Date(ahora.getTime() - DIAS_POR_ASOCIAR * DIA_MS).toISOString();
    let borrados = 0;
    for (const d of await this.direcciones.find()) {
      for (const r of await this.correos(d.id).find({ status: "por_asociar" }, (x) => x.receivedAt < limite)) {
        await this.borrar(d.id, r);
        borrados += 1;
      }
    }
    return borrados;
  }

  /** Baja de la empresa: sus correos, sus adjuntos y su dirección */
  async borrarDeEmpresa(orgId: string): Promise<void> {
    for (const r of await this.correos(orgId).find()) await this.borrar(orgId, r);
    await this.direcciones.remove(orgId);
  }
}
