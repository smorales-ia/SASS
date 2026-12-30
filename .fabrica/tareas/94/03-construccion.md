# Construcción · tarea 94 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ai/heuristic.ts | M | `findField(field, docs, fields?)`. Los rótulos de otros campos (`aliases` de `fields` con otra `key`, como `aliasRegex`) alimentan R2 y R3; sin `fields` la lista queda vacía y solo rigen R1 y R4. Sobre cada calce, en orden: R2 (`coveredByOther`: un alias más largo de otro campo contiene el calce en la misma posición → se prueba el calce siguiente o el alias siguiente), R1 (`signsOnly`: se salta la celda o el tramo sin letras ni dígitos; sin tramo, la línea siguiente como hoy), R3 (`startsWithOtherLabel`: el valor es o empieza con un rótulo de otro campo → esa fila o renglón no da dato) y R4 (`EXTENDED_LABEL`: una o dos palabras sin dígitos + «:» → el valor es lo que sigue, con confianza 0,6). `sliceAfterAlias` pasa a `sliceAfterNormalized`, que corta en la posición del calce elegido y no en el primer `indexOf` |
| capabase_core/src/engine/capabase.ts | M | `extractFields` pasa sus `fields` a `findField`; `provenance` recibe `fields` y los pasa en el acuerdo de RF-65 |
| capabase_core/src/engine/cross-check.ts | M | `readings` y `readOne` reciben los `fields` de `crossCheck` y los pasan a `findField` (RF-64) |

## Criterios → test que lo cubre
Todos en verde con `pnpm exec vitest run test/lector-local.test.ts` (en `capabase_core/`: 10 de 10).
- C1 → `capabase_core/test/lector-local.test.ts` › «C1 · una celda de signos se salta y vale la siguiente»
- C2 → › «C2 · un tramo de signos en una línea se salta»
- C3 → › «C3 · el rótulo de resolución no llena un monto»
- C4 → › «C4 · gana el rótulo más largo en cualquier orden»
- C5 → › «C5 · el rótulo extendido hasta los dos puntos no es dato»
- C6 → › «C6 · un rótulo seguido de otro rótulo deja el campo vacío»
- C7 → › «C7 · las lecturas normales siguen igual»
- C8 → › «C8 · el núcleo pasa los campos de la plantilla al lector»
- C9 → › «C9 · el rótulo de otro campo no rompe el acuerdo entre documentos»
- C10 → › «C10 · los cruces no comparan el rótulo de otro campo»
- C11 → `git diff origin/dev -U0 -- capabase_core/src | grep '^+' | grep -ciE '…'` imprime `0` (sobre la carpeta de trabajo; el cambio aún no está commiteado, así que la forma `origin/dev...HEAD` de la spec también da 0, pero hay que repetirla tras el commit).
- C12 → `pnpm --filter @capabase/core test`: 133 archivos, 1571 pruebas pasadas · `pnpm --filter capausuario_nicho_juridico test`: 46 archivos, 186 pruebas pasadas · `git diff --stat origin/dev -- capausuario_nicho_juridico`: sin salida.
- `pnpm typecheck` (raíz): los cuatro paquetes en verde, después de `pnpm install --frozen-lockfile` (faltaba `@sentry/nextjs` en `node_modules` del jurídico: el entorno tenía la instalación atrasada, como anotó la etapa 2).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/94/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- Ninguno (vuelta 1).

## Desvíos
- R4 · la rebaja de los datos numéricos («hay palabras entre el rótulo y el número» → −0,25) se calcula sobre el valor
  **antes** de quitar el rótulo extendido. Así «Monto X Base: 500» al buscar «Monto X» sigue siendo una lectura débil
  (0,35, no cuenta en cruces ni en el acuerdo), como pide el comentario de `cross-check.ts` y §3 NO («no cambiar las
  confianzas de una lectura que ninguna regla toca»). La confianza de R4 es `min(confianza, 0,6)`.
- R1 en la línea siguiente: si su primer tramo es solo signos, se toma el primer tramo con letra o dígito de esa línea
  (misma regla R1); si ninguno, no hay dato.
- R4 no corta un «://» (para no partir una dirección web en «https»).
- `runClosingExtraction` llama a `extractFields` con los campos propios del cierre (`own`): ahí los rótulos «de otro
  campo» son los de esos campos, no los de toda la plantilla. No lo amplié: está fuera del alcance SÍ (que nombra la
  extracción principal, el acuerdo y los cruces). Nota para el responsable si se quiere lo mismo en el cierre.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas
- `pnpm brain:check` avisa `[tamano]` en tres agentes de `.claude/agents/` (61 líneas de 60): no son de esta tarea ni
  los puedo tocar (candado).
- Riesgo esperado alto (`engine/**`), como dice la spec §6.
