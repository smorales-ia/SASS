# Construcción · tarea 67 · bloque 1/8 (RF-79 · cola persistente) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cola/cola.ts | A | `Cola` (`encolar`, `tomar`, `renovar`, `terminar`, `soltar`, `quitarDeTrabajo`, `quitarDeEmpresa`, y `todos` para el arranque), `TrabajoCola`, `TipoTrabajo`, `PedidoCola`, `CAPACIDAD_POR_SERVIDOR = 2`, `MAX_REINTENTOS = 3`, `PLAZO_TOMA_MS = 15 min`. Es el único archivo que abre `"cola_trabajos"`. La toma es un `update` que vuelve a comprobar que el trabajo sigue libre; las tomas de una misma cola van de a una (así se cumple la regla de una por empresa con lo leído). `renovar`/`terminar`/`soltar` solo actúan sobre la toma propia (mismo `servidor` y, si el motor pasa el trabajo tomado, mismos `intentos` y `creado`) |
| capabase_core/src/engine/capabase.ts | M | Sin `createLimiter` ni `launch`. `readonly cola`. Las 5 acciones encolan con `encolar(tipo, job, por)` (`process` → `leer`, `processClosing` → `leer_cierre`, `approveClosing` → `generar_cierre`, `approve`/`regenerate` → `generar`) y responden igual que antes. `bombear()` toma mientras haya lugar (capacidad 2): se llama al encolar, al terminar cada corrida, al terminar `started` y cada minuto (`COLA_REVISION_MS`, con `.unref()`). `lanzar` + `correrTrabajo`: relee el documento con su empresa; si no existe o no está en el estado que lo encoló, lo quita sin correrlo; si llega `agotado`, deja el documento interrumpido; bien, cancelado o con `UserFacingError` → `terminar`; falla inesperada → `soltar` y, si se agota, `fallarTrabajo` (el error de hoy, por lectura o generación, del documento o del cierre). `step` renueva la toma (con `AsyncLocalStorage`) y se detiene con `CancelError` si el trabajo ya no es suyo. Los 4 `run*` ya no atrapan sus errores: decide `correrTrabajo`. `init()` salta los documentos y cierres con trabajo en la cola; `interrumpir`/`interrumpirCierre` se extrajeron de `init()` y se reutilizan para el agotado. `cancel`/`deleteJob` → `quitarDeTrabajo`; `deleteOrg` → `quitarDeEmpresa`. `failJob` deja en `audit[].detail` el mensaje saneado (como `failClosing`), no `e.message` |
| capa_estructura_sass/01-diseno-construccion.md | M | Fila `cola_trabajos` (plataforma) en la tabla de §3 |

`tareas-hora.test.ts` e `integracion-cobro-seguro.test.ts` no se tocaron: siguen verdes con la revisión de la cola por minuto.

## Criterios → test que lo cubre
Todos en verde en local con `cd capabase_core && pnpm exec vitest run test/cola.test.ts test/cola-motor.test.ts` (18/18, repetido 5 veces junto a `tareas-hora` e `integracion-cobro-seguro`: 39/39 cada vez).
- RF-79 · C1 → capabase_core/test/cola.test.ts › «C1 · encolar es idempotente en los tres almacenes»
- RF-79 · C2 → cola.test.ts › «C2 · dos servidores no toman el mismo trabajo»
- RF-79 · C3 → cola.test.ts › «C3 · una empresa tiene un solo trabajo en curso»
- RF-79 · C4 → cola.test.ts › «C4 · un intento más 3 reintentos»
- RF-79 · C5 → cola.test.ts › «C5 · un trabajo vencido se retoma y uno renovado no»
- RF-79 · C6 → cola.test.ts › «C6 · vencido sin reintentos queda agotado»
- RF-79 · C7 → cola.test.ts › «C7 · quitar los trabajos de un documento y de una empresa»
- RF-79 · C8 → capabase_core/test/cola-motor.test.ts › «C8 · leer y generar pasan por la cola»
- RF-79 · C9 → cola-motor.test.ts › «C9 · ninguna corrida fuera de la cola»
- RF-79 · C10 → cola-motor.test.ts › «C10 · dos trabajos a la vez por servidor»
- RF-79 · C11 → cola-motor.test.ts › «C11 · un reinicio retoma lo pendiente y no roba lo vigente»
- RF-79 · C12 → cola-motor.test.ts › «C12 · lo interrumpido se retoma al vencer su plazo»
- RF-79 · C13 → cola-motor.test.ts › «C13 · lo de antes de la cola sigue quedando interrumpido»
- RF-79 · C14 → cola-motor.test.ts › «C14 · una falla inesperada se reintenta»
- RF-79 · C15 → cola-motor.test.ts › «C15 · agotados los reintentos queda el error de hoy»
- RF-79 · C16 → cola-motor.test.ts › «C16 · un error para la persona no se reintenta y un agotado queda interrumpido»
- RF-79 · C17 → cola-motor.test.ts › «C17 · cancelar y borrar sacan los trabajos de la cola»
- RF-79 · C18 → cola-motor.test.ts › «C18 · una empresa sola procesa de a un documento»
- RF-79 · C19 → `pnpm --filter @capabase/core test` (108 archivos, 1276 pruebas, código 0) y `pnpm --filter capausuario_nicho_juridico test` (38 archivos, 162 pruebas, código 0), corridos en local; el gate los repite.

Además: `pnpm typecheck` en verde en todo el monorepo (antes faltaba `@sentry/nextjs` en `node_modules` del jurídico: se resolvió con `pnpm install --frozen-lockfile`, sin cambiar el lockfile), `pnpm lint` sin avisos en los archivos tocados, `pnpm brain:check` con 0 errores, y `base-vigente.mjs revisar` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `Cola.todos()` es un método más que los de §3: `init()` lo usa para saber qué documentos siguen en la cola sin abrir `"cola_trabajos"` fuera de `cola.ts` (C7).
- `renovar`, `terminar` y `soltar` reciben un último argumento opcional, `tomado`, que no está en §3. Sirve para que una corrida vieja (cancelada y vuelta a encolar, o retomada por otro servidor al vencer) no renueve, quite ni devuelva la toma nueva. `renovar` responde `boolean`; con `false`, `step` corta la corrida. Si el trabajo ya no es de este servidor, `soltar` responde `"reintentar"` sin tocarlo, para que nadie marque error en un documento que sigue otro.
- Un `leer` también se acepta con el documento en `generando`. Es el caso de una lectura sin revisión que falló en la generación que la sigue: se reintenta entera (S6) y el error, si se agota, es `error_generacion`, como hoy.

## Notas fuera de alcance (FA-128)
- La regla de una por empresa no se puede garantizar entre dos servidores que toman al mismo tiempo trabajos distintos de la misma empresa: la toma se arma solo con `update` (S2) y no puede leer otras filas dentro de la misma transacción. Dentro de un servidor sí se cumple siempre. Hoy hay un solo servidor (ADR-048). Cerrarla del todo pediría un candado por empresa o un método nuevo del almacén: va como otra tarea.
- Los cierres (`leer_cierre`, `generar_cierre`) no tienen `step`, así que no renuevan su toma durante la corrida. Uno que dure más de 15 minutos podría retomarlo otro servidor.
- `createLimiter` queda exportado en `util/misc.ts` y ya nadie lo usa. Borrarlo está fuera de §4.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
