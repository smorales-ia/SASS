"use client";

/**
 * Contenedor de `/configuracion/avisos` (RF-38): preferencias de avisos por correo de la persona con el SDK del núcleo
 * (RF-27). Cada cambio se guarda al momento; los eventos bloqueados (seguridad y cobro) no se apagan.
 */
import { api } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../../comun/estados-lista";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { rotuloAviso } from "../../componentes/configuracion/etiquetas-avisos";
import { SeccionAvisos } from "../../componentes/configuracion/seccion-avisos";

async function cargar() {
  const [sesion, pack, preferencias] = await Promise.all([api.me(), api.pack(), api.notificationPreferences()]);
  return { empresa: sesion.org.name, productName: pack.branding.productName, items: preferencias.items };
}

export function PaginaAvisos() {
  const { estado, recargar, actualizar } = useCarga(cargar);

  if (estado.tipo !== "listo") {
    return (
      <TarjetaSeccion titulo="Avisos por correo">
        {estado.tipo === "cargando" ? (
          <ListaCargando etiqueta="Cargando preferencias" filas={4} />
        ) : (
          <ListaError mensaje={estado.mensaje} onReintentar={recargar} />
        )}
      </TarjetaSeccion>
    );
  }

  const { empresa, productName, items } = estado.datos;
  return (
    <SeccionAvisos
      productName={productName}
      preferencias={items.map((p) => ({ ...p, rotulo: rotuloAviso(p.evento, { producto: productName, empresa }) }))}
      onCambiarPreferencia={async (evento, correo) => {
        await api.saveNotificationPreferences({ [evento]: correo });
        actualizar((d) => ({ ...d, items: d.items.map((p) => (p.evento === evento ? { ...p, correo } : p)) }));
      }}
    />
  );
}
