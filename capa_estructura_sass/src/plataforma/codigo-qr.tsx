"use client";

/**
 * El código QR del alta del operador (respuesta RF-41 · P2): un SVG generado en el navegador a partir del `otpauth` que
 * entrega el núcleo, sin red ni imagen remota. La clave escrita a mano va al lado, en `AltaOperador`.
 */
import { QRCodeSVG } from "qrcode.react";

/** La dependencia que dibuja el QR (licencia ISC, sin dependencias propias, versión exacta en `package.json`). */
export const LIBRERIA_QR = "qrcode.react";

export function CodigoQr({ valor, tamano = 168, className }: { valor: string; tamano?: number; className?: string }) {
  return (
    <QRCodeSVG
      value={valor}
      size={tamano}
      level="M"
      marginSize={0}
      bgColor="transparent"
      fgColor="currentColor"
      className={className}
      aria-hidden="true"
      focusable="false"
    />
  );
}
