# Pruebas en rojo · tarea 18 · bloque 5/8 · planes, límites y estado (RF-10, RF-11, RF-12, RF-13)

## Comando y resultado
`pnpm --filter @capabase/core exec vitest run test/planes.test.ts test/suscripcion.test.ts test/limites.test.ts test/solo-lectura.test.ts test/aislamiento.test.ts`
→ 45 fallidos (43 en los cuatro archivos nuevos y 2 en `aislamiento.test.ts`) y 1 pasado en los archivos nuevos (`planes.test.ts` C2, guardia: hoy ya no se siembra porque nada siembra).
Por archivo: `planes.test.ts` 10 de 11 en rojo · `suscripcion.test.ts` 13 de 13 · `limites.test.ts` 13 de 13 · `solo-lectura.test.ts` 7 de 7 · `aislamiento.test.ts` 2 de 18 (C1 con FileStore y con PostgresStore).
`pnpm typecheck`: sin errores (los tres paquetes).

## Cn → archivo → caso → falla con
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| RF-10 C1 | `capabase_core/test/planes.test.ts` | «C1 · al arrancar con planes vacía se siembran los tres» | `expected [] to have a length of 3 but got +0` |
| RF-10 C2 | idem | «C2 · con planes no vacía no se siembra nada» | pasa hoy (guardia: nada siembra) |
| RF-10 C3 | idem | «C3 · reiniciar no vuelve a sembrar ni pisa lo editado» | `expected [] to have a length of 3 but got +0` (gemelo: la primera vez sí se siembra) |
| RF-10 C4 | idem | «C4 · dos arranques a la vez siembran una sola vez (MemoryStore)» y «(PostgresStore)» | `expected [] to have a length of 3 but got +0` |
| RF-10 C5…C8 | idem | «C5 · GET plans sin sesión…», «C6 · solo los visibles…», «C7 · GET plans con sesión…», «C8 · sin planes visibles…» | `expected 401 to be 200` (la ruta no existe) |
| RF-10 C9 | idem | «C9 · si falla la lectura responde el error genérico» | `expected [] to have a length of 3 but got +0` (gemelo de presencia previo al fallo) |
| RF-10 C10 | idem | «C10 · GET plans está en RUTAS sin sesión» | `expected [] to have a length of 1 but got +0` |
| RF-10 C11 | `capabase_core/test/aislamiento.test.ts` (modificado: `"GET plans"` en `PUBLICAS_PERMITIDAS`) | «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista» (FileStore y PostgresStore) | `expected [ 'GET health', 'GET pack', …(8) ] to include 'GET plans'` |
| RF-11 C1 | `capabase_core/test/suscripcion.test.ts` | «C1 · crear cuenta deja la suscripción en prueba» | `expected [] to have a length of 1 but got +0` |
| RF-11 C2, C4, C9, C10, C12 | idem | «C2 · GET account de una cuenta nueva», «C4 · días de prueba restantes», «C9 · uso del mes en hora de Santiago», «C10 · miembros cuenta personas e invitaciones pendientes», «C12 · una empresa sin suscripción recibe una sola» | `expected 404 to be 200` (la ruta no existe) |
| RF-11 C3, C5, C6, C7, C8 | idem | «C3 · días y plan de prueba salen de las variables», «C5 · cuenta activa sin franjas», «C6 · franja de pago pendiente», «C7 · cuenta suspendida con su motivo», «C8 · franja de correo sin verificar» | `la suscripción de la empresa: expected [] to have a length of 1 but got +0` |
| RF-11 C11 | idem | «C11 · cualquier rol ve su cuenta; sin sesión 401» | `expected undefined to be 'prueba'` |
| RF-11 C16 | idem | «C16 · la baja de la empresa borra su suscripción» | `expected [] to have a length of 2 but got +0` |
| RF-12 C1…C8, C11, C12, C13, C15 | `capabase_core/test/limites.test.ts` | «C1 · crear por sobre trabajosMes responde 402 y no crea» … «C15 · la invitación de otra empresa al mismo correo no libera cupo en A» (C1, C2, C3, C4, C5, C6, C7, C8, C11, C12, C13, C15) | `expected 201 to be 402` |
| RF-12 C14 | idem | «C14 · una empresa sin suscripción usa el plan de prueba» | `expected [] to have a length of 1 but got +0` (la suscripción de RF-11 no existe) |
| RF-13 C1…C7 | `capabase_core/test/solo-lectura.test.ts` | «C1 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402», «C2 · el editor también recibe 402», «C3 · cuenta suspendida: ver, descargar y exportar siguen», «C4 · ajustes, perfil, avisos y quitar personas siguen», «C5 · dar de baja la empresa sigue disponible», «C6 · solo el estado suspendida bloquea y se lee en cada mutación», «C7 · la regla está en el motor, no en el handler» | `la suscripción de la empresa: expected [] to have a length of 1 but got +0` (no hay suscripción que suspender; al existir, las aserciones de 402 y de 200 miden el comportamiento) |

## Cn sin test de vitest (con su verificación)
- RF-10 C11: `pnpm --filter @capabase/core exec vitest run aislamiento -t "C1 ·" --reporter=verbose` sale con 0 (el test es el de RF-03 C1; con mi edición exige `GET plans` en `RUTAS`).
- RF-10 C12: `grep -rlE '"(Inicial|Profesional|Empresa)"' capabase_core/src` imprime solo `capabase_core/src/plataforma/planes.ts`.
- RF-10 C13, RF-12 C10, RF-13 C9: `pnpm --filter @capabase/core test` y `pnpm --filter capausuario_nicho_juridico test`, ambos con código 0.
- RF-11 C13: `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` con código 0; exige `capabase_core/test/aislamiento/casos-cuenta.ts` (no es `.test.ts`: lo crea el constructor, spec RF-11 §4).
- RF-11 C14: `grep -rlE "[\"']suscripciones[\"']" capabase_core/src` imprime solo `capabase_core/src/plataforma/suscripciones.ts`.
- RF-11 C15: los dos `test` anteriores con código 0 y el `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'` sin salida.
- RF-12 C9: `git grep -l -e limite_trabajos -e limite_miembros -e "Tu plan permite" -e "Llegaste al límite" -- capabase_core/src` imprime solo `capabase_core/src/plataforma/limites.ts`.
- RF-12 C16: `grep -nE "[\"'](tokens|suscripciones)[\"']|\.(find|findOne)\(\(?\w+\)? => \w+\.(orgId|email) ===" capabase_core/src/plataforma/limites.ts` sin salida.
- RF-13 C8: `grep -rn "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src | wc -l` imprime `1` y el `grep -rln` solo `capabase_core/src/plataforma/solo-lectura.ts`.
- RF-13 C10: `grep -cE "HttpError\(402|[\"']suspendida[\"']" capabase_core/src/engine/capabase.ts` imprime `0`.

## Contrato que fijan las pruebas (la spec lo deja libre)
- El mes de «trabajos creados» se cuenta con `createdAt` ISO de los registros de `jobs`; las pruebas insertan `createdAt` como ISO UTC.
- Los campos de la suscripción son `orgId, planId, estado, pruebaHasta, periodoInicio, periodoFin, suspendidaPor`; las pruebas escriben `estado`, `planId` y `suspendidaPor` directo y leen las fechas con `new Date(...)`.
- `GET account` responde `{ estado, motivoSuspension?, plan, periodoInicio, periodoFin, pruebaDiasRestantes?, uso, limites, franjas }`; `pruebaDiasRestantes` es un entero (14 al alta, 11 a los 3 días, 0 vencida).
- `GET plans` responde `{ items }`.
- Los 402 tienen la forma `{ error, code }` (ya la produce `HttpError` en el handler).
- Los casos de RF-12 y RF-13 crean el `Capabase` con `correo` doble y los de RF-11 y RF-12 con `sessionDays` grande (el reloj simulado salta semanas).

## Avisos para el constructor y la dirección
- Mi pack de `solo-lectura.test.ts` tiene el mantenedor con semilla (1 ítem) pero la plantilla fija sin `requires`: la spec pide `POST jobs { templateId }` con 201 en C6 y no podría ser con un mantenedor obligatorio.
- `capabase_core/test/aislamiento.test.ts`: solo sumé `"GET plans"` a `PUBLICAS_PERMITIDAS` (RF-10 §3). No sumé `"GET account"` a `CON_SESION` porque la spec de RF-11 no lista ese cambio; la matriz exige igual el caso de `GET account` por `casos-cuenta.ts`.
- `MemoryStore.insert` no rechaza ids repetidos (sobrescribe): el caso C4 de RF-10 con `MemoryStore` solo se pone en rojo hoy por la siembra ausente; el de PGlite es el que mide la tolerancia al «Duplicado».

## Candado (archivos de test creados o tocados; el constructor no puede editarlos)
- `capabase_core/test/planes.test.ts`
- `capabase_core/test/suscripcion.test.ts`
- `capabase_core/test/limites.test.ts`
- `capabase_core/test/solo-lectura.test.ts`
- `capabase_core/test/aislamiento.test.ts`
