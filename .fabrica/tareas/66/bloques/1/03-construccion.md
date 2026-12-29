# Construcción · tarea 66 · bloque 1/7 (RF-67, RF-71) · vuelta 2 (reapertura tras el desbloqueo)
Estado: LISTA

## Archivos de esta vuelta
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | M | `LEIDO` (línea 30) suma «generando». Antes, `approveClosing` devolvía el cierre en «generando» (capabase.ts:2132), `leido` pasaba a false y se desmontaban «Datos del informe», «Cotejo con la escritura» y la tarjeta del botón: «Generando…» no se veía nunca y no quedaba aviso de progreso (Regla D, RF-71 · C32). Ahora esas tarjetas siguen montadas: los datos quedan en solo lectura (`readOnly`, línea 312) y el botón queda deshabilitado con «Generando…» (líneas 451, 492-494) hasta que el sondeo de `useJob` (`BUSY_STATUSES` incluye «generando» para el cierre, use-job.ts:8 y 18) trae el cierre terminado. |

Sin otros cambios de código. `puedeGenerarInforme` y el núcleo no se tocaron (lo pide el pendiente).

## Criterios → test que lo cubre
Medido en esta vuelta:
- `rg -n 'const LEIDO = \[.*"generando"' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx'` → una línea (30).
- `pnpm typecheck` → sale 0, los 4 proyectos sin errores.
- `pnpm --filter capausuario_nicho_juridico test` → 30 archivos, **127/127**, sin `failed` (incluye los tests del candado
  del nicho: `lib/etapas.test.ts`, `lib/informe-final.test.ts`, `lib/lista-operaciones.test.ts`,
  `tests/informe-final-misma-operacion.test.ts`, `tests/cierre3-integracion.test.ts`, y los de RF-71 · C22).
- El núcleo no cambió en esta vuelta: sus tests siguen como en la vuelta 1 (65/65 de la tarea, 1140/1140 de la suite).
- `node scripts/fabrica/alcance.mjs verificar 66` → CE1 OK (91 archivos), CE2 OK, CE3 OK · «Criterios estándar: CUMPLE»; carril completo.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → sale 0 (SIN PLANTILLAS).

Mapa Cn → test (sin cambios respecto de la vuelta 1):
- RF-67 · C1–C16 → `capabase_core/test/etapas.test.ts` · C17–C23 → `capausuario_nicho_juridico/lib/etapas.test.ts` ·
  C24–C25 → `lib/lista-operaciones.test.ts` · C26–C31 → los grep de la spec · C32 → las dos suites completas.
- RF-71 · C1–C16 y C36 → `capabase_core/test/cierre.test.ts` (C14 además `aislamiento.test.ts` y `solo-lectura.test.ts`) ·
  C17–C21 y C37 → `tests/informe-final-misma-operacion.test.ts` · C22 → `tests/informe-final.test.ts`,
  `tests/flujo-escritura.test.ts`, `lib/segundo-comprador.test.ts` · C23–C26 → `lib/informe-final.test.ts` ·
  C27–C35 → los `rg` de la spec (C32: ahora también el estado «generando» con el botón a la vista).

## Pendientes del aprobador (`06-aprobacion.json`, vuelta 1) → cómo se atendieron
1. **[rev-ux] `LEIDO` sin «generando» (page.tsx:30)** → aplicado tal cual lo pide el pendiente:
   `const LEIDO = ["pendiente_revision", "generando", "generada", "error_generacion"];`. Verificación: el `rg` del
   pendiente da una línea; `pnpm typecheck` y `pnpm --filter capausuario_nicho_juridico test` sin `failed`.

## Desvíos
- Ninguno.
- No llevé `LEIDO` a `lib/informe-final.ts` con una prueba (lo sugería el revisor como «conviene»): el pendiente del
  aprobador pide solo el cambio en la constante, y `lib/informe-final.ts` está en el bloque pero su test es del candado.
  Queda como nota.

## Notas fuera de alcance (FA-128, no aplicadas)
- Las bajas del revisor ux («1 diferencias» en singular, «Cambios guardados» tras un error, `aria-describedby` del error
  del enlace, texto S5 de «Reemplazó al borrador», nombre «cierre» en la Bitácora): todas ya existen igual en pantallas
  hermanas de dev o piden decisión; van a una tarea aparte.
- `failJob` sigue guardando `e.message` en la bitácora (ya existía en dev).
- `brain:check` avisa `.claude/agents/revisor-ux.md — 61 líneas (máximo 60)`: ruta fija del candado, no es de esta tarea.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Choques skill / spec (se reportan)
- Igual que antes: las pantallas usan `errorMessage` de `lib/format.ts` (como fija la spec) y no `mensajeDeError` de
  `capa_estructura_sass`, que `@capabase/estructura` no exporta.
