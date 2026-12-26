/**
 * Cola persistente de leer y generar (Spec RF-79 · ADR-050 «Cola en la base, sin servicio nuevo»): los trabajos viven en
 * la colección global `cola_trabajos` del `Store` (diseño §3), así un reinicio retoma lo pendiente y dos servidores no
 * toman el mismo trabajo. La usa el motor (`engine/capabase.ts`); ninguna ruta la expone.
 *
 * - Un trabajo: `{ id = "<tipo>:<jobId>", tipo, orgId, jobId, por, estado, intentos, servidor?, vence?, creado }`.
 *   Encolar dos veces lo mismo deja un solo registro.
 * - Tomar: el pendiente más antiguo (por `creado`, luego `id`) o un `en_curso` cuyo `vence` ya pasó, saltando las empresas
 *   que ya tienen un trabajo `en_curso` vigente: una empresa, un trabajo en curso a la vez (Respuesta RF-79 · P1). La
 *   toma es un solo `update` que vuelve a comprobar que el trabajo sigue libre (en Postgres, `select … for update`): con
 *   dos colas sobre la misma base, un trabajo lo toma una sola. Las tomas de una misma cola van de a una.
 * - Un trabajo corre a lo más 1 intento + `MAX_REINTENTOS` reintentos (Respuesta RF-79 · P2): `soltar` lo devuelve a
 *   pendiente mientras le queden corridas y si no lo quita (`"agotado"`); un `en_curso` vencido sin corridas se entrega
 *   con `agotado: true` para que el motor lo cierre sin correrlo otra vez.
 * - La exclusión entre servidores se apoya solo en `update` y en releer (RO-106, sin cambiar el contrato `Store`): tras
 *   tomar, la cola relee los trabajos de la empresa y, si otro servidor tomó a la vez otro de ella, cede su toma.
 * - Encolar lo que está en curso lo reemplaza por un pedido nuevo: la corrida vieja ya no lo reconoce al terminar.
 */
import type { Collection, Store } from "../store/store";
import { HttpError } from "../util/misc";

/** Trabajos que un servidor corre a la vez */
export const CAPACIDAD_POR_SERVIDOR = 2;
/** Reintentos tras el primer intento: a lo más 4 corridas por trabajo (Respuesta RF-79 · P2) */
export const MAX_REINTENTOS = 3;
/** Plazo de una toma sin renovar: vencido, otro servidor puede retomar el trabajo (supuesto S4) */
export const PLAZO_TOMA_MS = 15 * 60_000;
const MAX_CORRIDAS = 1 + MAX_REINTENTOS;

export type TipoTrabajo = "leer" | "generar" | "leer_cierre" | "generar_cierre";

/** Un registro de `cola_trabajos` (diseño §3). Fechas ISO 8601 en UTC */
export interface TrabajoCola {
  id: string;
  tipo: TipoTrabajo;
  orgId: string;
  jobId: string;
  /** Correo de quien lo pidió */
  por: string;
  estado: "pendiente" | "en_curso";
  /** Corridas empezadas */
  intentos: number;
  servidor?: string;
  vence?: string;
  creado: string;
  /** Solo en lo que devuelve `tomar`: un vencido sin corridas que quedan, que no se vuelve a correr */
  agotado?: boolean;
}

export type PedidoCola = Pick<TrabajoCola, "tipo" | "orgId" | "jobId" | "por">;

const vigente = (t: TrabajoCola, ahora: number) => t.estado === "en_curso" && !!t.vence && Date.parse(t.vence) > ahora;
const libre = (t: TrabajoCola, ahora: number) => t.estado === "pendiente" || (t.estado === "en_curso" && !vigente(t, ahora));
/** El 404 de `update` de los tres almacenes: el trabajo ya no está */
const esNoEncontrado = (e: unknown) => e instanceof HttpError && e.status === 404;

export class Cola {
  private readonly store: Store;
  /** Identificador de este servidor en `servidor` */
  readonly servidor: string;
  /** Las tomas de esta cola van de a una: la regla de una por empresa se cumple con lo leído */
  private tomas: Promise<unknown> = Promise.resolve();

  constructor(opciones: { store: Store; servidor: string }) {
    this.store = opciones.store;
    this.servidor = opciones.servidor;
  }

  private get col(): Collection<TrabajoCola> {
    return this.store.collection<TrabajoCola>("cola_trabajos");
  }

  /** ¿Sigue siendo la toma de este servidor? Con `tomado`, además la misma toma (mismas corridas y mismo encolado) */
  private esMia(x: TrabajoCola, tomado?: TrabajoCola): boolean {
    if (x.estado !== "en_curso" || x.servidor !== this.servidor) return false;
    return !tomado || (x.intentos === tomado.intentos && x.creado === tomado.creado);
  }

  /**
   * Deja el trabajo pendiente. Si ya está pendiente, lo deja como está. Si está en curso, lo reemplaza por uno nuevo
   * (pendiente, sin corridas, con otro `creado`): el motor solo encola después de sacar el documento de un estado en
   * curso, así que ese registro es de una corrida que ya escribió su resultado y aún no llamó `terminar`; con otro
   * `creado`, esa corrida ya no lo reconoce como suyo y no se lleva el pedido nuevo
   */
  async encolar(pedido: PedidoCola, ahora: Date = new Date()): Promise<TrabajoCola> {
    const id = `${pedido.tipo}:${pedido.jobId}`;
    const nuevo = (creado: string): TrabajoCola => ({ id, tipo: pedido.tipo, orgId: pedido.orgId, jobId: pedido.jobId, por: pedido.por, estado: "pendiente", intentos: 0, creado });
    const ya = await this.col.get(id);
    if (ya?.estado === "pendiente") return ya;
    if (ya) {
      try {
        return await this.col.update(id, (x) => {
          if (x.estado === "pendiente") return; // otro lo reemplazó entre la lectura y la escritura
          // otro `creado` aunque el reloj no haya avanzado: la corrida vieja compara `creado`
          const creado = ahora.toISOString() === x.creado ? new Date(Date.parse(x.creado) + 1).toISOString() : ahora.toISOString();
          return nuevo(creado);
        });
      } catch (e) {
        if (!esNoEncontrado(e)) throw e;
        // la corrida vieja lo quitó entre la lectura y el reemplazo: se inserta
      }
    }
    try {
      return await this.col.insert(nuevo(ahora.toISOString()));
    } catch (e) {
      // otro lo encoló entre la lectura y la escritura
      const otro = await this.col.get(id);
      if (otro) return otro;
      throw e;
    }
  }

  /** Toma el siguiente trabajo libre o `undefined` si no hay ninguno que se pueda tomar */
  tomar(ahora: Date = new Date()): Promise<TrabajoCola | undefined> {
    const run = this.tomas.then(() => this.tomarUno(ahora));
    this.tomas = run.catch(() => undefined);
    return run;
  }

  private async tomarUno(ahora: Date): Promise<TrabajoCola | undefined> {
    const ms = ahora.getTime();
    const todos = await this.col.find();
    const ocupadas = new Set(todos.filter((t) => vigente(t, ms)).map((t) => t.orgId));
    const candidatos = todos
      .filter((t) => libre(t, ms) && !ocupadas.has(t.orgId))
      .sort((a, b) => a.creado.localeCompare(b.creado) || a.id.localeCompare(b.id));
    for (const c of candidatos) {
      if (ocupadas.has(c.orgId)) continue; // la empresa la tomó otro servidor mientras tanto (ver abajo)
      let agotado = false;
      let tomado = false;
      let r: TrabajoCola;
      try {
        r = await this.col.update(c.id, (x) => {
          if (!libre(x, ms)) return;
          agotado = x.estado === "en_curso" && x.intentos >= MAX_CORRIDAS;
          x.estado = "en_curso";
          x.servidor = this.servidor;
          x.vence = new Date(ms + PLAZO_TOMA_MS).toISOString();
          x.intentos += 1;
          tomado = true;
        });
      } catch (e) {
        if (esNoEncontrado(e)) continue; // se quitó entre la lectura y la toma
        throw e;
      }
      if (!tomado) continue;
      if (agotado) return { ...r, agotado: true };
      // Otro servidor pudo tomar a la vez otro trabajo de la misma empresa: se relee después de la toma propia y, si hay
      // otro en curso vigente, esta cede. De dos tomas simultáneas, la que relee al último ve a la otra: nunca corren dos
      // (en el peor caso ceden las dos y la revisión periódica lo retoma)
      const deLaEmpresa = await this.col.find({ orgId: c.orgId });
      if (!deLaEmpresa.some((t) => t.id !== r.id && vigente(t, ms))) return r;
      await this.ceder(r);
      ocupadas.add(c.orgId);
    }
    return undefined;
  }

  /** Deshace una toma propia que tuvo que ceder, solo si sigue siendo esa toma: vuelve a pendiente con sus corridas de antes */
  private async ceder(tomado: TrabajoCola): Promise<void> {
    try {
      await this.col.update(tomado.id, (x) => {
        if (!this.esMia(x, tomado)) return;
        x.estado = "pendiente";
        delete x.servidor;
        delete x.vence;
        x.intentos -= 1;
      });
    } catch (e) {
      if (!esNoEncontrado(e)) throw e; // se quitó mientras tanto: no hay nada que deshacer
    }
  }

  /** Corre el plazo de la toma desde `ahora`; `false` si el trabajo ya no es de este servidor (o ya no existe) */
  async renovar(id: string, ahora: Date = new Date(), tomado?: TrabajoCola): Promise<boolean> {
    let mia = false;
    try {
      await this.col.update(id, (x) => {
        if (!this.esMia(x, tomado)) return;
        x.vence = new Date(ahora.getTime() + PLAZO_TOMA_MS).toISOString();
        mia = true;
      });
    } catch (e) {
      if (esNoEncontrado(e)) return false;
      throw e;
    }
    return mia;
  }

  /** Quita un trabajo terminado de este servidor; `false` si ya no era suyo */
  async terminar(id: string, tomado?: TrabajoCola): Promise<boolean> {
    const x = await this.col.get(id);
    if (!x || !this.esMia(x, tomado)) return false;
    return this.col.remove(id);
  }

  /**
   * Una corrida que falló sin un error para la persona: el trabajo vuelve a pendiente si le quedan corridas
   * (`"reintentar"`) o se quita (`"agotado"`: quien llama deja el documento en error). Si el trabajo ya no es de este
   * servidor (lo quitaron o lo retomó otro), no lo toca y responde `"reintentar"`: no hay nada que dar por perdido aquí
   */
  async soltar(id: string, _ahora: Date = new Date(), tomado?: TrabajoCola): Promise<"reintentar" | "agotado"> {
    let agotado = false;
    try {
      await this.col.update(id, (x) => {
        if (!this.esMia(x, tomado)) return;
        if (x.intentos >= MAX_CORRIDAS) {
          agotado = true;
          return;
        }
        x.estado = "pendiente";
        delete x.servidor;
        delete x.vence;
      });
    } catch (e) {
      if (esNoEncontrado(e)) return "reintentar";
      throw e;
    }
    if (agotado) await this.col.remove(id);
    return agotado ? "agotado" : "reintentar";
  }

  /** Quita los trabajos de un documento (pendientes o en curso), todos o solo los de `tipos`; devuelve cuántos */
  async quitarDeTrabajo(orgId: string, jobId: string, tipos?: TipoTrabajo[]): Promise<number> {
    const lista = await this.col.find({ orgId, jobId });
    return this.quitar(tipos ? lista.filter((t) => tipos.includes(t.tipo)) : lista);
  }

  /** Quita los trabajos de una empresa (pendientes o en curso); devuelve cuántos */
  async quitarDeEmpresa(orgId: string): Promise<number> {
    return this.quitar(await this.col.find({ orgId }));
  }

  /** Los trabajos de la cola, para que el arranque sepa qué documentos siguen en ella */
  async todos(): Promise<TrabajoCola[]> {
    return this.col.find();
  }

  private async quitar(lista: TrabajoCola[]): Promise<number> {
    let n = 0;
    for (const t of lista) if (await this.col.remove(t.id)) n++;
    return n;
  }
}
