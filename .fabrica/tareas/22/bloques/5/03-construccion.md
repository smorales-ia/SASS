# Construcción · tarea 22 · bloque 5/6 · vuelta 2
Estado: LISTA

Bloque «bienvenida» (RF-31, RF-32, RF-33). Los tres pendientes del aprobador eran ajustes de dos tests del candado, ya
hechos por el probador-rojo (commit 830ff5f), y la comprobación de que la suite del núcleo sale 0 sin quitar casos. El
pendiente 3 dice que el constructor no cambia código por esto, y no lo cambié. El código es el de la vuelta 1 (e138d75).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (sin cambios de código en esta vuelta) | — | El comportamiento que piden los tests ajustados es el de RF-33 · C1, ya construido en la vuelta 1. La tabla de la vuelta 1 sigue valiendo: `bienvenida/estado.ts`, `bienvenida/muestra.ts`, `bienvenida/secuencia.ts` (A), `api/rutas.ts`, `api/handler.ts`, `engine/capabase.ts`, `avisos/avisos.ts`, `avisos/textos.ts`, `types.ts` (M), `test/aislamiento/casos-bienvenida.ts`, `test/aislamiento/casos-muestra.ts` (A) y `capausuario_nicho_juridico/lib/pack.ts` (M) |

## Criterios → test que lo cubre
Comprobado en esta vuelta, en local:
- RF-31 · C1–C16, C18 → `capabase_core/test/bienvenida.test.ts` (en verde dentro de la suite)
- RF-31 · C17 y RF-32 · C9 → `capabase_core/test/aislamiento.test.ts` (en verde dentro de la suite)
- RF-31 · C19 → `pnpm --filter @capabase/core test`: **44 archivos, 667/667, código 0**
- RF-32 · C1–C8, C11 → `capabase_core/test/muestra.test.ts` (en verde dentro de la suite)
- RF-32 · C10 → `capausuario_nicho_juridico/tests/muestra.test.ts`: `pnpm exec vitest run` en el jurídico, 3 archivos, 4/4 · `pnpm typecheck` sale 0 en los tres paquetes
- RF-33 · C1–C25 → `capabase_core/test/bienvenida-secuencia.test.ts` (en verde dentro de la suite)
- RF-33 · C26 → la suite sale 0 y `git diff origin/dev...HEAD -- capabase_core/test/verificacion.test.ts capabase_core/test/integracion-cuentas.test.ts capabase_core/test/integracion-consola.test.ts ':(exclude).fabrica' | grep -c '^-.*it("'` imprime `0`
- Otros: `pnpm brain:check` código 0 (solo avisos); `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/22/01-spec.md` sale 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 2 o 3)
- [probador-rojo] `verificacion.test.ts` «C19 · reenviar anula el enlace anterior» → lo atendió el probador en 830ff5f. Lo contrasté con el diff (FA-111): `primero` y `nuevo` salen del primero y el segundo con asunto «Confirma tu correo», espera 2 y luego 3 mensajes, mismo nombre y mismas aserciones. En verde.
- [probador-rojo] `integracion-cuentas.test.ts` «C22 · …» → lo atendió el probador en 830ff5f con el ayudante `ultimoConfirma` para el token de Olga, y cada `m.esperar(n)` del caso sube en 1 (3, 4, 5, 6). Contrastado con el diff. En verde.
- [RF-31 · C19 / RF-33 · C26] la suite del núcleo sale 0 sin quitar casos → comprobado: 667/667, código 0, y el conteo de `it("` quitados imprime 0. No cambié código.

## Desvíos
- Ninguno en esta vuelta. Los avisos de la vuelta 1 siguen abiertos como notas fuera de alcance (FA-128): `diaEnSantiago` duplicado (propuesta: exportarlo una sola vez desde `util/chile.ts`) y `GET auth/me` y `GET settings` que entregan también `org.bienvenida`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
