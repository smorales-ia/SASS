# Tanda #63 · Tanda: cierre 1 · cobro seguro y robustez del núcleo

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 5/6 «alta de operador y nicho nuevo»
- **Bloques:** 6 · listos 4 · parciales 0 · bloqueados 0 · por hacer 2

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | tareas programadas y salud | RF-28 | sí | cerrada | listo | 1 | — |
| 2 | aplicar pagos, contratar y tope de notificación | RF-18, RF-21 | no | cerrada | listo | 1 | — |
| 3 | morosidad, devoluciones y cancelación | RF-23, RF-24 | no | cerrada | listo | 3 | — |
| 4 | historial y topes de cuerpo | RF-22 | no | cerrada | listo | 1 | — |
| 5 | alta de operador y nicho nuevo | RF-14, RF-35 | no | construccion | — | 1 | — |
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
- **RF-18** · P1 · ¿Hay en producción alguna suscripción de Mercado Pago creada antes de este cambio (sin intento guardado)? Si la hay, su cobro mensual no calzaría y la cuenta no se renovaría; habría que sembrar su intento a mano antes de desplegar · **Bloquea:** no (ADR-048: sin primer cliente) · **Se resuelve con:** `smorales-ia`, mirando el panel de Mercado Pago.
- **RF-21** · P1 · Si el admin tiene un intento de Mercado Pago sin pagar y vuelve a contratar un plan sin precio (cobro `manual`), ¿se anula también ese intento? Hoy no se anula: el enlace viejo queda vivo y, si se paga, RF-18 activa su plan. · **Bloquea:** no (S2; C14 c) · **Se resuelve con:** respuesta de `smorales-ia` en el issue. Si es «sí», `contratar` necesita además el proveedor elegido (`engine/capabase.ts:474`).
- **RF-21** · P2 · Si falla anular un intento **sin pagar**, ¿se responde el mismo 502 «No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.» que para la pagada (S1, C11), o el 500 genérico «Algo no salió bien. Inténtalo de nuevo en unos segundos.»? · **Bloquea:** no (S1) · **Se resuelve con:** respuesta de `smorales-ia` en el issue. `issue.md:44` lo fija solo para la pagada.
- **RF-23** · P1 · Con la cuenta `activa` y `cancelarAlFinal` puesto por una cancelación hecha en Mercado Pago, `POST account/resume` llama hoy a `reanudar` del proveedor (`PUT status authorized`) sobre una suscripción cancelada: ¿se rechaza antes con un 409 propio («vuelve a contratar», RF-23) o queda como hoy (si Mercado Pago lo rechaza, 500 genérico sin cambios)? · **Bloquea:** no (queda como hoy; `cobro/cambios.ts:99-103` no se toca) · **Se resuelve con:** Spec §1.6 RF-23 y RF-24, respuesta de smorales-ia.
