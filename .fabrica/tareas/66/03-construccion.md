# Construcción · tarea 66 · bloque 1/7 (RF-67, RF-71) · vuelta 1 (reapertura tras el desbloqueo)
Estado: LISTA

## Archivos de esta vuelta
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | El bloque ya está construido en la rama: vueltas 1–3 (lista de archivos en el bloque 1 de `estado.json`, 29 rutas) y el commit b88e898 del desbloqueo, que cerró los 3 pendientes del aprobador. Medí primero (FA-48): todo en verde, así que no toqué código. Solo cambia este informe. |

Lo que trajo b88e898 (no lo escribí en esta vuelta; lo verifiqué):
| Ruta | A/M/D | Qué |
|---|---|---|
| capabase_core/src/types.ts | M | constante `DOCUMENTO_SIN_GENERAR` (texto del 409 del cierre, sin cambiar el literal) |
| capabase_core/src/client.ts | M | reexporta `DOCUMENTO_SIN_GENERAR` para la pantalla |
| capabase_core/src/engine/capabase.ts | M | `closingOf` usa la constante (línea 2024) · `failClosing` anota «cierre no leído» / «cierre no generado» en vez de `cierre ${status}` (línea 2189) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | M | importa `DOCUMENTO_SIN_GENERAR` del SDK (líneas 5 y 473) |
| capabase_core/test/cierre.test.ts | M | 3 casos nuevos (líneas 528, 544, 561); archivo del candado, no lo toqué |

## Criterios → test que lo cubre
Medido en esta vuelta (TZ=UTC, `node_modules` presente):
- `pnpm --filter @capabase/core exec vitest run test/etapas.test.ts test/cierre.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` → 4 archivos, **65/65**.
- `pnpm --filter capausuario_nicho_juridico exec vitest run lib/etapas.test.ts lib/informe-final.test.ts lib/lista-operaciones.test.ts tests/informe-final-misma-operacion.test.ts tests/cierre3-integracion.test.ts tests/informe-final.test.ts tests/flujo-escritura.test.ts lib/segundo-comprador.test.ts` → 8 archivos, **51/51**.
- `pnpm --filter @capabase/core test` → 94 archivos, **1140/1140** · `pnpm --filter capausuario_nicho_juridico test` → 30 archivos, **127/127** (RF-67 · C32).
- `pnpm typecheck` → sale 0, los 4 proyectos sin errores.
- `git diff --stat origin/dev...HEAD -- capausuario_nicho_juridico/tests/informe-final.test.ts` → vacío (RF-71 · C22).
- `node scripts/fabrica/alcance.mjs verificar 66` → CE1 OK (85 archivos, todos en la spec o en la carpeta de la tarea), CE2 OK, CE3 OK · «Criterios estándar: CUMPLE»; carril completo.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → sale 0 (SIN PLANTILLAS).

Mapa Cn → test (igual que la vuelta 3 del intento anterior):
- RF-67 · C1–C16 → `capabase_core/test/etapas.test.ts` · C17–C23 → `capausuario_nicho_juridico/lib/etapas.test.ts` ·
  C24–C25 → `lib/lista-operaciones.test.ts` · C26–C31 → los grep de la spec · C32 → las dos suites completas.
- RF-71 · C1–C16 y C36 → `capabase_core/test/cierre.test.ts` (C14 además `aislamiento.test.ts` y `solo-lectura.test.ts`) ·
  C17–C21 y C37 → `tests/informe-final-misma-operacion.test.ts` · C22 → `tests/informe-final.test.ts`,
  `tests/flujo-escritura.test.ts`, `lib/segundo-comprador.test.ts` · C23–C26 → `lib/informe-final.test.ts` ·
  C27–C35 → los `rg` de la spec.

## Pendientes del aprobador (`06-aprobacion.json`, vuelta 3 del intento bloqueado) → cómo quedaron
1. **[rev-ux] `cierre ${status}` en la bitácora** → cerrado en b88e898. `rg -n 'action: \`cierre \$\{status\}\`' capabase_core/src/engine/capabase.ts` sin salida; la línea 2189 usa «cierre no leído» / «cierre no generado», como sus hermanas «cierre leído» (2101) y «cierre generado» (2160). `failJob` sin tocar. Prueba: `cierre.test.ts` «la bitácora de un cierre que falla no trae el error crudo ni códigos internos».
2. **[rev-codigo] literal del 409 duplicado** → cerrado en b88e898. `rg -n 'Primero aprueba los datos y genera el documento' capabase_core/src capausuario_nicho_juridico/app` da una sola línea (types.ts:787); `DOCUMENTO_SIN_GENERAR` se usa en capabase.ts:2024, se reexporta en client.ts:62 y la pantalla lo importa (page.tsx:5, 473). Typecheck y suites en verde.
3. **[rev-codigo] sin prueba permanente de `manual`, guarda `origin: "user"` y `detail` saneado** → cerrado en b88e898 con tres casos en `cierre.test.ts`: «un campo manual no se pide a la lectura ni queda pendiente» (528), «lo que una persona guarda mientras se lee el cierre se conserva» (544) y «la bitácora de un cierre que falla no trae el error crudo ni códigos internos» (561). `vitest run test/cierre.test.ts` en verde dentro de los 65/65.

## Desvíos
- Ninguno. No hubo código que escribir: la etapa 2 tampoco tuvo rojo (lo dice `02-pruebas.md` §Reanudación).
- Siguen vigentes los de las vueltas anteriores (ver commit 0bbd41b y el informe de la vuelta 3 en la historia de este archivo).

## Notas fuera de alcance (FA-128, no aplicadas)
- `failJob` sigue guardando `e.message` en la bitácora (ya existía en dev): mismo arreglo que `failClosing` en una tarea aparte.
- `capabase_core/docs/CONTRATO-UI.md` no describe `FieldDef.manual`.
- `brain:check` avisa `.claude/agents/revisor-ux.md — 61 líneas (máximo 60)`: no es de esta tarea y es ruta fija del candado.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Choques skill / spec (se reportan)
- Igual que antes: las pantallas usan `errorMessage` de `lib/format.ts` (como fija la spec) y no `mensajeDeError` de `capa_estructura_sass`, que `@capabase/estructura` no exporta.
