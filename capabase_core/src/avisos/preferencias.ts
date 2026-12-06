/**
 * Preferencias de avisos por correo (Spec RF-27): cada persona elige qué eventos recibe por correo. Lo que se guarda
 * vive en su registro de `users`, campo `preferenciasAvisos`; sin nada guardado, recibe todo. Los eventos que el
 * catálogo marca como no apagables (seguridad y cobro) salen siempre, aunque haya un `false` guardado.
 */
import type { Store } from "../store/store";
import type { User } from "../types";
import type { CatalogoAvisos } from "./catalogo";

export interface PreferenciaAviso {
  evento: string;
  /** true: la persona lo recibe por correo */
  correo: boolean;
  /** true: no se puede apagar */
  bloqueado: boolean;
}

/** Eventos que se muestran en las preferencias: los que llegan por correo a una persona (no los de operadores) */
export function eventosConPreferencia(catalogo: CatalogoAvisos): string[] {
  return Object.keys(catalogo).filter((e) => catalogo[e].canales.includes("correo") && catalogo[e].destinatarios !== "operadores");
}

/** Si una persona con estas preferencias recibe el evento por correo */
export function recibeCorreo(catalogo: CatalogoAvisos, evento: string, preferencias?: Record<string, boolean>): boolean {
  if (!Object.hasOwn(catalogo, evento) || !catalogo[evento].apagable) return true;
  return preferencias?.[evento] !== false;
}

export class Preferencias {
  constructor(
    private store: Store,
    private catalogo: CatalogoAvisos,
  ) {}

  private get users() {
    return this.store.collection<User>("users");
  }

  /** `GET notifications/preferences`: un ítem por evento, en el orden del catálogo */
  async listar(uid: string): Promise<{ items: PreferenciaAviso[] }> {
    const prefs = (await this.users.get(uid))?.preferenciasAvisos;
    return {
      items: eventosConPreferencia(this.catalogo).map((evento) => ({
        evento,
        correo: recibeCorreo(this.catalogo, evento, prefs),
        bloqueado: !this.catalogo[evento].apagable,
      })),
    };
  }

  /**
   * `PUT notifications/preferences` con `{ correo: { <evento>: boolean } }`: guarda solo los eventos nombrados de la
   * persona de la sesión. Un evento fuera de la lista, uno que no se apaga o un valor que no es booleano se ignoran.
   */
  async guardar(uid: string, cuerpo: unknown): Promise<{ items: PreferenciaAviso[] }> {
    const pedido = (cuerpo as { correo?: unknown } | null)?.correo;
    const cambios: Record<string, boolean> = {};
    if (pedido && typeof pedido === "object" && !Array.isArray(pedido)) {
      const validos = eventosConPreferencia(this.catalogo);
      for (const [evento, v] of Object.entries(pedido as Record<string, unknown>)) {
        if (typeof v === "boolean" && validos.includes(evento) && this.catalogo[evento].apagable) cambios[evento] = v;
      }
    }
    if (Object.keys(cambios).length) {
      await this.users.update(uid, (u) => {
        u.preferenciasAvisos = { ...(u.preferenciasAvisos ?? {}), ...cambios };
      });
    }
    return this.listar(uid);
  }
}
