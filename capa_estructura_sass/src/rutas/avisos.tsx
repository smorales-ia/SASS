"use client";

/**
 * Punto de montaje de `/avisos` (RF-35 · RF-40): el centro de avisos de la persona con el SDK del núcleo (RF-25). Marcar
 * uno o todos como leídos actualiza lo que se ve sin volver a pedir la lista; pulsar un aviso solo lo marca leído
 * (respuesta RF-40 · P2).
 */
import { api } from "@capabase/core/client";

import { avisoDeApi, conAvisoLeido, conTodoLeido } from "../avisos/aviso-de-api";
import { PaginaAvisos } from "../avisos/pagina-avisos";
import { useCarga } from "../comun/estados-lista";

export default function Avisos() {
  const { estado, recargar, actualizar } = useCarga(() => api.notifications());
  const datos = estado.tipo === "listo" ? estado.datos : null;

  return (
    <PaginaAvisos
      avisos={datos ? datos.items.map(avisoDeApi) : []}
      cargando={estado.tipo === "cargando"}
      error={estado.tipo === "error" ? estado.mensaje : null}
      onReintentar={recargar}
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
