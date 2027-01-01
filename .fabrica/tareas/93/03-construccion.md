# Construcción · tarea 93 · vuelta 3
Estado: LISTA

## Archivos (vuelta 3; lo de las vueltas 1 y 2 sigue como quedó en los commits 2c87ce4 y 538bdcc)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/components/review/field-row.tsx | M | `toEditable` se suma al import de `@/lib/field-values`; la casilla «Confirmar» queda `disabled={readOnly \|\| (!!saveError && draft !== toEditable(field, state?.value))}`: se deshabilita solo si el campo muestra un valor que no se guardó (pendiente 1) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | `sinGuardar = activeFields.filter((f) => saveErrors[f.key]).length` y, en `approve`, `if (activeFields.some((f) => saveErrorsRef.current[f.key])) return setApproving(false);` (pendiente 2) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | M | `useEffect` sumado al import de React; en `DatosDelInforme`, `useEffect(() => () => setSaveErrors({}), [setSaveErrors]);` limpia los errores al desmontar la tarjeta (pendiente 3) |

## Criterios → test que lo cubre
Sin cambios respecto de la vuelta 1. En esta vuelta, en local:
- `cd capausuario_nicho_juridico && pnpm exec vitest run tests/personas-en-matriz.test.ts tests/revision-conserva-borrador.test.ts`: 6/6 (C17–C22)
- `cd capabase_core && pnpm exec vitest run test/texto-largo.test.ts test/personas-en-matriz.test.ts`: 18/18 (C1–C16; el núcleo no se tocó en esta vuelta)
- Suite completa del jurídico: 46 archivos, 186 tests en verde (segunda parte de C20)
- C23–C25: sin cambios
- `pnpm typecheck` verde en los 4 paquetes · `eslint` sin avisos en los 3 archivos · `base-vigente.mjs revisar` sale 0 («SIN PLANTILLAS») · `alcance.mjs verificar 93`: CUMPLE (CE1–CE3 OK)

## Pendientes del aprobador (vuelta 2)
1. [rev-ui] field-row.tsx:300 · casilla bloqueada tras un guardado que solo confirma → la condición compara el borrador con el valor guardado. Si falla una confirmación, `draftOf` devuelve `toEditable(field, value)` (no hay borrador), la casilla sigue habilitada y se puede reintentar; el reintento pasa por `save`, que limpia el error de esa clave antes de encolar. Con un texto rechazado por largo, el borrador difiere y la casilla sigue deshabilitada. Grep: `field-row.tsx:300`. Sin textos nuevos.
2. [rev-codigo] revision/page.tsx:214 y :261 · `sinGuardar` y `approve` cuentan solo `activeFields`. El borrador y el error de un campo apagado se conservan en el estado y vuelven a contar si el campo se reactiva. Las líneas 285, 286, 417 y 449 siguen leyendo `sinGuardar`.
3. [rev-codigo] informe-final/page.tsx:332 · cleanup en `DatosDelInforme` con `setSaveErrors({})`: al desmontarse la tarjeta (el cierre sale de `LEIDO`) se van los borradores y también los errores, y «Generar informe final» no queda deshabilitado sin nada que guardar.

## Desvíos
- Ninguno. Las pruebas propias de la vuelta 2 (pendientes 5 y 6) siguen fuera del repo, en `/tmp/claude-0/-home-user-SASS/2f4df72e-7ef1-5317-bd27-d410ce52c5ab/scratchpad/revision-aviso-largo-y-matriz.test.ts` (CE1).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Informe final: si la tarjeta se desmonta mientras un guardado sigue en la cola y ese guardado falla después, su `.catch` vuelve a anotar el error en `Cierre` sin fila donde verlo. Es un caso muy acotado: «Generar» ya está deshabilitado con `saving > 0`, y el error se borra la próxima vez que la tarjeta se monte y se desmonte. Si se quiere cerrar, la solución es anotar el error dentro de la función encolada solo mientras esté montada (una ref de montaje). No lo pidieron los pendientes.
- Los guardados de `CrossChecks` («Usar este valor») siguen sin pasar por `saveErrors` (igual que en la vuelta 2).
