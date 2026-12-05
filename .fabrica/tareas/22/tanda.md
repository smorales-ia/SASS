# Tanda #22 · Tanda: capa estructural B · cobro, tareas y bienvenida

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 6 · listos 0 · parciales 0 · bloqueados 0 · por hacer 6
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | proveedor, contrato y facturación | RF-18, RF-19, RF-20 | sí | spec | — | 0 | — |
| 2 | Mercado Pago | RF-21 | no | spec | — | 0 | — |
| 3 | historial, morosidad y cambios | RF-22, RF-23, RF-24 | no | spec | — | 0 | — |
| 4 | tareas programadas | RF-28 | no | spec | — | 0 | — |
| 5 | bienvenida | RF-31, RF-32, RF-33 | no | spec | — | 0 | — |
| 6 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-18 | 1 | lista | — |
| RF-19 | 1 | lista | — |
| RF-20 | 1 | lista | — |
| RF-21 | 2 | lista | — |
| RF-22 | 3 | lista | — |
| RF-23 | 3 | lista | — |
| RF-24 | 3 | lista | — |
| RF-28 | 4 | lista | — |
| RF-31 | 5 | lista | — |
| RF-32 | 5 | lista | — |
| RF-33 | 5 | lista | — |
| INT-1 | 6 | lista | — |

## Preguntas para smorales-ia
- **RF-18** · P1 · El «período nuevo» de un pago confirmado, ¿empieza el día del pago (S2) o sigue desde el fin del período o de la prueba vigente (quien paga en el día 5 de 14 de prueba perdería 9 días)? · **Bloquea:** no (S2) · **Se resuelve con:** Spec RF-18 («período nuevo»), respuesta de smorales-ia.
- **RF-18** · P2 · En «Recibimos el pago de {monto} … período {periodo}», ¿el monto va «$49.000» y el período «2026-12», o el período como «diciembre de 2026»? · **Bloquea:** no (S3) · **Se resuelve con:** Spec RF-30, respuesta de smorales-ia.
- **RF-18** · P3 · Un pago confirmado con la cuenta `suspendida` por el operador (`suspendidaPor: "operador"`), ¿la reactiva como dice RF-18 o la suspensión del operador manda? · **Bloquea:** no (S4) · **Se resuelve con:** Spec RF-18 y RF-16, respuesta de smorales-ia.
- **RF-18** · P4 · `POST plataforma/orgs/:id/sync` (RF-16) sigue en «cobro manual: sin cambios»; RF-20 y RF-21 lo dejan como está y RF-18 no lo nombra. ¿Debe llamar a `sincronizar` del proveedor de la empresa y aplicar lo que devuelva? · **Bloquea:** no · **Se resuelve con:** Spec RF-16 («sync») y diseño §9.1 («botón Sincronizar de la consola»), respuesta de smorales-ia.
- **RF-19** · P1 · ¿El 400 de un RUT inválido dice «Revisa el RUT: no parece válido»? · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-19 (no fija el texto); patrón de `capabase_core/src/engine/capabase.ts:318`. Se construye con S1.
- **RF-19** · P2 · ¿`PUT account/billing-profile` acepta campos vacíos (los exige solo contratar) o responde 400 si falta alguno? · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-19 «obligatorios para contratar». Se construye con S2.
- **RF-19** · P3 · ¿La sesión (`GET auth/me`, `GET settings`, login, aceptar invitación) deja de traer `perfilFacturacion` para todos los roles, incluido el admin? · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-19 «Solo admins». Se construye con S5.
- **RF-19** · P4 · ¿Se valida el formato del correo de facturación (con «Revisa el correo: no parece válido») y se guarda el RUT con el formato `12.345.678-9` (`formatRut`)? · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-19 (no lo pide); RF-21 lo usa como `payer_email`. Se construye sin validar el correo y sin reformatear (S6).
- **RF-19** · P5 · La spec de RF-20 (mismo bloque 1) aún no está escrita: debe crear `POST account/subscribe`, su caso en la matriz de aislamiento y llamar primero a la función del 400 de esta RF (C9–C11). · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-20 (nombra la ruta) y la spec de integración `01-spec-INT-1.md` de esta tanda.
- **RF-20** · P1 · Con cobro manual, ¿el plan pedido en `POST account/subscribe` se guarda para que el pago del operador lo active solo, o el operador lo fija con `change-plan` antes de registrar el pago (S1)? · **Bloquea:** no · **Se resuelve con:** Spec RF-20 (no lo dice) y RF-16; el diseño §9.2 dice «deja la suscripción en espera».
- **RF-20** · P2 · Un correo a un operador que falla queda `pendiente`, pero el reintento horario lo descarta (`avisos.ts:250-253` busca a la persona por `uid` y un operador no tiene). ¿Los correos a operadores se reintentan como los demás (RF-25)? · **Bloquea:** no · **Se resuelve con:** Spec RF-25 y RF-14; hoy el operador lo ve `fallido` en `GET plataforma/notifications`.
- **RF-20** · P3 · ¿Se puede contratar un plan oculto (`visible: false`)? · **Bloquea:** no · **Se resuelve con:** Spec RF-10 y RF-16 (el operador sí asigna planes ocultos, `#18 01-spec-RF-16.md` S4).
- **RF-21** · P1 · ¿En qué archivo dejó el bloque 1 la interfaz `ProveedorCobro` y el selector de `CAPABASE_COBRO`? Si no es `capabase_core/src/cobro/proveedor.ts`, se corrige la fila de §4 · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-18.md` de esta tanda y el código del bloque 1 (lo coteja `01-spec-INT-1.md`).
- **RF-21** · P2 · Si la consulta a Mercado Pago falla durante una notificación, ¿la ruta responde un código distinto de 200 para que Mercado Pago reintente, o 200 y lo recupera `sincronizar`? · **Bloquea:** no · **Se resuelve con:** Spec RF-18 (ruta de notificaciones) y referencia §Notificaciones («reintenta cada 15 minutos» si no recibe 200 o 201).
- **RF-21** · P3 · Sin `CAPABASE_APP_URL`, ¿Mercado Pago queda elegido con un `back_url` relativo o se cae a `manual`? La Spec solo nombra `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` como sus variables (diseño §15: `CAPABASE_APP_URL` «sí, en producción») · **Bloquea:** no · **Se resuelve con:** Spec RF-18 «sin sus variables» y RF-21.
- **RF-22** · P1 · ¿El historial de cobros y la descarga de factura son solo para admins, como los datos de facturación (RF-19)? La spec sigue el texto de RF-22, que no restringe el rol (S1, C7) · **Bloquea:** no · **Se resuelve con:** Spec RF-22 (agregar «Solo admins» si así se quiere; C7 pasaría a 403 «Tu rol no permite esta acción» para editor y lector).
- **RF-22** · P2 · ¿El 404 de un cobro propio sin factura dice «El cobro no tiene factura»? · **Bloquea:** no · **Se resuelve con:** Spec RF-22 (hoy no fija el texto).
- **RF-23** · P1 · ¿Al suspender por impago (día 10) se emite también `cuenta_suspendida` a los admins y, si es así, qué texto va en su `{motivo}`? · **Bloquea:** no (S: no se emite; RF-23 no lo nombra) · **Se resuelve con:** RF-23 y RF-30 (fila `cuenta_suspendida`), respuesta de smorales-ia.
- **RF-23** · P2 · Con cobro manual, ¿qué texto lleva `{motivo}` en «No pudimos cobrar el plan {plan} de {empresa}: {motivo}.» (hoy saldría `______`)? · **Bloquea:** no (S4) · **Se resuelve con:** RF-30, respuesta de smorales-ia.
- **RF-23** · P3 · ¿El bloque 1 dejó el punto único de eventos en `capabase_core/src/cobro/aplicar.ts`? · **Bloquea:** no (S1) · **Se resuelve con:** `01-spec-RF-18.md` de esta tanda.
- **RF-23** · P4 · ¿La tarea `cobros` sincroniza también las suscripciones en `pago_pendiente` (recuperaría un pago cuya notificación se perdió durante la gracia), o solo las `activa` como dice RF-23? · **Bloquea:** no (S5) · **Se resuelve con:** RF-23, respuesta de smorales-ia.
- **RF-23** · P5 · Con `suscripcion_cancelada` en mora, ¿la cuenta sigue su curso hasta `suspendida (impago)` o pasa a otro estado o motivo? · **Bloquea:** no (S6) · **Se resuelve con:** RF-23, respuesta de smorales-ia.
- **RF-24** · P1 · ¿Cambiar, cancelar y reanudar el plan son solo para admins (S3)? · **Bloquea:** no · **Se resuelve con:** Spec RF-24 (agregar «Solo admins» o el rol que corresponda), respuesta de smorales-ia.
- **RF-24** · P2 · ¿Qué textos llevan los 409 de RF-24 («Tu cuenta no tiene un plan en curso», «Tu plan ya está cancelado», «Tu plan no tiene una cancelación pendiente»)? · **Bloquea:** no (S4) · **Se resuelve con:** Spec RF-24 (hoy solo fija «Quita personas antes de cambiar a este plan»).
- **RF-24** · P3 · Con `mercadopago`, ¿qué pasa al cambiar a un plan sin precio (RN-07: «se contrata solo con cobro manual»), a un plan oculto, o al pedir un cambio con la cancelación pendiente? · **Bloquea:** no (ningún criterio lo fija; §3 NO) · **Se resuelve con:** Spec RF-24, RN-07 y RF-10, respuesta de smorales-ia.
- **RF-24** · P4 · Al cerrar la cancelación (`suspendida (cancelacion)`), ¿se emite `cuenta_suspendida` a los admins y con qué `{motivo}`? · **Bloquea:** no (no se emite; RF-24 no lo nombra) · **Se resuelve con:** RF-24 y RF-30 (fila `cuenta_suspendida`); misma pregunta que `01-spec-RF-23.md` P1 para impago.
- **RF-24** · P5 · ¿`GET account` entrega `cancelarAlFinal` (y el plan próximo) para que la pantalla Plan muestre «Reanudar plan» y la fecha de término, como hace `v0/plan` (`plan-actual.tsx:32,63`)? · **Bloquea:** no (para esta tanda solo backend) · **Se resuelve con:** Spec RF-11 (lista de campos de `GET account`) y RF-39.
- **RF-24** · P6 · ¿Cambiar de plan exige el correo confirmado, como contratar (RF-06)? · **Bloquea:** no (S3) · **Se resuelve con:** Spec RF-06 y RF-24.
- **RF-28** · P1 · ¿La ruta de tareas debe quedar fuera de `CAPABASE_OPERADOR_IPS` (la llama n8n desde otra IP) o sigue la regla de toda ruta `plataforma/…`? · **Bloquea:** no (S4: sigue la regla; si `CAPABASE_OPERADOR_IPS` está puesta en un ambiente, la IP de n8n tiene que estar en la lista) · **Se resuelve con:** RF-14 y RF-28, respuesta de smorales-ia.
- **RF-28** · P2 · ¿Qué texto lleva el 401 de un Bearer equivocado? · **Bloquea:** no (S3; C10 no fija el texto) · **Se resuelve con:** RF-28, respuesta de smorales-ia.
- **RF-28** · P3 · Una tarea diaria que falla, ¿se reintenta en la próxima llamada horaria (S2) o espera al día siguiente? · **Bloquea:** no (S2) · **Se resuelve con:** RF-28 («se salta si ya corrió»), respuesta de smorales-ia.
- **RF-28** · P4 · ¿Las diarias del arranque pueden demorar que el servidor responda (S5, como hoy la purga) o deben correr en segundo plano? Con un proveedor de pago lento, `cobros` alarga el arranque del primer despliegue del día. · **Bloquea:** no (S5) · **Se resuelve con:** RF-28, respuesta de smorales-ia.
- **RF-28** · P5 · Si en un mismo día la empresa pasa del 80 % al 100 %, ¿salen los dos avisos de cuota (S6) o solo el de 100 %? · **Bloquea:** no (S6) · **Se resuelve con:** RF-28 y RF-30, respuesta de smorales-ia.
- **RF-31** · P1 · ¿El paso `empresa` queda sin hacer mientras el nombre sea «Mi organización» (el que pone el núcleo si el registro llega sin nombre), o está hecho desde el registro? La v0 muestra una cuenta nueva con `empresa` sin hacer (`capa_estructura_sass/v0/bienvenida/lib/mock.ts:223`). · **Bloquea:** no · **Se resuelve con:** Spec §1.8 RF-31 «nombre de la empresa definido». Se construye con S1.
- **RF-31** · P2 · ¿«Trabajo generado» es un trabajo con documentos en `outputs` (aunque haya vuelto a revisión) o uno en estado `generada`? La spec de RF-33 (mismo bloque 5, aún sin escribir) debe usar la misma regla para `bienvenida_recordatorio` («día 3 sin trabajo generado»); la spec de integración `01-spec-INT-1.md` puede unirlas. · **Bloquea:** no · **Se resuelve con:** Spec §1.8 RF-31 y RF-33. Se construye con S2.
- **RF-31** · P3 · ¿Cuenta para `equipo` una invitación anulada o vencida, o solo una vigente o aceptada? · **Bloquea:** no · **Se resuelve con:** Spec §1.8 RF-31 «al menos una persona invitada». Se construye con S3.
- **RF-31** · P4 · ¿Leer la bienvenida es de cualquier rol, y omitir u ocultar solo del admin? · **Bloquea:** no · **Se resuelve con:** Spec §1.9 RF-35 y RF-37 (la Spec RF-31 no nombra roles). Se construye con S5.
- **RF-31** · P5 · ¿El 400 al omitir otro paso dice «Este paso no se puede omitir»? · **Bloquea:** no · **Se resuelve con:** Spec §1.8 RF-31 (no fija el texto). Se construye con S7.
- **RF-31** · P6 · La v0 marca `primer_trabajo` como omitible (`capa_estructura_sass/v0/bienvenida/lib/mock.ts:215`); la Spec RF-31 dice «solo `equipo`». Gana la Spec (C1, C8); la pantalla de RF-37 deberá seguirla. · **Bloquea:** no · **Se resuelve con:** Spec §1.8 RF-31.
- **RF-32** · P1 · ¿El 404 sin muestras dice «Este producto no tiene documentos de muestra»? · **Bloquea:** no · **Se resuelve con:** Spec RF-32 (hoy no fija el texto; la interfaz no lo muestra).
- **RF-32** · P2 · ¿El trabajo de muestra lo puede pedir un editor además del admin, como cualquier trabajo (S6, C4)? · **Bloquea:** no · **Se resuelve con:** Spec RF-32 (agregar «Solo admins» si así se quiere; C4 cambiaría para el editor a 403).
- **RF-33** · P1 · ¿RF-28 deja la lista de tareas en `capabase_core/src/tareas/tareas.ts`? · **Bloquea:** no (S1) · **Se resuelve con:** `01-spec-RF-28.md` de esta tanda.
- **RF-33** · P2 · Al cerrar la prueba, ¿se emite también `cuenta_suspendida` (motivo «fin de la prueba») además de `prueba_terminada`? · **Bloquea:** no (S7: no) · **Se resuelve con:** RF-33 y RF-30, respuesta de smorales-ia.
- **RF-33** · P3 · ¿«Trabajo generado» es un trabajo con documento generado (`outputs` no vacío) o con `status: "generada"` en este momento? · **Bloquea:** no (S3) · **Se resuelve con:** RF-31 y RF-33, `01-spec-RF-31.md`.
- **RF-33** · P4 · Con varios admins, ¿el recordatorio del día 3 saluda a cada uno por su nombre (hoy `emitir` arma un solo texto por emisión) o va solo a quien creó la cuenta? · **Bloquea:** no (S4) · **Se resuelve con:** RF-30 (fila `bienvenida_recordatorio`: «admins»), respuesta de smorales-ia.
- **RF-33** · P5 · Si la tarea `bienvenida` no corre el día 3 (servidor caído), ¿el recordatorio sale el día siguiente o se pierde? · **Bloquea:** no (S5: se pierde) · **Se resuelve con:** RF-33, respuesta de smorales-ia.
- **RF-33** · P6 · Con `{dias}` = 1 o 2 el asunto dice «Tu prueba termina en 1 días»: ¿se acepta o la Spec ajusta el texto? · **Bloquea:** no (con corridas diarias casi siempre sale 3) · **Se resuelve con:** RF-30, respuesta de smorales-ia.
- **INT-1** · P1 · La tarea `limpieza` (RF-28) borra los tokens con `expira` ≤ ahora en cualquier estado, y RF-31 cuenta para el paso `equipo` una invitación anulada o vencida (`01-spec-RF-31.md` S3, C3). Pasados 7 días, una empresa que solo anuló o dejó vencer su invitación vuelve a tener `equipo` sin hacer: ¿se acepta que el paso se deshaga o debe quedar hecho? · **Bloquea:** no (ningún criterio de la tanda llega a 7 días con una invitación anulada) · **Se resuelve con:** Spec RF-31 («al menos una persona invitada») y RF-28 («tokens vencidos»), respuesta de smorales-ia.
- **INT-1** · P2 · `01-spec-RF-24.md` C4 pide que el `fetch` reciba «exactamente 1 llamada» (el `PUT`) y su S1 supone el id de la preaprobación guardado por RF-21, pero `01-spec-RF-21.md` (§3 SÍ y NO, C17) la ubica con `GET /preapproval/search` antes del `PUT` y no guarda el id. ¿El bloque 3 lee su C4 como «exactamente 1 `PUT`» (S3)? · **Bloquea:** no (técnico; manda RF-21, que se construye antes) · **Se resuelve con:** `01-spec-RF-21.md` §3 y `01-spec-RF-24.md` C4.
- **INT-1** · P3 · Cuando el pago confirmado hace entrar el plan próximo, ¿`pago_recibido` nombra el plan nuevo (el que se pagó) o el anterior? · **Bloquea:** no (S6) · **Se resuelve con:** Spec RF-18, RF-24 y RF-30, respuesta de smorales-ia.
