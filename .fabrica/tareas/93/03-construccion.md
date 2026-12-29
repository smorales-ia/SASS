# Construcción · tarea 93 · vuelta 2
Estado: LISTA

## Archivos (vuelta 2; los de la vuelta 1 siguen como quedaron en el commit 2c87ce4)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | `personIssues`: la lectura de las etiquetas de la matriz elegida va en try/catch; con error, `console.error` con texto fijo y el id del trabajo (sin bytes, cuerpo ni mensaje del error) y `[]` (pendiente 6). `reviewFields`: cuando la persona cambia el valor, antes de `cur.value = nv` se quita de `cur.note` el aviso S2 del valor anterior y se conserva el resto (pendiente 5) |
| capausuario_nicho_juridico/components/review/field-row.tsx | M | La casilla «Confirmar» queda `disabled={readOnly \|\| !!saveError}` (pendiente 3) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | `saveErrorsRef` + `updateSaveErrors` (mantiene la ref y el estado iguales). El error de guardado se anota dentro de la función encolada (antes de que la cola resuelva), así `approve` lo ve tras `await queue.current` y no llama a `api.approve`. `blocked` suma `sinGuardar > 0`; el pie cuenta esas claves en «N errores» y no dice «Cambios guardados» mientras haya alguna; `shown` incluye `\|\| !!saveErrors[f.key]`; `pick` limpia el borrador con `return clearDraft(f.key)` (pendientes 1 y 4) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | M | `saveErrors` sube de `DatosDelInforme` a `Cierre` (pasa por props `saveErrors`/`setSaveErrors`); `Generar` recibe `sinGuardar` y lo suma a `habilitado` (botón deshabilitado); el estado de «Datos del informe» no dice «Cambios guardados» con errores; `pick` con `return clearDraft(f.key)` (pendientes 2 y 4) |

## Criterios → test que lo cubre
Sin cambios respecto de la vuelta 1. Verde en local en esta vuelta:
- `cd capabase_core && pnpm exec vitest run test/texto-largo.test.ts test/personas-en-matriz.test.ts`: 18/18 (C1–C16)
- `cd capausuario_nicho_juridico && pnpm exec vitest run tests/personas-en-matriz.test.ts tests/revision-conserva-borrador.test.ts`: 6/6 (C17–C22)
- Suite completa del núcleo: 131 archivos, 1556 tests en verde (C7 y C8 siguen con su nota tras la lectura; segunda parte de C16). Suite completa del jurídico: 46 archivos, 186 tests en verde (segunda parte de C20)
- C23–C25: sin cambios (no se tocó `CONTRATO-UI.md`, `capabase_core/src` sigue sin términos de las personas fuera de `render/docx.ts:83`, el genérico no se tocó)
- `pnpm typecheck` verde en los 4 paquetes · `eslint` sin avisos en los 3 archivos del jurídico · `base-vigente.mjs revisar` sale 0 («SIN PLANTILLAS») · `alcance.mjs verificar 93`: CUMPLE

## Pendientes del aprobador (vuelta 2)
1. [rev-ui] revision/page.tsx · «Aprobar y generar» con un guardado rechazado → `blocked` suma `sinGuardar > 0`; `errorCount = errorIssues.length + sinGuardar` en el pie; el `role="status"` queda vacío (sin texto nuevo) en vez de «Cambios guardados» mientras haya alguno; `shown` con `|| !!saveErrors[f.key]`; `approve()` tras `await queue.current` sale con `setApproving(false)` si `saveErrorsRef.current` tiene claves. La ref la actualiza `save` dentro de la función encolada, no el render. El borrador sigue en el campo (C22 en verde). Además, el estado vacío «No queda nada pendiente… Ya puedes aprobar.» de «Solo lo pendiente» no sale con un guardado rechazado (`&& !sinGuardar`): si no, diría que se puede aprobar con el botón deshabilitado.
2. [rev-ui] informe-final/page.tsx · lo mismo en los datos del informe → `saveErrors` vive en `Cierre` y llega a `DatosDelInforme` y, como `sinGuardar`, a `Generar` (`habilitado = puedeGenerarInforme(job) && !pendientes.length && !sinGuardar`). El estado de la tarjeta no dice «Cambios guardados» con errores. `tests/revision-conserva-borrador.test.ts` en verde.
3. [rev-ux] field-row.tsx:120 · confirmar tras un 400 → `disabled={readOnly || !!saveError}` en el Checkbox (grep: `field-row.tsx:300`).
4. [rev-ui] `pick` no limpiaba el borrador al volver al valor guardado → `return clearDraft(f.key);` en las dos páginas (grep: `revision/page.tsx:223`, `informe-final/page.tsx:361`).
5. [rev-codigo] capabase.ts `reviewFields` · la nota S2 quedaba en el dato corregido → dentro de `if (nv !== cur.value)`, antes de `cur.value = nv`: `cur.note.replace(tooLongReadNote(overLength(def, cur.value)), "").trim() || undefined`. Con solo `confirmed` (sin cambio de valor) la nota se queda. Suite del núcleo en verde.
6. [rev-seguridad] capabase.ts `personIssues` · matriz que falta o no se lee → try/catch alrededor de `this.matrices.etiquetasDeLaElegida(job, t)`; con error, `console.error("[capabase] no se pudieron leer las etiquetas de la matriz del trabajo <id>")` y `[]`. Cuando `approve`/`matrixDocx` pasan `tags` ya leídos, no cambia nada: la generación sigue fallando por `matrixDocx` sin crear salida. Suite del núcleo en verde.

## Desvíos
- **Pruebas propias de los pendientes 5 y 6 fuera del repo.** Escribí 2 casos (el aviso S2 se quita al corregir y se conserva el resto de la nota; con `etiquetasDeLaElegida` que falla, la lectura llega a `pendiente_revision`, guardar responde bien y el log trae el texto fijo sin el mensaje del error). Pasaron 2/2 en `capabase_core/test/`, pero un archivo nuevo no está en §4 de la spec y rompería CE1, así que lo saqué del repo. Queda en `/tmp/claude-0/-home-user-SASS/2f4df72e-7ef1-5317-bd27-d410ce52c5ab/scratchpad/revision-aviso-largo-y-matriz.test.ts`. Si el aprobador lo quiere en el PR, va como fila de §4 (FA-128).
- **«Cambios guardados» con errores:** el pendiente no da texto de reemplazo y la Spec no trae un literal para «cambios sin guardar», así que el estado queda vacío (sin texto inventado). El mensaje está en la fila del dato.
- Lo demás de la vuelta 1 no cambia.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Los guardados de `CrossChecks` («Usar este valor») van por `encolar` sin pasar por `saveErrors`; su error se muestra como antes. No lo pidieron los pendientes.
- `Generar` (informe final) no espera la cola antes de `api.approveClosing`: el botón ya está deshabilitado con `saving > 0` y ahora con `sinGuardar`, así que no hizo falta una ref como en la revisión.
