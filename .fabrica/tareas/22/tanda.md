# Tanda #22 · Tanda: capa estructural B · cobro, tareas y bienvenida

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 6/6 «integración»
- **Bloques:** 6 · listos 5 · parciales 0 · bloqueados 0 · por hacer 1

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | proveedor, contrato y facturación | RF-18, RF-19, RF-20 | sí | cerrada | listo | 2 | — |
| 2 | Mercado Pago | RF-21 | no | cerrada | listo | 2 | — |
| 3 | historial, morosidad y cambios | RF-22, RF-23, RF-24 | no | cerrada | listo | 2 | — |
| 4 | tareas programadas | RF-28 | no | cerrada | listo | 1 | — |
| 5 | bienvenida | RF-31, RF-32, RF-33 | no | cerrada | listo | 2 | — |
| 6 | integración | INT-1 | no | construccion | — | 1 | — |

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
- **RF-18** · P1 · Con cobro `manual`, ¿«el pago» que compite con el `periodoFin` vigente es el instante en que se aplica (S1) o el `fecha` que anota el operador? · **Bloquea:** no (S1) · **Se resuelve con:** Respuesta RF-18 · P1, respuesta de smorales-ia.
- **RF-18** · P2 · Pagar con la cuenta `suspendida (fin_prueba)`, ¿avisa también `cuenta_reactivada`? · **Bloquea:** no (S3) · **Se resuelve con:** Respuesta RF-18 · P3 y Spec RF-30, respuesta de smorales-ia.
- **RF-18** · P3 · Un rechazo con la cuenta `suspendida` por el operador, por cancelación o por fin de prueba, ¿avisa `pago_fallido`? · **Bloquea:** no (S4) · **Se resuelve con:** Respuesta RF-18 · P3, `01-spec-RF-23.md` C8, respuesta de smorales-ia.
- **RF-18** · P4 · `POST plataforma/orgs/:id/sync` queda para el bloque 3 (Respuesta RF-18 · P4), pero la spec de RF-23 (o la de RF-22/RF-24) aún no lo trae en su SÍ: al reescribirla con las Respuestas tiene que tomarlo, o queda sin dueño · **Bloquea:** no (para este bloque) · **Se resuelve con:** `issue.md:25` y la reescritura de `01-spec-RF-23.md`.
- **RF-19** · P1 · ¿El ZIP de `GET org/export` (solo admin) sigue incluyendo `perfilFacturacion`, o la Respuesta RF-19 · P3 («el admin lo lee solo por `GET account/billing-profile`») lo quita también de ahí? · **Bloquea:** no · **Se resuelve con:** `issue.md:28` y `capabase_core/src/engine/capabase.ts:1446` («Exporta todos los datos de la organización»). Se construye con S4 (se mantiene).
- **RF-20** · P1 · Contratar el plan actual cuando ya hay un `planProximo` pedido antes, ¿lo borra (S10, C4) o lo deja? · **Bloquea:** no (S10) · **Se resuelve con:** respuesta RF-20 · P1 («si es el `planId` actual, sin `planProximo`»), smorales-ia.
- **RF-21** · P1 · Si la consulta de la vuelta a Mercado Pago falla, ¿el navegador vuelve igual a la pantalla del plan (S6) o ve un error? · **Bloquea:** no (S6) · **Se resuelve con:** Spec RF-18 («redirige a `/configuracion/plan?pago=confirmando`») y RF-21 («nunca activa por sí sola»), respuesta de smorales-ia.
- **RF-23** · P1 · Con el proveedor elegido distinto de `manual`, ¿una empresa cuyo `proveedor` es `manual` (plan sin precio) entra en mora por período vencido como dice S5, y una con `proveedor` de pasarela cuando el elegido pasó a ser `manual` (se quitaron sus variables) queda sin mora por período vencido? · **Bloquea:** no (S5) · **Se resuelve con:** RF-23, RF-18 y RN-09, respuesta de smorales-ia.
- **RF-24** · P1 · `change-plan` con el `planId` actual cuando hay un `planProximo` pendiente, ¿borra el plan próximo (vuelve al plan actual) y, con Mercado Pago, hace el `PUT` con el monto del plan actual (S9)? · **Bloquea:** no (S9; ningún criterio lo fija) · **Se resuelve con:** Spec RF-24 y Respuestas RF-20 · P1 y P3, respuesta de smorales-ia.
- **RF-31** · P1 · ¿La spec rehecha de RF-33 llama a `marcarPasosHechos` y a `tieneTrabajoGenerado` de `bienvenida/estado.ts` desde la tarea `bienvenida`, en vez de escribir las marcas por su cuenta? · **Bloquea:** no (S4; si RF-33 elige otro nombre, se alinea en el bloque 5, que construye las tres RF juntas) · **Se resuelve con:** `01-spec-RF-33.md` rehecha y `issue.md:57`, `:70`.
- **RF-33** · P1 · Un admin que se suma a la empresa entre el día 3 y el día 7, sin documentos, ¿recibe el recordatorio en la corrida siguiente (S4) o ya no, porque la empresa lo recibió? · **Bloquea:** no (S4) · **Se resuelve con:** `issue.md:68` («una vez por empresa») y `:67`, respuesta de smorales-ia.
