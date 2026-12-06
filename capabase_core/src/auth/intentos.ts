/**
 * Límite de intentos de ingreso (Spec RF-05). El conteo de fallos vive en la colección `intentos` del `Store` (no en la
 * memoria de un proceso), así el bloqueo vale igual con varios servidores sobre la misma base. Cada registro se
 * identifica con la huella SHA-256 del correo normalizado y la IP: no guarda ni el correo ni la IP en claro.
 */
import type { Collection, Store } from "../store/store";
import { HttpError, sha256 } from "../util/misc";

/** Fallos dentro de la ventana que bloquean la clave */
const MAX_FALLOS = 8;
/** Ventana en que se cuentan los fallos y duración del bloqueo (desde el fallo que lo activa) */
const VENTANA_MS = 15 * 60 * 1000;
const MENSAJE_BLOQUEO = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";

interface RegistroIntento {
  /** sha256 del correo normalizado y la IP */
  id: string;
  /** fallos desde `desde` */
  cuenta: number;
  /** primer fallo de la ventana en curso (epoch ms) */
  desde: number;
  /** hasta cuándo la clave queda bloqueada (epoch ms); `null` sin bloqueo */
  bloqueadoHasta: number | null;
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

  /** 429 si la clave está bloqueada; no cuenta como intento */
  async comprobar(email: string, ip: string): Promise<void> {
    const r = await this.col.get(this.clave(email, ip));
    if (r?.bloqueadoHasta && r.bloqueadoHasta > Date.now()) throw new HttpError(429, MENSAJE_BLOQUEO);
  }

  /** Suma un fallo. Con dos servidores a la vez, el registro se crea una sola vez y cada fallo se suma en orden */
  async fallo(email: string, ip: string): Promise<void> {
    const id = this.clave(email, ip);
    const sumar = (r: RegistroIntento) => {
      const t = Date.now();
      // ventana vencida o bloqueo cumplido: se empieza de cero
      if (t - r.desde >= VENTANA_MS || (r.bloqueadoHasta !== null && r.bloqueadoHasta <= t)) {
        r.cuenta = 0;
        r.desde = t;
        r.bloqueadoHasta = null;
      }
      r.cuenta += 1;
      if (r.cuenta >= MAX_FALLOS && r.bloqueadoHasta === null) r.bloqueadoHasta = t + VENTANA_MS;
    };
    try {
      await this.col.update(id, sumar);
      return;
    } catch (e) {
      if (!esNoExiste(e)) throw e;
    }
    try {
      await this.col.insert({ id, cuenta: 1, desde: Date.now(), bloqueadoHasta: null });
    } catch (e) {
      // otro servidor lo creó entre medio: se suma sobre el suyo
      if (!/Duplicado/.test(String((e as Error)?.message))) throw e;
      await this.col.update(id, sumar);
    }
  }

  /**
   * Tarea `limpieza` (RF-28): borra los registros que `fallo()` ya reiniciaría (ventana vencida, `ahora − desde` ≥ 15
   * min) y sin bloqueo vigente (`bloqueadoHasta` nulo o ≤ `ahora`), así borrarlos no cambia ningún bloqueo; devuelve
   * cuántos borró
   */
  async borrarViejos(ahora: Date): Promise<number> {
    const t = ahora.getTime();
    let n = 0;
    for (const r of await this.col.find((x) => t - x.desde >= VENTANA_MS && (x.bloqueadoHasta === null || x.bloqueadoHasta <= t))) {
      if (await this.col.remove(r.id)) n++;
    }
    return n;
  }

  /** Un ingreso exitoso deja la clave sin fallos acumulados */
  async limpiar(email: string, ip: string): Promise<void> {
    await this.col.remove(this.clave(email, ip));
  }
}

function esNoExiste(e: unknown): boolean {
  return e instanceof HttpError && e.status === 404;
}
