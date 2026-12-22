/**
 * Límite de intentos (Spec RF-05 y RF-47). Los conteos viven en la colección `intentos` del `Store` (no en la memoria de
 * un proceso), así el bloqueo vale igual con varios servidores sobre la misma base. Cada registro se identifica con una
 * huella SHA-256: la del correo normalizado y la IP (RF-05) o la de la IP sola con el tipo de conteo (RF-47). No guarda
 * ni el correo ni la IP en claro.
 */
import type { Collection, Store } from "../store/store";
import { HttpError, sha256 } from "../util/misc";

/** Fallos dentro de la ventana que bloquean la clave */
const MAX_FALLOS = 8;
/** Ventana en que se cuentan los fallos y duración del bloqueo (desde el fallo que lo activa) */
const VENTANA_MS = 15 * 60 * 1000;
const HORA_MS = 60 * 60 * 1000;
const MENSAJE_BLOQUEO = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";

/** Ingresos fallidos desde una IP, con cualquier correo, que la bloquean 15 minutos (RF-47) */
const MAX_FALLOS_IP = 30;

/**
 * Pedidos por IP con su tope por hora (RF-47): crear cuenta (también con Google) y recuperar la contraseña; y los
 * mensajes de la página de contacto (RF-54)
 */
export type TipoPedidoIp = "crear-cuenta" | "recuperar" | "contacto";
const LIMITES_PEDIDO: Record<TipoPedidoIp, number> = { "crear-cuenta": 5, recuperar: 10, contacto: 5 };

interface RegistroIntento {
  /** sha256 del correo normalizado y la IP, o de la IP sola con su tipo de conteo */
  id: string;
  /** fallos o pedidos desde `desde` */
  cuenta: number;
  /** primer fallo o pedido de la ventana en curso (epoch ms) */
  desde: number;
  /** hasta cuándo la clave queda bloqueada (epoch ms); `null` sin bloqueo */
  bloqueadoHasta: number | null;
  /** largo de la ventana (ms) si no es la de 15 minutos: los pedidos por hora de RF-47 */
  ventana?: number;
}

export class Intentos {
  constructor(private store: Store) {}

  private get col(): Collection<RegistroIntento> {
    return this.store.collection<RegistroIntento>("intentos");
  }

  /** Huella de la clave: correo sin espacios y en minúsculas, más la IP */
  private clave(email: string, ip: string): string {
    return sha256(`${(email ?? "").trim().toLowerCase()}|${ip ?? ""}`);
  }

  /**
   * Huella de un conteo por IP sola. Empieza con mayúsculas: la de `clave` empieza con un correo en minúsculas, así
   * ningún correo puede dar la misma huella
   */
  private claveIp(tipo: "INGRESO" | TipoPedidoIp, ip: string): string {
    return sha256(`IP|${tipo.toUpperCase()}|${ip ?? ""}`);
  }

  /** 429 si la clave está bloqueada; no cuenta como intento */
  async comprobar(email: string, ip: string): Promise<void> {
    await this.exigirSinBloqueo(this.clave(email, ip));
  }

  /** Suma un fallo. Con dos servidores a la vez, el registro se crea una sola vez y cada fallo se suma en orden */
  async fallo(email: string, ip: string): Promise<void> {
    await this.sumarFallo(this.clave(email, ip), MAX_FALLOS);
  }

  /** 429 si la IP está bloqueada por ingresos fallidos (RF-47); no cuenta como intento */
  async comprobarIp(ip: string): Promise<void> {
    await this.exigirSinBloqueo(this.claveIp("INGRESO", ip));
  }

  /** Suma un ingreso fallido de la IP, con cualquier correo (RF-47): el 30.º en 15 minutos la bloquea 15 minutos */
  async falloIp(ip: string): Promise<void> {
    await this.sumarFallo(this.claveIp("INGRESO", ip), MAX_FALLOS_IP);
  }

  /**
   * Cuenta un pedido de la IP (RF-47): crear cuenta admite 5 por hora, recuperar la contraseña 10 y un mensaje de
   * contacto 5 (RF-54), contados desde el
   * primero de la hora. Pasado el tope, 429 y el pedido no suma. Es el único conteo de crear cuenta por IP: toda forma de
   * crear cuenta lo usa
   */
  async pedidoPorIp(tipo: TipoPedidoIp, ip: string): Promise<void> {
    const max = LIMITES_PEDIDO[tipo];
    let excedido = false;
    const sumar = (r: RegistroIntento) => {
      const t = Date.now();
      if (t - r.desde >= (r.ventana ?? HORA_MS)) {
        r.cuenta = 0;
        r.desde = t;
        r.bloqueadoHasta = null;
      }
      r.ventana = HORA_MS;
      if (r.cuenta >= max) {
        excedido = true;
        return;
      }
      r.cuenta += 1;
    };
    await this.sumarOCrear(this.claveIp(tipo, ip), sumar, { ventana: HORA_MS });
    if (excedido) throw new HttpError(429, MENSAJE_BLOQUEO);
  }

  /**
   * Tarea `limpieza` (RF-28): borra los registros que ya se reiniciarían (ventana vencida, `ahora − desde` ≥ su ventana:
   * 15 min o la hora de los pedidos por IP) y sin bloqueo vigente (`bloqueadoHasta` nulo o ≤ `ahora`), así borrarlos no
   * cambia ningún bloqueo ni conteo; devuelve cuántos borró
   */
  async borrarViejos(ahora: Date): Promise<number> {
    const t = ahora.getTime();
    let n = 0;
    for (const r of await this.col.find((x) => t - x.desde >= (x.ventana ?? VENTANA_MS) && (x.bloqueadoHasta === null || x.bloqueadoHasta <= t))) {
      if (await this.col.remove(r.id)) n++;
    }
    return n;
  }

  /** Un ingreso exitoso deja la clave sin fallos acumulados (no toca el conteo por IP sola, RF-47) */
  async limpiar(email: string, ip: string): Promise<void> {
    await this.col.remove(this.clave(email, ip));
  }

  private async exigirSinBloqueo(id: string): Promise<void> {
    const r = await this.col.get(id);
    if (r?.bloqueadoHasta && r.bloqueadoHasta > Date.now()) throw new HttpError(429, MENSAJE_BLOQUEO);
  }

  /** Suma un fallo a la clave `id`; el fallo `max` de la ventana de 15 minutos la bloquea 15 minutos */
  private async sumarFallo(id: string, max: number): Promise<void> {
    const sumar = (r: RegistroIntento) => {
      const t = Date.now();
      // ventana vencida o bloqueo cumplido: se empieza de cero
      if (t - r.desde >= VENTANA_MS || (r.bloqueadoHasta !== null && r.bloqueadoHasta <= t)) {
        r.cuenta = 0;
        r.desde = t;
        r.bloqueadoHasta = null;
      }
      r.cuenta += 1;
      if (r.cuenta >= max && r.bloqueadoHasta === null) r.bloqueadoHasta = t + VENTANA_MS;
    };
    await this.sumarOCrear(id, sumar);
  }

  /** Aplica `sumar` al registro `id` o lo crea con un primer evento. Con dos servidores a la vez se crea una sola vez */
  private async sumarOCrear(id: string, sumar: (r: RegistroIntento) => void, extra: Partial<RegistroIntento> = {}): Promise<void> {
    try {
      await this.col.update(id, sumar);
      return;
    } catch (e) {
      if (!esNoExiste(e)) throw e;
    }
    try {
      await this.col.insert({ id, cuenta: 1, desde: Date.now(), bloqueadoHasta: null, ...extra });
    } catch (e) {
      // otro servidor lo creó entre medio: se suma sobre el suyo
      if (!/Duplicado/.test(String((e as Error)?.message))) throw e;
      await this.col.update(id, sumar);
    }
  }
}

function esNoExiste(e: unknown): boolean {
  return e instanceof HttpError && e.status === 404;
}
