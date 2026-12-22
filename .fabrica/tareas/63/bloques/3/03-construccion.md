# Construcción · tarea 63 · bloque 3/6 (RF-23, RF-24) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | los dos pendientes de la vuelta 2 eran del probador-rojo (pruebas de regresión sobre código que ya existía) y quedaron en `da81ee7`; el código de la app no necesita cambios: los casos nuevos salen en verde con lo construido en la vuelta 2 |

Sin cambios en el código de la app en esta vuelta. Siguen como en las vueltas 1 y 2: `types.ts`, `proveedor.ts`,
`aplicar.ts`, `cambios.ts`, `mercadopago.ts`, `morosidad.ts`, `plataforma/suscripciones.ts`, `avisos/textos.ts`,
`avisos/catalogo.ts`, `contrato.test-kit.ts`. No toqué ningún test.

## Criterios → test que lo cubre
Comando del bloque (02-pruebas.md, 11 archivos): **193 pasan, 0 fallan** (salida 0).
- RF-23 · C1, C2, C3, C5, C6, C7, C11, C12, C13, C14, C17, C18 → `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C1 …» … «C18 …»
  (C1 suma «C1 · en un mismo lote de sincronizar, el pago confirmado se aplica antes que un rechazo o una devolución
  anteriores»; C13 suma «C13 · un cobro de la suscripción que la pasarela ya informó cancelada deja la cuenta activa hasta
  el nuevo fin»)
- RF-23 · C4, C10, C15, C16 → `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C4 …» (los dos), «C10 …», «C15 …», «C16 …»
- RF-23 · C8 → `capabase_core/test/avisos-catalogo.test.ts` › «RF-23 · C8 …»
- RF-23 · C9 y RF-24 · C8 → `capabase_core/test/cobro-contrato.test.ts` › «RF-23 · C9 …», «RF-24 · C8 …», y la batería «mercadopago» de `cobro-mercadopago.test.ts`
- RF-24 · C1–C4, C7 → `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C1 …» … «RF-24 · C7 …»
- RF-24 · C5, C6, C9, C10 → `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C5 …» … «RF-24 · C10 …»
- RF-24 · C11 → `capabase_core/test/integracion-cobro.test.ts` › «C3 …» y la suite entera
- RF-23 · C19 → `pnpm --filter @capabase/core test` (62 archivos, 786 pruebas, salida 0) y `pnpm typecheck` desde la
  raíz (salida 0, todos los paquetes `Done`)
- CE: `node scripts/fabrica/alcance.mjs verificar 63` → CE1, CE2, CE3 OK, «CUMPLE» (salida 0);
  `base-vigente.mjs revisar --spec .fabrica/tareas/63/01-spec.md` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- [probador-rojo] caso «C13 · un cobro de la suscripción que la pasarela ya informó cancelada…» en
  `cobro-morosidad-cierre.test.ts` → lo agregó la etapa 2 (`da81ee7`); con el código actual sale en verde. La línea que
  cubre sigue en `capabase_core/src/plataforma/suscripciones.ts:187` (`grep -n suscripcionExternaCancelada` la muestra).
- [probador-rojo] caso «C1 · en un mismo lote de sincronizar, el pago confirmado se aplica antes…» en
  `cobro-morosidad-cierre.test.ts` → lo agregó la etapa 2 (`da81ee7`); con el código actual sale en verde. La línea que
  cubre sigue en `capabase_core/src/cobro/morosidad.ts:153` (`const orden = [...eventos].sort(…)`).
- La comprobación por mutación la hizo y la anotó el probador-rojo en `02-pruebas.md` §Vuelta 3; no la repetí editando
  el código.

## Desvíos
- Ninguno. Sigue abierta la pregunta de producto de la vuelta 2 (ya en los descartes del aprobador): si un rechazo del
  mismo día que un pago aprobado, en el mismo lote, debe abrir la mora (hoy sí, por RF-23 · C2).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Sigue la nota de formato de la vuelta 1: `capabase_core/test/avisos-catalogo.test.ts:43`
  (`const A ="org_a_prueba";`, falta un espacio).
