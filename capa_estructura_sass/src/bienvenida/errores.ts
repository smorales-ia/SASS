/**
 * Error que `onInvitar` rechaza cuando solo algunas invitaciones fallan.
 * `fallidas` asocia cada correo fallido (en minúsculas) con el mensaje del núcleo, tal como vino.
 * Las filas que no aparecen en `fallidas` se dan por enviadas.
 */
export class ErrorInvitacionParcial extends Error {
  readonly fallidas: Record<string, string>;

  constructor(
    fallidas: Record<string, string>,
    mensaje = "Enviamos algunas invitaciones, pero otras no salieron. Revisa los correos marcados y vuelve a enviarlos.",
  ) {
    super(mensaje);
    this.name = "ErrorInvitacionParcial";
    this.fallidas = fallidas;
  }
}

export function esErrorInvitacionParcial(error: unknown): error is ErrorInvitacionParcial {
  return error instanceof ErrorInvitacionParcial;
}
