/**
 * Emisor de factura electrónica (DTE) de un cobro (Spec RF-22 · ADR-034). La interfaz deja enchufar más adelante un emisor
 * real sin tocar las rutas del historial. En la v1 solo existe el `manual`: no emite nada, y el folio y el PDF los
 * registra el operador desde la consola (`PUT plataforma/payments/:id/invoice`, RF-16).
 */
import type { Cobro, PerfilFacturacion } from "../types";

export interface EmisorDte {
  /** Emite la factura del cobro; `null` = la registra el operador (no se emitió nada) */
  emitir(cobro: Cobro, perfil: PerfilFacturacion): Promise<{ folio: string; pdf: Buffer } | null>;
}

/** El emisor `manual`: no emite ni escribe nada */
export const emisorDteManual: EmisorDte = {
  emitir: async () => null,
};
