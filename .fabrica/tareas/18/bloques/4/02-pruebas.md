# Pruebas en rojo · tarea 18 · bloque 4/8 · verificación, recuperación e invitaciones (RF-06, RF-07, RF-08, RF-09)

## Comando y resultado
```
pnpm --filter @capabase/core exec vitest run test/tokens.test.ts test/verificacion.test.ts test/recuperacion.test.ts test/invitaciones.test.ts
```
Test Files 4 failed (4) · Tests 41 fallidos, 1 pasado (C11 de invitaciones: los 400 de correo y rol inválidos ya existen hoy; queda de guardia).
- `tokens.test.ts` y `verificacion.test.ts` fallan al importar `../src/auth/tokens` y `../src/cuentas/verificacion`: módulos que la spec crea en este bloque (rojo válido de «módulo por crear»; sin aserción que mostrar hasta que existan).
- `recuperacion.test.ts`: 15 de 15 en rojo por aserción. `POST auth/forgot` y `auth/reset` hoy no existen y responden 401 (`expected 401 to be 200`), `RUTAS` no trae las rutas (`expected undefined to match object`).
- `invitaciones.test.ts`: 23 de 24 en rojo por aserción: `POST team` hoy responde `[ 'temporaryPassword', 'user' ]` en lugar de `email, enviada, id, rol, vence`; el correo de invitación no se envía (`expected 0 to be greater than or equal to 1`); `reset-link` responde 404 (`expected 404 to be 200`) y `reset-password` sigue vivo (`expected 200 to be 404`).

Existentes que toqué, corridos aparte (`vitest run test/aislamiento.test.ts test/core.test.ts test/privacidad.test.ts`), rojos por la razón correcta:
- `aislamiento.test.ts` C1 y C4 (FileStore y PostgresStore): `expected [ 'GET health', … ] to include 'POST auth/verify'` y `expected [ 'POST team/:id/reset-password' ] to deeply equal []`.
- `core.test.ts` «roles: un lector no puede crear trabajos» y 4 casos de `privacidad.test.ts`: `Cannot read properties of undefined (reading '0')` (aún no sale el correo de invitación con el enlace); el caso HTTP: `expected [ 'temporaryPassword', 'user' ] to deeply equal [ 'email', 'enviada', 'id', … ]`.

`pnpm typecheck`: solo 4 errores, todos esperados: `TS2307` por `../src/auth/tokens` y `../src/cuentas/verificacion` (los crea la spec) y `TS2339`/`TS7006` en `privacidad.test.ts:210` porque `app.team` aún devuelve la lista y no `{ miembros, invitaciones }`.

## Contrato que fijan las pruebas (la spec lo deja libre)
- `auth/tokens.ts` exporta `createToken(store, { tipo, email, uid?, oid?, rol?, invitadoPor? })` → `{ token, record }`, `consumeToken(store, tipo, token)`, `readToken(store, tipo, token)`, `listTokens(store, filtro)`, `countTokens(store, filtro, desde: Date)`, `revokeTokens(store, filtro)` → número, `deleteOrgTokens(store, oid, uids)` y `tokenLink(tipo, token)` (síncrona). Los registros llevan `tipo, email, hash, oid?, uid?, rol?, invitadoPor?, expira, creado, usado?, anulado?`.
- `cuentas/verificacion.ts` exporta `exigirCorreoVerificado(session)` (puede ser síncrona o asíncrona: la prueba la espera con `await`).
- `app.invite(session, { email, name?, role })` devuelve el ítem de invitación; `app.team(session)` devuelve `{ miembros, invitaciones }` (así lo exige `privacidad.test.ts`, spec RF-08 §3).
- Los correos con token se envían por `app.correo.enviar` (el espía de `core.test.ts` y `privacidad.test.ts` lo supone: `Avisos` usa el mismo objeto `Correo` del motor).
- Los 4xx de `POST auth/verify` con token inexistente o sin token cuentan con cualquier status 400–499 (spec S6).

## Cn → archivo → caso → falla con
Todos los casos de `tokens.test.ts` y `verificacion.test.ts` fallan hoy con `Cannot find module` (extracto de una línea); por aserción, los demás:

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| RF-09 C1…C10, C14…C19 | `capabase_core/test/tokens.test.ts` | «C1 · 32 bytes aleatorios en base64url» … «C19 · contar los tokens creados desde una hora» (C6 con MemoryStore, FileStore y PGlite; C11, C12 y C17 por `createHandlers`) | `Cannot find module '../src/auth/tokens'` |
| RF-06 C1…C13, C18…C21 | `capabase_core/test/verificacion.test.ts` | «C1 · crear cuenta envía el enlace y deja entrar sin verificar» … «C21 · el correo trae el botón Confirmar mi correo» | `Cannot find module '../src/cuentas/verificacion'` |
| RF-07 C1, C2, C3, C14, C16, C17 | `capabase_core/test/recuperacion.test.ts` | «C1 · pedir el enlace envía el correo de recuperación», «C2 · la respuesta no revela si el correo existe», «C3 · el correo se normaliza como en el login», «C14 · un correo de recuperación fallido no se reintenta», «C16 · el límite cuenta los tokens creados en la hora, también fallidos y anulados», «C17 · los pedidos para un correo sin cuenta no cuentan» | `expected 401 to be 200` / `expected '{"error":"Tu sesión terminó…' to contain 'Si el correo está registrado…'` |
| RF-07 C4…C13 | idem | «C4 · máximo 3 enlaces por correo por hora» … «C13 · un enlace nuevo anula los anteriores» (C12 con PostgresStore sobre PGlite) | `expected +0 to be 1` (no sale el correo de recuperación) |
| RF-07 C15 | idem | «C15 · las rutas de recuperación son públicas y están en la lista permitida» | `expected undefined to match object { metodo: 'POST', … }` |
| RF-08 C1 | `capabase_core/test/invitaciones.test.ts` | «C1 · invitar crea una invitación de 7 días sin usuario» | `expected [ 'temporaryPassword', 'user' ] to deeply equal [ 'email', 'enviada', 'id', …(2) ]` |
| RF-08 C2…C8, C10, C12…C16, C19, C25…C27, C29, C30 | idem | «C2 · el enlace sale en el correo invitacion» … «C30 · aceptada una invitación, la de otra empresa responde 409» | `expected 0 to be greater than or equal to 1` (la invitación no manda correo con enlace) |
| RF-08 C9 | idem | «C9 · correo con cuenta en esta base responde 409» | `expected undefined to deeply equal []` (`GET team` aún es una lista) |
| RF-08 C11 | idem | «C11 · correo o rol inválidos no invitan» | pasa hoy (guardia: los 400 ya existen) |
| RF-08 C17, C28 | idem | «C17 · reset-link envía el enlace sin cambiar la contraseña», «C28 · un reset-link nuevo anula el anterior» | `expected 404 to be 200` |
| RF-08 C18 | idem | «C18 · reset-password ya no existe» | `expected 200 to be 404` |
| RF-06 C14, RF-07 C15, RF-08 C20 | `capabase_core/test/aislamiento.test.ts` (modificado) | «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista» y «C4 · una ruta con sesión sin caso hace fallar la matriz» (FileStore y PostgresStore) | `expected [ 'GET health', … ] to include 'POST auth/verify'` · `expected [ 'POST team/:id/reset-password' ] to deeply equal []` |
| RF-06 C17, RF-08 C24 | `capabase_core/test/core.test.ts`, `capabase_core/test/privacidad.test.ts` (modificados) | «roles: un lector no puede crear trabajos» y los 5 casos de privacidad que invitaban con contraseña temporal | `Cannot read properties of undefined (reading '0')` · `expected [ 'temporaryPassword', 'user' ] to deeply equal …` |

Lo que cambié en los tests existentes (spec §4): `aislamiento.test.ts` suma a `PUBLICAS_PERMITIDAS` las 5 rutas públicas de este bloque, quita `POST team/:id/reset-password` del caso base y de `CON_SESION`, suma a `CON_SESION` las 4 rutas con sesión nuevas y deja verificados a los dos admins sembrados; `core.test.ts` y `privacidad.test.ts` entran con una invitación aceptada (el admin queda verificado antes de invitar), conservan sus aserciones de bitácora, exportación y baja, y `privacidad.test.ts` lee `miembros`.

## Cn sin test de vitest (con su verificación)
- RF-06 C14: `pnpm --filter @capabase/core exec vitest run aislamiento` sale con 0; exige `capabase_core/test/aislamiento/casos-verificacion.ts` (no es `.test.ts`: lo crea el constructor, spec §4).
- RF-06 C15: `git grep -n "Confirma tu correo para continuar" -- capabase_core/src` imprime una sola línea, de `capabase_core/src/cuentas/verificacion.ts`.
- RF-06 C16: `git grep -n "correoVerificado" -- capabase_core/src/api/handler.ts` sin salida y `git grep -c "correoVerificado" -- capabase_core/src/engine/capabase.ts` sin salida o `…:1`.
- RF-06 C17 y RF-08 C24: `pnpm --filter @capabase/core test` sale con 0 y `grep -c "persona invitada\|acceso restablecido" capabase_core/test/privacidad.test.ts` imprime ≥ 3 (hoy imprime 3).
- RF-07 C15 (parte de aislamiento) y RF-08 C20: `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose`, código 0; exige `casos-invitaciones.ts` (el constructor lo crea).
- RF-08 C21: los dos `grep` de la spec, salida vacía (mis cambios a `core.test.ts` y `privacidad.test.ts` ya no nombran `temporaryPassword` ni `resetMemberPassword`).
- RF-08 C22: `grep -l "Invitación enviada"` sobre las dos pantallas y `pnpm typecheck`, código 0.
- RF-08 C23: `grep -rln "acceso/invitacion\|acceso/restablecer" capabase_core/src` imprime solo `capabase_core/src/auth/tokens.ts`.
- RF-08 C31: los cuatro comandos sobre `PRIVACIDAD.md` (un `.md`).
- RF-09 C13: `grep -rlE "[\"']tokens[\"']" capabase_core/src` imprime solo `capabase_core/src/auth/tokens.ts`.

## Avisos para el constructor y la dirección
- `capabase_core/test/store-filtro.test.ts:198` lee `app.team(...)` como lista (`equipo.map(...)`). Con `{ miembros, invitaciones }` queda en rojo y no está en la tabla §4 de la spec (CE1); no lo toqué por el alcance. Hay que decidirlo antes del gate: sumarlo a §4 o dejar `team` del motor con la forma de hoy y que el handler arme `{ miembros, invitaciones }` (pero entonces `privacidad.test.ts` línea 210 debe leer la lista).
- Los casos `casos-verificacion.ts` y `casos-invitaciones.ts` y el cambio a `casos-base.ts` de la spec: `casos-base.ts` no existe, los casos base viven en `aislamiento.test.ts` (ya los edité ahí). Los `casos-*.ts` no son `.test.ts`; los crea el constructor.

## Candado (archivos de test creados o tocados; el constructor no puede editarlos)
- `capabase_core/test/tokens.test.ts`
- `capabase_core/test/verificacion.test.ts`
- `capabase_core/test/recuperacion.test.ts`
- `capabase_core/test/invitaciones.test.ts`
- `capabase_core/test/aislamiento.test.ts`
- `capabase_core/test/core.test.ts`
- `capabase_core/test/privacidad.test.ts`
