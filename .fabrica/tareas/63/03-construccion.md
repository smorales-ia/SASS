# Construcción · tarea 63 · bloque 3/6 (RF-23, RF-24) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/suscripciones.ts | M | pendiente 1: en el `update` de `pagoConfirmado`, después de dejar la cuenta `activa` y borrar la mora (no en el retorno temprano de `suspendidaPor === "operador"`), `cancelarAlFinal = true` solo con `pagado` definido, `pagado.suscripcionExterna === x.suscripcionExterna` y `x.suscripcionExternaCancelada === x.suscripcionExterna`. Comentario del método al día |
| capabase_core/src/cobro/morosidad.ts | M | pendiente 2: `sincronizarEmpresa` pasa a `cobro.aplicar` una copia con los `pago_confirmado` primero (sort estable de JS, el resto en su orden); la notificación no cambia |

Sin cambios en los demás archivos de la vuelta 1 (siguen como se describió: `types.ts`, `proveedor.ts`, `aplicar.ts`,
`cambios.ts`, `mercadopago.ts`, `avisos/textos.ts`, `avisos/catalogo.ts`, `contrato.test-kit.ts`). No toqué ningún test.

## Criterios → test que lo cubre
Comando del bloque (02-pruebas.md, 11 archivos): **191 pasan, 0 fallan** (salida 0).
- RF-23 · C1, C2, C3, C5, C6, C7, C11, C12, C13, C14, C17, C18 → `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C1 …» … «C18 …»
- RF-23 · C4, C10, C15, C16 → `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C4 …» (los dos), «C10 …», «C15 …», «C16 …»
- RF-23 · C8 → `capabase_core/test/avisos-catalogo.test.ts` › «RF-23 · C8 …»
- RF-23 · C9 y RF-24 · C8 → `capabase_core/test/cobro-contrato.test.ts` › «RF-23 · C9 …», «RF-24 · C8 …», y la batería «mercadopago» de `cobro-mercadopago.test.ts`
- RF-24 · C1–C4, C7 → `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C1 …» … «RF-24 · C7 …»
- RF-24 · C5, C6, C9, C10 → `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C5 …» … «RF-24 · C10 …»
- RF-24 · C11 → `capabase_core/test/integracion-cobro.test.ts` › «C3 …» y la suite entera
- RF-23 · C19 → `pnpm --filter @capabase/core test` (62 archivos, 784 pruebas, salida 0), `pnpm --filter @capabase/core typecheck` (salida 0), `pnpm --filter capausuario_nicho_juridico test` (16 pruebas, salida 0), `pnpm typecheck` desde la raíz (paquetes `Done`)
- CE: `node scripts/fabrica/alcance.mjs verificar 63` → CE1, CE2, CE3 OK, «CUMPLE»; `base-vigente.mjs revisar --spec` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- [rev-codigo] `suscripciones.ts:179` (reintento cobrado de la suscripción ya cancelada en la pasarela) → atendido en
  `suscripciones.ts:187`, dentro de `pagoConfirmado`, después de `x.estado = "activa"` y del borrado de la mora; el retorno
  temprano de la suspensión por operador queda antes y no marca. `grep -n suscripcionExternaCancelada
  capabase_core/src/plataforma/suscripciones.ts` muestra la comparación en la línea 187 (entre 142 y el cierre del método).
  Comprobado aparte (prueba temporal fuera del repo, en el directorio temporal de la sesión, 4 casos en verde): `pago_pendiente`
  con `pre-1` cancelada y pago de `pre-1` → `activa` + `cancelarAlFinal`; pago de `pre-3` por intento con `pre-2` cancelada
  → sin `cancelarAlFinal`; pago manual → sin marca; suspendida por operador → sin marca.
- [rev-codigo] `morosidad.ts:151` (orden del lote de `sincronizar`) → atendido en `morosidad.ts:153`:
  `[...eventos].sort((a, b) => Number(b.tipo === "pago_confirmado") - Number(a.tipo === "pago_confirmado"))` y se pasa
  `orden` a `cobro.aplicar`; `grep -n pago_confirmado capabase_core/src/cobro/morosidad.ts` lo muestra. Comprobado con la
  misma prueba temporal: `[r1, c1, p1, r2, p2]` llega a `aplicar` como `[p1, p2, r1, c1, r2]` y el arreglo del proveedor no
  se modifica.

## Desvíos
- Ninguno frente a los pendientes. Una consecuencia que el aprobador debe conocer (no la cambié, es la regla C2 de la
  spec): en un mismo lote, un rechazo **del mismo día** que un pago ahora se aplica después de ese pago y deja la cuenta
  en mora (C2: «del mismo día o posterior se aplica»). Antes dependía del orden en que Mercado Pago listaba los cobros;
  si el rechazo venía antes que el pago del mismo día, terminaba `activa`. Es la misma salida que ya da hoy la
  notificación cuando el pago y luego el rechazo del mismo día llegan por separado. Si se quiere otro trato para el
  mismo día es una decisión de producto (pregunta para `<responsable>`), fuera de este bloque.
- Las pruebas extra de esta vuelta no van al repo: un archivo de prueba nuevo quedaría fuera de §4 (CE1). Si el
  aprobador las quiere, la etapa 2 puede sumar los dos casos a `cobro-morosidad-cierre.test.ts`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Sigue la nota de formato de la vuelta 1: `capabase_core/test/avisos-catalogo.test.ts:43`
  (`const A ="org_a_prueba";`, falta un espacio).
