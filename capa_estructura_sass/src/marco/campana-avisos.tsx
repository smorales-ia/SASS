"use client";

/**
 * Punto de montaje de la campana de avisos en la barra del nicho (RF-35 · RF-40). Pide los avisos de la app al montar y
 * otra vez al abrir el panel (RF-25); el contador es el `unread` del núcleo. Marcar uno o todos como leídos actualiza lo
 * que se ve sin volver a pedir la lista; pulsar un aviso solo lo marca leído (respuesta RF-40 · P2).
 */
import { api } from "@capabase/core/client";

import { avisoDeApi, conAvisoLeido, conTodoLeido } from "../avisos/aviso-de-api";
import { CampanaAvisos as Campana } from "../avisos/campana-avisos";
import { useCarga } from "../comun/estados-lista";

export function CampanaAvisos() {
  const { estado, recargar, actualizar } = useCarga(() => api.notifications());
  const datos = estado.tipo === "listo" ? estado.datos : null;

  return (
    <Campana
      avisos={datos ? datos.items.map(avisoDeApi) : []}
      noLeidos={datos?.unread ?? 0}
      hrefTodos="/avisos"
      cargando={estado.tipo === "cargando"}
      error={estado.tipo === "error" ? estado.mensaje : null}
      onReintentar={recargar}
      onAbrirPanel={() => void recargar()}
      onMarcarTodo={async () => {
        await api.readAllNotifications();
        actualizar(conTodoLeido);
      }}
      onLeer={async (id) => {
        await api.readNotification(id);
        actualizar((lista) => conAvisoLeido(lista, id));
      }}
    />
  );
}
