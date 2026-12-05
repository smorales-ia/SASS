/**
 * Error que onInvitar puede rechazar cuando solo algunas invitaciones fallan.
 * `fallidas` asocia cada correo fallido (en minúsculas) con su mensaje de error.
 * Las filas que no aparecen en `fallidas` se dan por enviadas.
 */
export class ErrorInvitacionParcial extends Error {
  readonly fallidas: Record<string, string>

  constructor(
    fallidas: Record<string, string>,
    mensaje = "Enviamos algunas invitaciones, pero otras no salieron. Revisa los correos marcados y vuelve a enviarlos.",
  ) {
    super(mensaje)
    this.name = "ErrorInvitacionParcial"
    this.fallidas = fallidas
  }
}

export function esErrorInvitacionParcial(error: unknown): error is ErrorInvitacionParcial {
  if (error instanceof ErrorInvitacionParcial) return true
  return (
    typeof error === "object" &&
    error !== null &&
    "fallidas" in error &&
    typeof (error as { fallidas: unknown }).fallidas === "object" &&
    (error as { fallidas: unknown }).fallidas !== null
  )
}
