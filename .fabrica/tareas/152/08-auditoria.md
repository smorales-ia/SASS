VEREDICTO: PASA

# Auditoría ciega · tarea 152 · vuelta 2

Auditor ciego (etapa 8, DF-007). Leído solo `01-spec.md`, la referencia de la fábrica, las skills de proyecto, RO-130 y
el mapa de la Spec. Diff medido: `git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'`
(HEAD `0e998b7`, base `origin/dev` `fc000e9`). Todo lo de abajo lo medí yo en esta sesión (nube).

## Criterios del cambio

| Criterio | OK / FAIL | Evidencia (ruta:línea o comando) |
|---|---|---|
| C1 · por omisión 10 partes, lector local el resto | OK | `capabase_core/src/engine/capabase.ts:4012` `upTo = Math.min(parts.length, compareMaxPartsFromEnv())`; `:4015` bucle `k < upTo`; `:4026` `bySize`; `:4037-4038` `ai = null` para lo pendiente → `compareItem` local; `:4055-4056` `localReader = "size"`. `vitest run test/cotejo-tope.test.ts --reporter=verbose`: `✓ … C1 · por omisión la IA coteja 10 partes y el lector local el resto` |
| C2 · `LLM_COTEJO_MAX_PARTES` validada como `LLM_MAX_TOKENS` | OK | `capabase_core/src/ai/gateway.ts:90-95` `parsePositiveInt` (trim, `^\d+$`, entero seguro > 0, si no `fallback`); `:97` `parseMaxTokens` = `parsePositiveInt(v, DEFAULT_MAX_TOKENS)` (misma lógica de antes, `LLM_MAX_TOKENS` no cambia); `capabase_core/src/ai/lectura.ts:10,16-18` `DEFAULT_COMPARE_MAX_PARTS = 10` y `compareMaxPartsFromEnv` leída en cada cotejo (no al cargar el módulo). Test: `✓ … C2 · LLM_COTEJO_MAX_PARTES se valida como LLM_MAX_TOKENS` (casos `"3"`→3, `" 4 "`→4, `undefined`/`""`/`"abc"`/`"0"`/`"-5"`/`"2.5"`→10) |
| C3 · lo hallado por la IA no pasa al lector local | OK | `capabase.ts:4037` `!bySize.has(e.key)` conserva el hallazgo de la IA; `:4026` `bySize` = solo los pendientes tras la parte N. Test: `✓ … C3 · lo hallado por la IA no pasa al lector local` (1.ª llamada pide `cliente.rut` y `precio`, las otras 9 solo `precio`) |
| C4 · lo que el lector local tampoco halla queda `unreadable` | OK | `compareItem` (`cotejo.ts`) no cambia (no está en el diff) y recibe `ai = null` para lo pendiente. Test: `✓ … C4 · lo que el lector local tampoco halla queda para revisar` |
| C5 · dentro del tope, como hoy y sin marca | OK | `capabase.ts:4026` la marca solo si `upTo < parts.length`; `:4055` solo si `bySize.size`. Test: `✓ … C5 · dentro del tope el cotejo queda como hoy y sin marca` (a: 2 llamadas/`unreadable`; b: 1/`match`; c: 12/`match`; sin `localReader`) |
| C6 · falla de la IA como hoy, sin marca | OK | `capabase.ts:4028-4033` `catch`: `CancelError` se relanza, `aiFound = null`, `bySize = new Set()`. Test: `✓ … C6 · una falla de la IA sigue como hoy y sin marca de tamaño` |
| C7 · sin clave, lector local como hoy | OK | `capabase.ts:4002` todo el bloque bajo `if (this.gateway.configured)`; `bySize` queda vacío. Test: `✓ … C7 · sin clave, el lector local como hoy` (`fetch` espiado sin llamadas) |
| C8 · lectura que no cabe cae al lector local con su aviso | OK | Sin código nuevo (S5): la nota literal existe en `capabase.ts:2997`. Test: `✓ … C8 · la lectura de un documento que no cabe cae al lector local con su aviso` (400 y 413, `fetch` 1 vez, `origin: "heuristic"` + nota) |
| C9 · `despliegue.md` documenta la variable | OK | `grep -n "LLM_COTEJO_MAX_PARTES" docs/brain/despliegue.md` → línea 48, que contiene `10`, `60.000` y «costo» («el costo de un cotejo crece con este tope») |

Comentario de `capabase.ts:4006-4010` actualizado (#108 + #152). `types.ts:408-412` `localReader?: "size"` con comentario; opcional (S7).
RO-130: `seguirEnCurso` sigue antes de cada llamada de parte (`capabase.ts:4017`), ahora como máximo N veces (S6).

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 152`)

```
CE1 OK · 31 archivos, todos en la spec o en .fabrica/tareas/152/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
CE4 no aplica: el diff no toca `plantillas/produccion/**`. El aviso `[tamano]` es de un archivo de la fábrica que no
está en el diff (preexistente en `dev`), no del cambio.

## Alcance (archivo del diff → dentro / fuera)

| Archivo | §4 | Dentro / fuera |
|---|---|---|
| `capabase_core/src/ai/gateway.ts` (+9 −3) | modificar (opcional): generaliza `parseMaxTokens` | dentro |
| `capabase_core/src/ai/lectura.ts` (+11 −1) | modificar | dentro |
| `capabase_core/src/engine/capabase.ts` (+16 −6) | modificar | dentro |
| `capabase_core/src/types.ts` (+5) | modificar | dentro |
| `capabase_core/test/cotejo-tope.test.ts` (+227, nuevo) | crear | dentro |
| `docs/brain/despliegue.md` (+1) | modificar | dentro |

Alcance NO respetado: no hay pantallas ni textos visibles; `cotejo.ts`, `ai/heuristic.ts`, `MAX_CHARS_PER_PART`
(sigue `60_000`, `lectura.ts:8`), `maxFileBytes`, reintentos del gateway, `LLM_MAX_TOKENS`, `extractionMessages`,
`draftMessages`, README, CONTRATO-UI, ARQUITECTURA, ADR-013 y `.env*` fuera del diff. `docs/_md/` (Spec) intacta.

## Reglas duras

- Nombres en inglés en `src/engine`, `src/ai` y `types.ts` (`parsePositiveInt`, `compareMaxPartsFromEnv`,
  `DEFAULT_COMPARE_MAX_PARTS`, `bySize`, `upTo`, `localReader`): OK.
- Sin texto visible nuevo ni mensaje inventado; la única nota usada es la canónica del núcleo (`capabase.ts:2997`): OK.
- Sin secretos (CE2), sin `.env*`, sin `.data/` ni `idea_base/`; datos de prueba inventados (RO-86): OK.
- Prueba del núcleo en `capabase_core/test/` y la suite del jurídico en verde (skill `reglas-proyecto`): OK.
- Sin escrituras nuevas en base ni orquestador: `localReader` viaja dentro del `CompareResult` ya persistido: OK.

## Comandos que corrí (nube, `node_modules` presentes)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 152` | CUMPLE (arriba) |
| `pnpm typecheck` | 4 paquetes `Done`, exit 0 |
| `pnpm lint` | exit 0 · 0 errores, 7 warnings preexistentes en tests del jurídico que no están en el diff |
| `TZ=UTC pnpm test` | core 139 archivos / 1615 tests · estructura 69 / 348 · genérico 6 / 14 · jurídico 51 / 226, todo passed, exit 0 |
| `TZ=UTC npx vitest run test/cotejo-tope.test.ts --reporter=verbose` (en `capabase_core`) | 8 passed: C1…C8 `✓` |
| `TZ=UTC npx vitest run test/lectura-ia.test.ts test/cotejo.test.ts` | 28 passed; `✓ … C10 · lo no encontrado en ninguna parte queda para revisar` (#108 C10 sigue en verde) |
| `pnpm test:hooks` | 1052 tests, 1025 pass, 0 fail, 27 skipped, exit 0 |
| `pnpm brain:check` | exit 0 (solo avisos `[tamano]` de agentes de la fábrica, fuera del diff) |
| `pnpm spec:check` | mapa al día (sha `8b3ac8c14e8d50b4`), 127 archivos, 0 errores, 0 avisos |
| `grep -n "LLM_COTEJO_MAX_PARTES" docs/brain/despliegue.md` | línea 48 (C9) |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo núcleo, test y doc); `typecheck` de los 4 paquetes en verde |

## FAIL

Ninguno.
