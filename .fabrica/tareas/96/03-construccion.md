# Construcción · tarea 96 · vuelta 2
Estado: LISTA

## Archivos
Vuelta 2: solo los pendientes del aprobador. Lo de la vuelta 1 sigue igual (commit 9423362).

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | ayudante único `vacioOpcional(f, value)`, junto a `revisionIncompleta`. Lo usan `extractFields` (la línea que antes hacía el cálculo en el mismo lugar) y el recálculo tras `reviewFields`: `else if (!vacioOpcional(f, st.value) && (f.humanReview \|\| (f.required && !st.value)))`. Así un vacío `blankOk` ya no vuelve a pedir confirmación cuando se revisa otro campo (pendiente 2) |
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | M | `const SIN_ELEGIR = "__sin_elegir__"`. Un `enum` opcional (`!f.required`) ofrece primero «Sin elegir», que `onValueChange` convierte a "" (el mismo patrón que `SIN_ITEM` de `operaciones/nueva`). El `Select` pasa a `value={data[f.key] ?? ""}`: con "" muestra el placeholder, igual que en «Nueva operación», y no cambia entre controlado y no controlado (pendiente 3). Además, el texto «para poder crear operaciones» del estado vacío sale solo si alguna plantilla exige el mantenedor: `r.catalog === def.id && r.required !== false` (pendiente 4) |

Los archivos de test del candado no se tocaron.

## Criterios → test que lo cubre
Comandos corridos (verdes):
- `capabase_core`: `pnpm exec vitest run test/campos-respaldo.test.ts` → 3/3, incluido el caso nuevo del probador-rojo. `pnpm --filter @capabase/core test` → 134 archivos y 1574 pruebas, todas verdes.
- `pnpm --filter capausuario_nicho_juridico test` → 47 archivos y 202 pruebas, todas verdes. `pnpm typecheck` → sin errores en los 4 paquetes. `eslint` sobre `mantenedores/page.tsx` → sin avisos.
- `node scripts/fabrica/alcance.mjs verificar 96` → CE1, CE2 y CE3 OK. Carril según el diff: «completo». `base-vigente.mjs revisar --spec …` → 0 («SIN PLANTILLAS»).

Cobertura por criterio, la misma que en la vuelta 1:
- C1 → `capabase_core/test/campos-respaldo.test.ts` › «C1 · la primera clave con valor»
- C2 → idem › «C2 · un vacío opcional no pide confirmación» y «C2 · un vacío opcional sigue sin pedir confirmación después de revisar otro campo»
- C3 a C16 → `capausuario_nicho_juridico/tests/datos-escritura.test.ts`
- C17 → `capausuario_nicho_juridico/lib/lote.test.ts` › «C17 · lo opcional no falta»
- C18 → `capausuario_nicho_juridico/lib/catalog-fields.test.ts` › «C18 · banco propuesto por el proyecto»
- C19 → los `grep -c` sobre `operaciones/nueva/page.tsx`. Ese archivo no cambió en esta vuelta.
- C20 → los `grep -c` sobre `plantillas/page.tsx` y `capabase_core/README.md`. No cambiaron en esta vuelta.
- C21 → `grep -c '"enum"'` sobre `mantenedores/page.tsx` = 1, sigue igual.
- C22 → la suite del nicho queda verde, con «C22 · bancos y apoderados se eligen solo en la escritura».

## Pendientes del aprobador (vuelta 2)
- [probador-rojo] caso nuevo de C2 en `campos-respaldo.test.ts` → lo agregó el probador-rojo (commit 0cb6ac6). Hoy está en verde.
- [rev-codigo] `capabase.ts:3040`, el recálculo ignora `blankOk` → se atendió con el ayudante único `vacioOpcional`, que usan las dos líneas. El caso nuevo queda en verde y `pnpm --filter @capabase/core test` también.
- [rev-codigo · rev-ui · rev-ux] un `enum` opcional no se podía vaciar en Mantenedores → se agregó la opción «Sin elegir» con el centinela `SIN_ELEGIR`. Verificación: `grep -c "SIN_ELEGIR"` = 3 (≥ 2), `grep -c "Sin elegir"` = 1 y `grep -c '"enum"'` = 1.
- [rev-ux] el estado vacío de Bancos alzantes y Apoderados decía algo falso → la condición pasó a `r.catalog === def.id && r.required !== false`. Ese `grep -n` devuelve una línea (la 123) y la suite del nicho queda verde.

## Desvíos
- En el `Select` del `enum` cambié `value={data[f.key] || undefined}` por `value={data[f.key] ?? ""}`. Con `undefined`, Radix pasa a modo no controlado y, tras elegir «Sin elegir», el trigger podía seguir mostrando la opción anterior. Con "" muestra el placeholder, como en `operaciones/nueva`. Es parte del pendiente 3.
- Ninguno más.

## Notas fuera de alcance (FA-128, no aplicadas)
- Siguen las de la vuelta 1 que el aprobador mandó a «Pendientes» del PR: `SIN_EQUIVALENCIA` y la opción «Sin …» en el lote.
- El recálculo tras `reviewFields` solo enciende `requiresConfirmation`, nunca lo apaga. Un campo `blankOk` que tenía valor y la persona vacía en la revisión queda como estaba. Esto ya ocurría antes y el pendiente no lo pide.
- «Sin elegir» tampoco existe en la revisión de datos (`field-row.tsx`, fuera de §4).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
