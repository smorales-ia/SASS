# Construcción · tarea 18 · bloque 4/8 «verificación, recuperación e invitaciones» (RF-06, RF-07, RF-08, RF-09) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | Los dos pendientes de `06-aprobacion.json` no piden un cambio del constructor: el ajuste de `capabase_core/test/store-filtro.test.ts:202` (prueba del candado) ya lo hizo el probador-rojo en el commit a4615de, y el gate y los 4 revisores son de las etapas 4 y 5. Lo construido en la vuelta 1 (commit 7ff92f0) sigue igual; su tabla de archivos está en ese commit. |

## Criterios → test que lo cubre
Medido en esta vuelta, sobre a4615de:
- `pnpm --filter @capabase/core test` → 20 archivos, **282/282**, código 0 (antes 281/282). Cubre RF-09 · C1–C12, C14–C19 (`tokens.test.ts`), RF-06 · C1–C13, C18–C21 (`verificacion.test.ts`), RF-07 · C1–C17 (`recuperacion.test.ts`), RF-08 · C1–C19, C25–C30 (`invitaciones.test.ts`), RF-06 · C14, RF-07 · C15, RF-08 · C20 (`aislamiento.test.ts`) y **RF-06 · C17 y RF-08 · C24** (suite entera en 0, `core.test.ts` y `privacidad.test.ts` en verde).
- `pnpm typecheck` → código 0 en los 3 paquetes (sin TS2339/TS7006 en `store-filtro.test.ts:202`): cierra **RF-08 · C22** junto con `grep -l "Invitación enviada"`, que imprime `team-tab.tsx` y `configuracion/page.tsx`.
- RF-06 · C15 → `git grep -n "Confirma tu correo para continuar" -- capabase_core/src` → una línea, `cuentas/verificacion.ts:15`.
- RF-06 · C16 → `correoVerificado` en `handler.ts`: sin salida; en `capabase.ts`: `:1`.
- RF-09 · C13 → `grep -rlE "[\"']tokens[\"']" capabase_core/src` → solo `capabase_core/src/auth/tokens.ts`.
- RF-08 · C23 → `grep -rln "acceso/invitacion\|acceso/restablecer" capabase_core/src` → solo `capabase_core/src/auth/tokens.ts`.
- RF-06 C17 / RF-08 C24 (conteo) → `grep -c "persona invitada\|acceso restablecido" capabase_core/test/privacidad.test.ts` → `3`.
- RF-08 · C21 y C31: sin cambios desde la vuelta 1 (ver commit 7ff92f0).
- Además: `pnpm --filter capausuario_nicho_juridico test` 3/3; `node scripts/fabrica/alcance.mjs verificar 18` CE1–CE3 OK (150 archivos, carril completo); `base-vigente.mjs revisar --spec .fabrica/tareas/18/01-spec.md` → «SIN PLANTILLAS», código 0.

## Pendientes del aprobador (vuelta 1)
- **[probador-rojo] `store-filtro.test.ts:202` lee `equipo.miembros`** → atendido por el probador-rojo (commit a4615de, una línea, exactamente la propuesta). Verificado: `pnpm --filter @capabase/core test` sale 0 con 282/282 y `pnpm typecheck` sale 0.
- **[gate] repetir el gate completo y correr los 4 revisores** → no es del constructor; queda listo para la etapa 4: typecheck y test, que eran los dos pasos rojos (y el build, `tsc --noEmit` con los mismos errores), hoy salen 0 en local.

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen igual: `POST auth/forgot` espera el envío del correo (lo exige RF-07 C2); el literal del 429 de `auth/verify/resend` repetido en `cuentas/verificacion.ts` (la constante de `auth/intentos.ts` no se exporta y no está en §4); `nombre?` opcional en el registro de `tokens` (RF-08 S4); `casos-base.ts` no existe y no se creó; `reenviar` de una invitación responde 409 si el correo ya tiene cuenta.

## Tests que creo mal
- Ninguno.
