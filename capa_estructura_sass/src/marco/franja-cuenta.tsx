"use client";

/**
 * Punto de montaje de las franjas de estado de la cuenta en el marco del nicho (RF-35 · RF-40). Pide `GET account` al
 * montar y dibuja las franjas que arma el núcleo (RF-11); sin franjas, o si la cuenta no se pudo leer, no dibuja nada:
 * las franjas acompañan a la página y no la frenan. La de correo sin verificar lleva «Reenviar» (RF-06).
 */
import { api } from "@capabase/core/client";

import { FranjaCuenta as Franjas } from "../avisos/franja-cuenta";
import { useCarga } from "../comun/estados-lista";

export function FranjaCuenta() {
  const { estado } = useCarga(() => api.account());
  if (estado.tipo !== "listo") return null;
  return (
    <Franjas
      franjas={estado.datos.franjas}
      onReenviar={async () => {
        await api.resendVerification();
      }}
    />
  );
}
