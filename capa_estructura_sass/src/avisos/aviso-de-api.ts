import type { AvisoApp } from "@capabase/core/client";

/** Un aviso tal como lo dibujan la campana y la página de avisos. */
export interface Aviso {
  id: string;
  evento: string;
  titulo: string;
  texto: string;
  /** Instante ISO de creación */
  fecha: string;
  leido: boolean;
}

/** El aviso de la app que entrega `GET notifications` (RF-25) llevado a la forma de las pantallas (RF-40). */
export function avisoDeApi(aviso: AvisoApp): Aviso {
  return {
    id: aviso.id,
    evento: aviso.evento,
    titulo: aviso.asunto,
    texto: aviso.cuerpo,
    fecha: aviso.creado,
    leido: aviso.estado === "leido",
  };
}

/** Lo que entrega `GET notifications`: los avisos y cuántos no leyó la persona. */
export interface ListaAvisos {
  items: AvisoApp[];
  unread: number;
}

/** La lista tras marcar leído un aviso, sin volver a pedirla: el contador baja solo si estaba sin leer. */
export function conAvisoLeido(lista: ListaAvisos, id: string): ListaAvisos {
  const estabaSinLeer = lista.items.some((a) => a.id === id && a.estado !== "leido");
  return {
    items: lista.items.map((a) => (a.id === id ? { ...a, estado: "leido" } : a)),
    unread: estabaSinLeer ? Math.max(0, lista.unread - 1) : lista.unread,
  };
}

/** La lista tras marcar todo como leído, sin volver a pedirla. */
export function conTodoLeido(lista: ListaAvisos): ListaAvisos {
  return { items: lista.items.map((a) => ({ ...a, estado: "leido" })), unread: 0 };
}
