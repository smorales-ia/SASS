# Pruebas en rojo · tarea 67 · bloque 1/8 · RF-79 (cola persistente)

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | capabase_core/test/cola.test.ts | «C1 · encolar es idempotente en los tres almacenes» | `Cannot find module '../src/cola/cola'` (módulo que la spec crea) |
| C2 | capabase_core/test/cola.test.ts | «C2 · dos servidores no toman el mismo trabajo» | ídem |
| C3 | capabase_core/test/cola.test.ts | «C3 · una empresa tiene un solo trabajo en curso» | ídem |
| C4 | capabase_core/test/cola.test.ts | «C4 · un intento más 3 reintentos» | ídem |
| C5 | capabase_core/test/cola.test.ts | «C5 · un trabajo vencido se retoma y uno renovado no» | ídem |
| C6 | capabase_core/test/cola.test.ts | «C6 · vencido sin reintentos queda agotado» | ídem |
| C7 | capabase_core/test/cola.test.ts | «C7 · quitar los trabajos de un documento y de una empresa» | ídem |
| C8 | capabase_core/test/cola-motor.test.ts | «C8 · leer y generar pasan por la cola» | `el motor expone la cola: expected undefined to be defined` |
| C9 | capabase_core/test/cola-motor.test.ts | «C9 · ninguna corrida fuera de la cola» | `createLimiter(: expected true to be false` |
| C10 | capabase_core/test/cola-motor.test.ts | «C10 · dos trabajos a la vez por servidor» | `expected [] to deeply equal [ …(2) ]` (no hay trabajos en la cola) |
| C11 | capabase_core/test/cola-motor.test.ts | «C11 · un reinicio retoma lo pendiente y no roba lo vigente» | `expected [] to deeply equal [ …(2) ]` |
| C12 | capabase_core/test/cola-motor.test.ts | «C12 · lo interrumpido se retoma al vencer su plazo» | `expected [] to deeply equal [ …(2) ]` |
| C13 | capabase_core/test/cola-motor.test.ts | «C13 · lo de antes de la cola sigue quedando interrumpido» | pasa hoy: es la guarda de «como hoy» |
| C14 | capabase_core/test/cola-motor.test.ts | «C14 · una falla inesperada se reintenta» | `expected 'error_extraccion' to be 'pendiente_revision'` |
| C15 | capabase_core/test/cola-motor.test.ts | «C15 · agotados los reintentos queda el error de hoy» | `expected [ Array(1) ] to have a length of 4 but got 1` |
| C16 | capabase_core/test/cola-motor.test.ts | «C16 · un error para la persona no se reintenta y un agotado queda interrumpido» | `el motor expone la cola: expected undefined to be defined` |
| C17 | capabase_core/test/cola-motor.test.ts | «C17 · cancelar y borrar sacan los trabajos de la cola» | `expected [] to deeply equal [ …(2) ]` |
| C18 | capabase_core/test/cola-motor.test.ts | «C18 · una empresa sola procesa de a un documento» | `expected [] to deeply equal [ 'leer:job_…' ]` |

## Comando corrido
`cd capabase_core && pnpm exec vitest run test/cola.test.ts test/cola-motor.test.ts` → 1 pasado (C13) · 10 fallidos (C8–C12, C14–C18, por aserción) · `cola.test.ts` no carga (falta `src/cola/cola.ts`), así que sus 7 casos no se cuentan.

`pnpm typecheck` (en `capabase_core`): un solo error, `test/cola.test.ts(12,77): TS2307 Cannot find module '../src/cola/cola'`; desaparece al crear el módulo.

## Criterios sin test
- C19 · `pnpm --filter @capabase/core test` y `pnpm --filter capausuario_nicho_juridico test` · es la suite completa; la corre el gate.

## Lo que el test fija y la spec no dice letra por letra (para el constructor)
- `encolar`, `tomar`, `renovar` y `soltar` reciben el instante como `Date` en el último argumento; `creado` y `vence` son texto ISO.
- El motor llama `this.cola.encolar(...)` y `this.cola.soltar(...)` sobre la instancia `app.cola` (la prueba la espía); el primer argumento de `encolar` es exactamente `{ tipo, orgId, jobId, por }`.
- `cola.test.ts` espera `CAPACIDAD_POR_SERVIDOR` = 2, `MAX_REINTENTOS` = 3 y `PLAZO_TOMA_MS` = 15 minutos (S4).
- C15: el cuerpo de `GET jobs/<id>` no puede traer «falla de prueba». Hoy `failJob` guarda `e.message` crudo en `audit[].detail`, que viaja en ese cuerpo: hay que dejar ahí el mensaje saneado (como `failClosing`), dentro de `capabase.ts`.
- C14: el `audit` final conserva la línea «datos leídos».

## Sin verificar
- `cola.test.ts` no se ha podido ejecutar (el módulo no existe). En `cola-motor.test.ts`, los pasos posteriores a la primera aserción fallida se ensayaron en parte contra el motor actual con un test temporal ya borrado (imagen ilegible, `GET jobs/<id>` 200, aprobar y generar, `cancel`, `deleteJob`, `deleteOrg` con almacenamiento colgado).
- §4 deja `tareas-hora.test.ts` e `integracion-cobro-seguro.test.ts` «solo si fallan» por la revisión periódica de la cola: no los toqué (no se sabe hasta que exista el código) y no están en el candado.

## Candado (el constructor no puede editarlos)
- capabase_core/test/cola.test.ts
- capabase_core/test/cola-motor.test.ts
