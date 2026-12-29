/**
 * Trabajo nocturno (Spec RF-80 · RN-11 · ADR-050): apagado por omisión, el operador lo habilita por empresa (la acción
 * vive en `plataforma/acciones.ts`). La empresa habilitada deja operaciones «Para la noche» en una lista ordenada que
 * marca, ordena y quita en una sola llamada (`PUT night`); una operación con insumos exigidos que faltan
 * (`pack.missingInputs`) no entra y la respuesta dice cuáles. La tarea horaria `noche` (RF-28) tiene dos momentos:
 *
 * - De 22:00 a 05:59 de Santiago (S1) procesa, empresa por empresa y en el orden de su lista, lo marcado: el motor lo lee y
 *   lo valida como `process` y le deja la vista previa «Borrador sin revisar» fuera de `outputs`, que no se descarga ni
 *   llega a la carpeta (RN-11). Cada operación queda con su resultado (`lista`, `con_alertas` o `no_procesada`, S3).
 * - De 06:00 a 21:59, lo marcado antes de las 06:00 de ese día que sigue en la lista pasa al camino de día (`process`, la
 *   cola de RF-79) como `no_procesada` (S2), y a cada persona que marcó le llega el correo `resumen_noche` de la noche
 *   anterior (respuesta RF-80 · P2), una vez por noche (el período del aviso es la noche).
 *
 * Quién marcó una operación queda en `noche.marcadaPor` mientras está en la lista; cuando la noche (o el paso a la cola de
 * día) la toma, queda como autor de su línea `proceso iniciado` con el detalle `trabajo nocturno`, y de ahí sale el
 * destinatario del resumen. La empresa sin habilitar o con la cuenta suspendida no se procesa.
 */
import type { Avisos } from "../avisos/avisos";
import { enlaceApp } from "../plataforma/acciones";
import type { Store } from "../store/store";
import { BORRADOR_SIN_REVISAR } from "../types";
import type { DocBlock, EstadoTrabajoNocturno, ItemNoche, Job, ListaNocheGuardada, Org, Pack, RenderContext, User } from "../types";
import { formatDateLong, santiagoDateTime } from "../util/chile";
import { HttpError, nowIso } from "../util/misc";

/** Motivo de lo que pasó a la cola de día a las 06:00 (respuesta RF-80 · P1) */
export const PASO_A_COLA_DE_DIA = "No alcanzó a procesarse en la noche y pasó a la cola de día.";
/** Detalle de la línea `proceso iniciado` cuando la toma la noche o el paso a la cola de día */
export const POR_LA_NOCHE = "trabajo nocturno";
/** Con el trabajo nocturno apagado, sus rutas no existen */
const NO_EXISTE = "Ruta no encontrada";
/** El 404 de un trabajo que no es de la empresa: el mismo de `GET jobs/:id` */
const SIN_TRABAJO = "No encontramos este documento";
/** Un cuerpo de `PUT night` sin la lista de ids: el error sin detalle de `client.ts` */
const ALGO_NO_SALIO = "Algo no salió bien. Inténtalo de nuevo.";
/** El enlace del resumen: Inicio, donde está «Resultado de la noche» */
const INICIO = "/inicio";
/** Primera hora de la noche y primera del día (S1) */
const HORA_NOCHE = 22;
const HORA_DIA = 6;

const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** ¿La empresa tiene el trabajo nocturno habilitado? Sin la marca, no */
export const nocheHabilitada = (org: Pick<Org, "trabajoNocturno"> | null | undefined): boolean => org?.trabajoNocturno?.habilitado === true;

/** El día anterior de una fecha `AAAA-MM-DD` */
export function diaAnterior(dia: string): string {
  const d = new Date(`${dia}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * El momento de la tarea en Santiago (S1): de noche, con la noche en curso (la fecha del día en que empezó: de 00 a 05
 * cuenta el día anterior); de día, con la fecha de hoy y la de la noche anterior. `null` si no es una fecha
 */
export function momentoNoche(ahora: Date): { fase: "noche"; noche: string } | { fase: "dia"; hoy: string; anoche: string } | null {
  const t = santiagoDateTime(ahora);
  if (!t) return null;
  const hora = Number(t.hora);
  if (hora >= HORA_NOCHE) return { fase: "noche", noche: t.dia };
  if (hora < HORA_DIA) return { fase: "noche", noche: diaAnterior(t.dia) };
  return { fase: "dia", hoy: t.dia, anoche: diaAnterior(t.dia) };
}

/** ¿Se marcó antes de las 06:00 de Santiago del día `hoy`? (S2: lo marcado de día espera la noche siguiente) */
export function marcadaAntesDelDia(marcadaEn: string, hoy: string): boolean {
  const t = santiagoDateTime(marcadaEn);
  if (!t) return false;
  return t.dia < hoy || (t.dia === hoy && Number(t.hora) < HORA_DIA);
}

/** Los bloques de la vista previa con la marca «Borrador sin revisar» al inicio y después de cada salto de página */
export function conMarca(bloques: DocBlock[]): DocBlock[] {
  const marca: DocBlock = { type: "notice", text: BORRADOR_SIN_REVISAR };
  const out: DocBlock[] = [marca];
  for (const b of bloques) {
    out.push(b);
    if (b.type === "pagebreak") out.push({ ...marca });
  }
  return out;
}

/** Quita las marcas «Para la noche» de las operaciones de una empresa (al deshabilitar, S4); el resultado se conserva */
export async function quitarMarcasDeNoche(store: Store, orgId: string): Promise<void> {
  const jobs = store.paraEmpresa(orgId).collection<Job>("jobs");
  for (const j of await jobs.find((x) => !!x.noche)) {
    await jobs
      .update(j.id, (x) => {
        delete x.noche;
      })
      .catch((e: unknown) => console.error(`[capabase] trabajo nocturno: no se pudo quitar la marca de ${j.id}: ${mensaje(e)}`));
  }
}

export interface DepsNoche {
  store: Store;
  pack: Pick<Pack, "missingInputs">;
  avisos: Pick<Avisos, "emitir">;
  /** La cuenta de la empresa no está suspendida */
  cuentaActiva: (orgId: string) => Promise<boolean>;
  /** Los ítems de mantenedor del trabajo, como `RenderContext.catalogs` */
  catalogos: (job: Job) => Promise<RenderContext["catalogs"]>;
  /** El motor lee y valida el trabajo de noche y le deja la vista previa y el resultado; `por` es el correo de quien lo marcó */
  procesarDeNoche: (job: Job, noche: string, por: string) => Promise<void>;
  /** El camino de día (`process` sin sesión, la cola de RF-79); `por` es el correo de quien lo marcó */
  procesarDeDia: (job: Job, por: string) => Promise<void>;
}

export class TrabajoNocturno {
  /** La corrida de la tarea en curso en este proceso: una hora larga no se monta con la siguiente */
  private corriendo = false;

  constructor(private d: DepsNoche) {}

  private jobs(orgId: string) {
    return this.d.store.paraEmpresa(orgId).collection<Job>("jobs");
  }

  private get orgs() {
    return this.d.store.collection<Org>("orgs");
  }

  private get users() {
    return this.d.store.collection<User>("users");
  }

  /** ¿La empresa lo tiene habilitado? */
  async habilitado(orgId: string): Promise<boolean> {
    return nocheHabilitada(await this.orgs.get(orgId));
  }

  /** Con el trabajo nocturno apagado, 404 «Ruta no encontrada» (las mutaciones y la vista previa no existen) */
  async exigirHabilitado(orgId: string): Promise<void> {
    if (!(await this.habilitado(orgId))) throw new HttpError(404, NO_EXISTE);
  }

  /** La lista ordenada de la empresa */
  private async lista(orgId: string): Promise<Job[]> {
    return (await this.jobs(orgId).find((x) => !!x.noche)).sort((a, b) => a.noche!.orden - b.noche!.orden || a.id.localeCompare(b.id));
  }

  private static item(j: Job): ItemNoche {
    return { jobId: j.id, nombre: j.name, orden: j.noche!.orden };
  }

  /** `GET night`: la lista (vacía si está apagado) y el resultado de la última noche con resultados (S4: se conserva) */
  async estado(orgId: string): Promise<EstadoTrabajoNocturno> {
    const habilitado = await this.habilitado(orgId);
    const cola = habilitado ? (await this.lista(orgId)).map(TrabajoNocturno.item) : [];
    const conResultado = await this.jobs(orgId).find((x) => !!x.nocheResultado);
    const ultima = conResultado.reduce<string | null>((max, j) => (!max || j.nocheResultado!.noche > max ? j.nocheResultado!.noche : max), null);
    if (!ultima) return { habilitado, cola, ultimaNoche: null };
    const deLaNoche = conResultado.filter((j) => j.nocheResultado!.noche === ultima).sort((a, b) => a.name.localeCompare(b.name, "es"));
    const de = (estado: string) => deLaNoche.filter((j) => j.nocheResultado!.estado === estado);
    return {
      habilitado,
      cola,
      ultimaNoche: {
        noche: ultima,
        listas: de("lista").map((j) => ({ jobId: j.id, nombre: j.name })),
        conAlertas: de("con_alertas").map((j) => ({ jobId: j.id, nombre: j.name, ...(j.nocheResultado!.motivo ? { motivo: j.nocheResultado!.motivo } : {}) })),
        noProcesadas: de("no_procesada").map((j) => ({ jobId: j.id, nombre: j.name, motivo: j.nocheResultado!.motivo ?? "" })),
      },
    };
  }

  /**
   * `PUT night` (el motor ya exigió la cuenta activa, el rol editor y el trabajo nocturno habilitado): reemplaza la lista
   * por `jobIds`, en ese orden. Un id que no es de la empresa responde 404 sin cambiar nada; una operación con insumos
   * exigidos que faltan no entra. Lo que ya estaba en la lista conserva quién y cuándo lo marcó; lo nuevo es de `uid`
   */
  async guardar(orgId: string, uid: string, jobIds: unknown): Promise<ListaNocheGuardada> {
    if (!Array.isArray(jobIds) || jobIds.some((x) => typeof x !== "string")) throw new HttpError(400, ALGO_NO_SALIO);
    const ids = [...new Set(jobIds as string[])];
    const pedidas: Job[] = [];
    for (const id of ids) {
      const j = await this.jobs(orgId).get(id);
      if (!j || j.orgId !== orgId) throw new HttpError(404, SIN_TRABAJO);
      pedidas.push(j);
    }
    const aceptadas: Job[] = [];
    const rechazadas: ListaNocheGuardada["rechazadas"] = [];
    for (const j of pedidas) {
      const faltan = this.d.pack.missingInputs ? this.d.pack.missingInputs(j, await this.d.catalogos(j)) : [];
      if (faltan.length) rechazadas.push({ jobId: j.id, nombre: j.name, faltan });
      else aceptadas.push(j);
    }
    const quedan = new Set(aceptadas.map((j) => j.id));
    for (const j of await this.lista(orgId)) {
      if (!quedan.has(j.id)) {
        await this.jobs(orgId).update(j.id, (x) => {
          delete x.noche;
        });
      }
    }
    const marcadaEn = nowIso();
    const cola: ItemNoche[] = [];
    for (const [i, j] of aceptadas.entries()) {
      const r = await this.jobs(orgId).update(j.id, (x) => {
        x.noche = { orden: i + 1, marcadaPor: x.noche?.marcadaPor ?? uid, marcadaEn: x.noche?.marcadaEn ?? marcadaEn };
      });
      cola.push(TrabajoNocturno.item(r));
    }
    return { cola, rechazadas };
  }

  /** La lista de la empresa, en su orden (para «Ahora») */
  async ordenadas(orgId: string): Promise<Job[]> {
    return this.lista(orgId);
  }

  /** El correo de quien marcó (`marcadaPor`) si sigue en la empresa; si no, «sistema» */
  private async correoDe(orgId: string, uid: string | undefined): Promise<string> {
    const u = uid ? await this.users.get(uid) : undefined;
    return u && u.orgId === orgId ? u.email : "sistema";
  }

  /** El cuerpo de la tarea `noche`: de noche procesa; de día pasa lo pendiente a la cola de día y avisa el resultado */
  async correr(ahora: Date): Promise<{ procesadas: number; aDia: number; avisos: number }> {
    const r = { procesadas: 0, aDia: 0, avisos: 0 };
    const m = momentoNoche(ahora);
    if (!m || this.corriendo) return r;
    this.corriendo = true;
    try {
      for (const org of await this.orgs.find()) {
        if (!nocheHabilitada(org)) continue;
        try {
          if (!(await this.d.cuentaActiva(org.id))) continue;
          if (m.fase === "noche") r.procesadas += await this.deNoche(org, m.noche);
          else {
            r.aDia += await this.aLaColaDeDia(org, m.hoy, m.anoche);
            r.avisos += await this.resumen(org, m.anoche);
          }
        } catch (e) {
          // una empresa que falla no detiene a las otras
          console.error(`[capabase] tarea noche: la empresa ${org.id} falló: ${mensaje(e)}`);
        }
      }
    } finally {
      this.corriendo = false;
    }
    return r;
  }

  /** Procesa en su orden lo marcado de la empresa; cada operación se relee antes (pudo salir de la lista mientras tanto) */
  private async deNoche(org: Org, noche: string): Promise<number> {
    let n = 0;
    for (const j of await this.lista(org.id)) {
      const actual = await this.jobs(org.id).get(j.id);
      if (!actual?.noche) continue;
      try {
        await this.d.procesarDeNoche(actual, noche, await this.correoDe(org.id, actual.noche.marcadaPor));
        n += 1;
      } catch (e) {
        console.error(`[capabase] tarea noche: la operación ${j.id} falló: ${mensaje(e)}`);
      }
    }
    return n;
  }

  /** Lo marcado antes de las 06:00 de hoy que sigue en la lista pasa al camino de día, en su orden, como no procesado */
  private async aLaColaDeDia(org: Org, hoy: string, anoche: string): Promise<number> {
    let n = 0;
    for (const j of await this.lista(org.id)) {
      if (!marcadaAntesDelDia(j.noche!.marcadaEn, hoy)) continue;
      // se relee: pudo salir de la lista o empezar a leerse mientras tanto, y entonces no se anota como no procesada
      const actual = await this.jobs(org.id).get(j.id);
      if (!actual?.noche || actual.status === "extrayendo" || actual.status === "generando") continue;
      let motivo = PASO_A_COLA_DE_DIA;
      try {
        await this.d.procesarDeDia(actual, await this.correoDe(org.id, actual.noche.marcadaPor));
      } catch (e) {
        // lo que el camino de día rechaza con un texto para la persona (sin archivos) queda con ese motivo; otra falla, en
        // la lista: la revisión siguiente lo reintenta
        if (!(e instanceof HttpError) || e.status >= 500) {
          console.error(`[capabase] tarea noche: la operación ${actual.id} no pasó a la cola de día: ${mensaje(e)}`);
          continue;
        }
        motivo = e.message;
      }
      await this.jobs(org.id).update(actual.id, (x) => {
        delete x.noche;
        x.nocheResultado = { noche: anoche, estado: "no_procesada", motivo };
      });
      n += 1;
    }
    return n;
  }

  /**
   * El correo `resumen_noche` de la noche a cada persona que marcó (la autora de la línea `proceso iniciado` con el
   * detalle `trabajo nocturno`); el período del aviso es la noche, así otra corrida del mismo día no lo repite
   */
  private async resumen(org: Org, noche: string): Promise<number> {
    const porPersona = new Map<string, { listas: number; alertas: number; noProcesadas: number }>();
    for (const j of await this.jobs(org.id).find((x) => x.nocheResultado?.noche === noche)) {
      const linea = [...j.audit].reverse().find((a) => a.action === "proceso iniciado" && a.detail === POR_LA_NOCHE);
      if (!linea) continue;
      const cuenta = porPersona.get(linea.by) ?? { listas: 0, alertas: 0, noProcesadas: 0 };
      const estado = j.nocheResultado!.estado;
      if (estado === "lista") cuenta.listas += 1;
      else if (estado === "con_alertas") cuenta.alertas += 1;
      else cuenta.noProcesadas += 1;
      porPersona.set(linea.by, cuenta);
    }
    let n = 0;
    const personas = porPersona.size ? await this.users.find({ orgId: org.id }) : [];
    for (const [email, cuenta] of porPersona) {
      const persona = personas.find((u) => u.email === email);
      if (!persona) continue;
      try {
        await this.d.avisos.emitir("resumen_noche", { orgId: org.id, uid: persona.id, periodo: noche, fecha: formatDateLong(noche), empresa: org.name, ...cuenta, enlace: enlaceApp(INICIO) });
        n += 1;
      } catch (e) {
        console.error(`[capabase] tarea noche: el resumen de ${persona.id} falló: ${mensaje(e)}`);
      }
    }
    return n;
  }
}
