# Tanda #63 · Tanda: cierre 1 · cobro seguro y robustez del núcleo

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 6 · listos 0 · parciales 0 · bloqueados 0 · por hacer 6
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | tareas programadas y salud | RF-28 | sí | spec | — | 0 | — |
| 2 | aplicar pagos, contratar y tope de notificación | RF-18, RF-21 | no | spec | — | 0 | — |
| 3 | morosidad, devoluciones y cancelación | RF-23, RF-24 | no | spec | — | 0 | — |
| 4 | historial y topes de cuerpo | RF-22 | no | spec | — | 0 | — |
| 5 | alta de operador y nicho nuevo | RF-14, RF-35 | no | spec | — | 0 | — |
| 6 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-28 | 1 | lista | — |
| RF-18 | 2 | lista | — |
| RF-21 | 2 | lista | — |
| RF-23 | 3 | lista | — |
| RF-24 | 3 | lista | — |
| RF-22 | 4 | lista | — |
| RF-14 | 5 | lista | — |
| RF-35 | 5 | lista | — |
| INT-1 | 6 | lista | — |

## Preguntas para smorales-ia
- **RF-28** · P1 · Si el arranque base falla (sin base de datos), ¿`GET health` debe seguir respondiendo 500 como hoy (S2) o responder 200 siempre (solo «el proceso vive»)? · **Bloquea:** no · **Se resuelve con:** `issue.md:26` (solo nombra las tareas) y `api/handler.ts:440,481-484`; se construye S2.
- **RF-28** · P2 · ¿Las demás rutas también deben dejar de esperar las diarias del arranque (hoy las espera todo, Respuesta RF-28 · P4 de #22)? · **Bloquea:** no · **Se resuelve con:** `issue.md:26` solo nombra `GET health`; se construye S3.
- **RF-18** · P1 · ¿Qué aviso reciben los operadores cuando llega un pago que no calza con ningún intento (`issue.md:19`)? El catálogo de RF-29/RF-30 no tiene ese evento. Propuesta: evento `operador_pago_sin_plan`, a operadores, solo correo, asunto «Pago sin plan asociado», cuerpo «{empresa} pagó {monto} y el pago no corresponde a ningún plan pedido. Revísalo en la consola: {enlace}.». Hasta la respuesta no se construye (no se inventa un texto) · **Bloquea:** no (el resto de RF-18 se construye; el aviso entra al reescribir la spec con la respuesta) · **Se resuelve con:** Spec §1.7 RF-29 y RF-30, respuesta de smorales-ia.
- **RF-18** · P2 · Un pago que no calza, ¿manda igual `pago_recibido` a los admins (con qué plan) o solo queda registrado (S4)? · **Bloquea:** no (S4) · **Se resuelve con:** `issue.md:19`, respuesta de smorales-ia.
- **RF-18** · P3 · El punto 2 (`issue.md:20`) queda para la spec de RF-21 de esta tanda (`01-spec-RF-21.md`), que aún no existe: al escribirla tiene que tomarlo en su SÍ, usando los intentos de S1, o queda sin dueño · **Bloquea:** no (para RF-18) · **Se resuelve con:** la spec de RF-21 y la de integración (INT-1).
- **RF-21** · P1 · Al volver a contratar desde `suspendida (impago)`, la suscripción anterior **pagada** (`pagado: true`) sigue viva en Mercado Pago y puede seguir reintentando su cuota; ¿se anula también para que no haya dos cobros? · **Bloquea:** no (esta spec anula solo lo «sin pagar», literal de `issue.md:20`; C7) · **Se resuelve con:** respuesta de `smorales-ia`; Spec RF-23 («el admin debe volver a contratar» solo tras la cancelación del proveedor).
- **RF-23** · P1 · El aviso a los operadores por una devolución o un contracargo (`issue.md:22`) no tiene evento ni texto en la Spec (RF-29 y RF-30 solo traen `operador_pago_manual`): ¿se agrega a la tabla «Textos de avisos» una fila nueva (destinatario `operadores`, solo correo, no apagable) y con qué asunto y cuerpo? · **Bloquea:** no (se construye sin ese aviso; va en §8) · **Se resuelve con:** Spec §1.7 RF-30, decisión de smorales-ia.
- **RF-23** · P2 · ¿El `{motivo}` del `pago_fallido` de una devolución es «Mercado Pago rechazó el cobro» (S2) u otro texto que fijes? · **Bloquea:** no (S2) · **Se resuelve con:** Spec §1.7 RF-30 (`pago_fallido`), respuesta de smorales-ia.
- **RF-23** · P3 · ¿`sincronizar` debe recuperar también una cancelación de la suscripción pagada cuya notificación se perdió? RF-18 solo pide recuperar pagos. · **Bloquea:** no (queda fuera) · **Se resuelve con:** Spec §1.6 RF-18, respuesta de smorales-ia.
- **RF-23** · P4 · Con la cuenta `activa`, la cancelación del cliente dentro de Mercado Pago, ¿mantiene el acceso hasta `periodoFin` (S3) o suspende en el acto? · **Bloquea:** no (S3) · **Se resuelve con:** Spec §1.6 RF-23 y RF-24, respuesta de smorales-ia.
- **RF-24** · P1 · La segunda frase del punto 4 («Una cancelación hecha por el cliente dentro de Mercado Pago se aplica como `suscripcion_cancelada`», `issue.md:22`) y la cancelación que Mercado Pago informa de un intento abandonado quedan para la spec de RF-23 de esta tanda (mismo bloque 3), que todavía no existe: si `01-spec-RF-23.md` no las toma en su SÍ, vuelven a esta spec antes de construir el bloque · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-23.md` de #63 (Spec §1.6 RF-23) o `01-spec-INT-1.md`.
- **RF-24** · P2 · ¿Una cuenta sin id guardado y sin preaprobación `authorized` ni `paused` debe responder algo distinto del 500 genérico (por ejemplo un 409 con texto propio)? Hoy responde el 500 (C10, como `.fabrica/tareas/22/01-spec-RF-24.md` C8) · **Bloquea:** no · **Se resuelve con:** respuesta de smorales-ia en el issue.
- **RF-22** · P1 · ¿`POST jobs/:id/files` debe admitir varios archivos en una sola petición por sobre el tope de un archivo (el método `api.uploadFiles` del SDK, que hoy ninguna pantalla usa)? Con S1, un lote de más de `maxFileBytes` + 64 KiB responde 413. · **Bloquea:** no · **Se resuelve con:** una respuesta de smorales-ia en el issue: la Spec no trata la subida de archivos de un trabajo (grep de `jobs/:id/files` sin resultados en la Spec) y RO-110 solo nombra el tope de un archivo.
- **RF-14** · P1 · ¿Se quiere además una comprobación a mano en `dev` con Brevo real (invitar a un correo de prueba y revisar el log de Railway)? La nube no tiene red hacia Brevo, así que esta tanda no la hace. · **Bloquea:** no · **Se resuelve con:** una respuesta de smorales-ia en el issue (issue.md:32 pide «un proveedor de correo real configurado»).
- **RF-35** · P1 · ¿Un `.env.example` (sin secretos, plantilla de variables) también debe quedar fuera de la copia? Hoy el genérico no tiene ninguno · **Bloquea:** no · **Se resuelve con:** `issue.md:30` dice «nunca copia `.env*`» sin excepción; se construye S1 (también se excluye).
- **INT-1** · P1 · Si `smorales-ia` responde «sí» a `01-spec-RF-21.md` P1 (anular también la suscripción pagada al volver a contratar desde impago), C5 cambia a «`PUT MP/preapproval/pre-2` con `canceled` antes del `POST`» · **Bloquea:** no (C5 sigue el literal «sin pagar» de `issue.md:20`) · **Se resuelve con:** la respuesta a esa pregunta en el issue.
