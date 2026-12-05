# Tanda #18 · Tanda: capa estructural A · base de cuentas y plataforma

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 8 · listos 0 · parciales 0 · bloqueados 0 · por hacer 8
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.
- **Respuestas recibidas:** el issue cambió; se están rehaciendo todas las specs antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | aislamiento por empresa | RF-01, RF-02, RF-03 | sí | spec | — | 0 | — |
| 2 | sesiones | RF-04, RF-05 | no | spec | — | 0 | — |
| 3 | avisos y correo | RF-25, RF-26, RF-27, RF-29, RF-30 | no | spec | — | 0 | — |
| 4 | verificación, recuperación e invitaciones | RF-06, RF-07, RF-08, RF-09 | no | spec | — | 0 | — |
| 5 | planes, límites y estado | RF-10, RF-11, RF-12, RF-13 | no | spec | — | 0 | — |
| 6 | operadores y acceso | RF-14 | no | spec | — | 0 | — |
| 7 | consola y soporte | RF-15, RF-16, RF-17 | no | spec | — | 0 | — |
| 8 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-01 | 1 | lista | — |
| RF-02 | 1 | lista | — |
| RF-03 | 1 | lista | — |
| RF-04 | 2 | lista | — |
| RF-05 | 2 | lista | — |
| RF-25 | 3 | lista | — |
| RF-26 | 3 | lista | — |
| RF-27 | 3 | lista | — |
| RF-29 | 3 | lista | — |
| RF-30 | 3 | lista | — |
| RF-06 | 4 | lista | — |
| RF-07 | 4 | lista | — |
| RF-08 | 4 | lista | — |
| RF-09 | 4 | lista | — |
| RF-10 | 5 | lista | — |
| RF-11 | 5 | lista | — |
| RF-12 | 5 | lista | — |
| RF-13 | 5 | lista | — |
| RF-14 | 6 | lista | — |
| RF-15 | 7 | lista | — |
| RF-16 | 7 | lista | — |
| RF-17 | 7 | lista | — |
| INT-1 | 8 | lista | — |

## Preguntas para smorales-ia
- **RF-05** · P1 · Con RF-04 el servidor sí guarda una lista de sesiones, y `capabase_core/docs/PRIVACIDAD.md` §3 («El servidor no guarda una lista de tokens», líneas 49-51) queda desactualizado; `01-spec-RF-04.md` §4 no nombra ese archivo. ¿Lo corrige RF-04 en su bloque, o INT-1? · **Bloquea:** no (esta spec solo toca el párrafo de §2) · **Se resuelve con:** Spec §1.3 RF-04 y `01-spec-RF-04.md` §4.
- **RF-26** · P1 · Choque entre la respuesta INT-1 · P6 y la Spec: la respuesta fija `htmlCorreo(asunto, cuerpo, boton?)`, sin el producto, y Spec §1.7 RF-26 pide «HTML mínimo: nombre del producto, párrafos y un botón». En `pago_recibido` y `soporte_ingreso` ni el asunto ni el cuerpo traen `{producto}` y no hay enlace (tampoco botón «Abrir {producto}»), así que el producto no saldría. Gana la Spec: `htmlCorreo` conserva sus tres primeros parámetros tal cual y suma un 4.º opcional, `producto` (C11), que RF-25 pasa con el `producto` con que se arma el módulo de avisos (`pack.branding.productName`, `01-spec-RF-29.md` §3). Si `smorales-ia` prefiere que el HTML no lleve el producto, basta una línea en la Spec y C11 pierde `Producto Prueba` · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-26 y tabla «Textos de avisos (RF-30)», filas `pago_recibido` y `soporte_ingreso`; la reescritura de `01-spec-RF-25.md`.
- **RF-27** · P1 · `pago_recibido` no aparece en la lista de INT-1 · P9 (ni entre los que no se apagan ni entre los que sí): ¿se confirma que no se puede apagar (S1), o se puede apagar? · **Bloquea:** no (S1; cambia un valor en `catalogo.ts` y una línea de C1 y C4) · **Se resuelve con:** Spec §1.7 RF-27 y §1.6 RF-18.
- **RF-29** · P1 · La respuesta INT-1 · P9 enumera «los de cobro» sin `pago_recibido` ni `operador_pago_manual`; esta spec los deja sin apagar por S3 (aceptado en `issue.md:35`). ¿Se confirma, o `pago_recibido` se puede apagar? · **Bloquea:** no (un valor por evento en `catalogo.ts`; `operador_pago_manual` no está en la lista de preferencias de RF-27) · **Se resuelve con:** Spec §1.7 RF-27 y §1.6 RF-18.
- **RF-07** · P1 · ¿Un correo de recuperación que falló cuenta para el máximo de 3 por correo por hora? Ningún criterio lo fija (S5) · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-07 («envía un enlace … máximo 3 por correo por hora») y la respuesta INT-1 · P7.
- **RF-08** · P1 · Con la respuesta RF-09 · P5 tal como está escrita («para el mismo correo»), si la empresa B invita un correo que tiene una invitación pendiente de A, la de A queda anulada (y el admin de A la ve desaparecer). ¿Así se quiere, o la regla vale solo dentro de la misma empresa? Ningún criterio fija el caso entre empresas · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-08, RF-09 y §1.1 RN-08 (un correo, una sola cuenta por SaaS).
- **RF-14** · P1 · La reescritura de `01-spec-RF-16.md` (bloque 7) debe dejar las 3 rutas de `plataforma/operators` como ya construidas y sumarles solo la fila de bitácora, en vez de construirlas («Choque de RF-14 con RF-16» de su §6) · **Bloquea:** no · **Se resuelve con:** `issue.md:35` (acepta S1 de esta spec) y Spec §1.5 RF-14 y RF-16.
- **RF-14** · P2 · Si el correo de una invitación de operador falla, ¿la ruta responde 201 (S11, RN-09) o un error que avise al operador que invita? · **Bloquea:** no (ningún Cn mide la falla de la invitación) · **Se resuelve con:** Spec §1.5 RF-14 y §1.1 RN-09.
- **RF-14** · P3 · Con el proveedor `consola`, el operador invitado (no el primero) no recibe su enlace por ningún lado (`01-spec-RF-16.md` P7) · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-14 («sale una vez en el log» solo para el arranque) y §1.7 RF-26.
- **RF-16** · P1 · Dar de baja una empresa (`DELETE org`): ¿borra también sus `cobros` (registro contable) y sus filas de `bitacora_plataforma`? La respuesta RF-25 · P2 (`issue.md:34`) nombra avisos, sesiones, tokens, suscripción e invitaciones, no cobros; esta RF no cambia la baja · **Bloquea:** no · **Se resuelve con:** Spec §1.6 (RF-22) y la regla de privacidad de la baja.
