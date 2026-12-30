# Construcción · tarea 123 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/contratar.ts | M | Nueva constante exportada `ANTERIOR_EN_REVISION` (409 literal del issue, como `SUSPENDIDA_POR_OPERADOR`, S5). Nueva función privada `vivaPorAnular`: con la cuenta `suspendida (impago)` devuelve la suscripción viva (`suscripcionViva`, #92 S1) aún no anulada (S3) y su pasarela (`pasarelaDeSuscripcion`, #92 S2; ambas importadas de `plataforma/suscripciones.ts`, sin cambiarlas). En `contratar`, tras las comprobaciones de hoy y la lectura de la empresa y antes de toda llamada a la pasarela, si hay viva y su pasarela es `undefined` o distinta de la elegida → 409 (también con el elegido `manual`, que no trae `anular`; S4). `anularAnteriores` recibe la viva ya elegida en lugar de compararla con `sus.proveedor` (el último pago, que tras un pago manual es `manual`); la regla de los intentos sin pagar no cambia. Cabecera y comentario de `anularAnteriores` al día. |

`capabase_core/test/cobro-contratar-viva.test.ts` (candado) ya lo creó la etapa 2; no lo toqué.

## Criterios → test que lo cubre
- C1 → `capabase_core/test/cobro-contratar-viva.test.ts` › «C1 · desde impago tras un pago manual se anula la suscripción viva antes de crear la nueva» (verde)
- C2 → mismo archivo › «C2 · si falla la anulación, 502 sin crear la nueva y el reintento la completa» (verde)
- C3 → mismo archivo › «C3 · pasarela desconocida o distinta de la elegida responde 409 sin efectos» (verde, las tres variantes)
- C4 → mismo archivo › «C4 · sin suscripción externa no hay anulaciones» (verde)
- C5 → mismo archivo › «C5 · lo ya cancelado o anulado no se vuelve a anular» (verde)
- C6 → `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/cobro-manual.test.ts test/integracion-cobro-seguro.test.ts test/cobro-suscripcion-viva.test.ts test/cobro-contratar-viva.test.ts` → 9 archivos, 181 tests, todos pasan (código 0)

Además: `pnpm --filter @capabase/core test` → 130 archivos, 1543 tests en verde. `pnpm typecheck` en verde en los cuatro paquetes después de `pnpm install --frozen-lockfile` (antes fallaba el jurídico con `TS2307 @sentry/nextjs` por una instalación atrasada, no por este cambio). `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/123/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- ninguno (vuelta 1)

## Desvíos
- ninguno. Un cambio de comportamiento que la spec implica y conviene dejar escrito: antes, una pagada que la pasarela ya informó cancelada (`canceladaEnPasarela`) se volvía a anular desde impago si `proveedor` coincidía con el elegido; ahora no (alcance SÍ, «no se vuelve a anular»). Ninguna prueba vieja dependía de eso (C6 en verde).

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno

## Notas (fuera de alcance, FA-128)
- P1 y P2 de la spec siguen abiertas (Lemon Squeezy sin `anular`; 409 por intentos de otro proveedor): no se tocaron.
- Riesgo esperado alto por `capabase_core/src/cobro/**` (spec §6): no se bajó.
