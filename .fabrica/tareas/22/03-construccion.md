# Construcción · tarea 22 · bloque 1/6 (RF-18, RF-19, RF-20) · vuelta 2
Estado: LISTA

Verificado en la nube sobre HEAD `e625c00` (el código es el de `9b4fc68`; entre ambos solo cambian dos líneas de
prueba, del probador-rojo):
- `pnpm exec vitest run` de los 8 archivos del candado (los 7 de la etapa 2 + `integracion-cuentas.test.ts`) → 8 archivos, 124 de 124 en verde.
- `pnpm --filter @capabase/core test` → 36 archivos, 510 de 510, código 0.
- `pnpm typecheck` (los 3 paquetes) → código 0.
- `pnpm --filter capausuario_nicho_juridico test` → 3 de 3.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/22/01-spec.md` → 0 («SIN PLANTILLAS»).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | En esta vuelta no cambio código. Los dos pendientes de la vuelta 1 eran de pruebas y los corrigió el probador-rojo en `e625c00`; con eso, el código de la vuelta 1 (`9b4fc68`) deja todo en verde. La tabla de archivos del bloque sigue siendo la de la vuelta 1 (19 archivos en `capabase_core/src/**` y `capabase_core/test/aislamiento/casos-{facturacion,contratar}.ts`; detalle en el commit `9b4fc68`). |

## Criterios → test que lo cubre
- RF-18 · C1–C21, C26 → `capabase_core/test/cobro-proveedor.test.ts` › «C1 …» a «C21 …», «C26 …» (verde)
- RF-18 · C22 → `aislamiento.test.ts` › «C1 · RUTAS…» y «C10 · …» (FileStore y PostgresStore), `cobro-proveedor.test.ts` › «C22 …» e `integracion-cuentas.test.ts` › «C10 · RUTAS trae las rutas de toda la tanda» (verde)
- RF-18 · C23–C25 → `cobro-contrato.test.ts` › «C23», «C24», «C25» (verde)
- RF-18 · C27, RF-19 · C19, RF-20 · C23 → `pnpm --filter @capabase/core test` (510/510, código 0) y `pnpm typecheck` (código 0)
- RF-19 · C1–C16, C18 → `facturacion.test.ts` (verde)
- RF-19 · C17 → `aislamiento.test.ts` › C4, C7, C8 con `aislamiento/casos-facturacion.ts` (verde)
- RF-20 · C1–C21 → `cobro-manual.test.ts` (verde, C7 incluido)
- RF-20 · C22 → `cobro-manual.test.ts` › «C22» y `aislamiento.test.ts` › C4, C5, C8 con `aislamiento/casos-contratar.ts` (verde)
- RF-20 · C23 → `consola-acciones.test.ts` › «C9 · registrar un pago manual» e `integracion-consola.test.ts` › C21 (verde)

## Pendientes del aprobador (vuelta 2 o 3)
- [probador-rojo] `cobro-manual.test.ts` › C7, `w.enviar.mockClear()` tras el ingreso de soporte → lo hizo el probador-rojo en `e625c00`. Verificado: `cobro-manual` en verde, C7 incluido. El código ya respondía 403 al soporte; no lo toqué.
- [probador-rojo] `integracion-cuentas.test.ts` › C10, sumar las tres rutas `cobro/:proveedor/*` a la lista de públicas → lo hizo el probador-rojo en `e625c00`. Verificado: `integracion-cuentas` en verde y la suite del núcleo con código 0. El archivo queda fuera de §4 del bloque 1: el director tiene que sumarlo a la reserva del bloque para que CE1 no lo marque. Esto no lo hace el constructor.
- [gate] repetir el gate y correr revisor-seguridad y revisor-codigo → es trabajo de las etapas 4 y 5 y no lo hace el constructor. Dejé verdes las piezas que puedo correr yo (suite del núcleo, typecheck y jurídico).

## Desvíos
- Ninguno nuevo en esta vuelta. Los de la vuelta 1 siguen vigentes y sin cambios:
  - `aplicar.ts` deduplica con `get` antes de `insert` porque `MemoryStore.insert` no lanza «Duplicado».
  - El monto del aviso va en dos líneas (`formatNumber` contiene `Number(`).
  - `suscripcion_cancelada` sin `idExterno` lleva un id propio.
  - La clave de `pago_fallido` usa como período el id del evento.
  - `register` entrega la sesión sin `perfilFacturacion`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- `MemoryStore.insert` sobrescribe en silencio un id repetido, a diferencia de `FileStore` y `PostgresStore`. Convendría alinearlo («Duplicado») en una tarea propia.
