# Construcción · tarea 18 · bloque 4/8 «verificación, recuperación e invitaciones» (RF-06, RF-07, RF-08, RF-09) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/auth/tokens.ts | A | RF-09 (+ RF-07 y RF-08 en su §4): único módulo que abre `tokens`. `createToken` (32 bytes base64url, guarda solo `sha256` hex, `expira` por tipo 24 h · 1 h · 7 días · 24 h; anula los vigentes por `tipo`+`email` y, si es `invitacion`, además por `oid`, con filtro de igualdad), `readToken`, `consumeToken` (comprobación y `usado` dentro del `mutate` de un solo `update`; 404 en paralelo → 410), `listTokens` (vigentes, sin `hash`, por `creado`), `countTokens` (creados en `desde` o después, cualquier estado), `revokeTokens` (devuelve cuántos anuló), `deleteOrgTokens` (por `oid` y por cada `uid`), `tokenLink` (lee `CAPABASE_APP_URL` en cada llamada, quita la `/` final), `ENLACE_VENCIDO` (M1), `INVITACION_VENCIDA` (M2). Campo extra opcional `nombre` (el nombre que el admin escribe al invitar, RF-08 S4) |
| capabase_core/src/cuentas/verificacion.ts | A | RF-06: `exigirCorreoVerificado(session)` (403 solo si `correoVerificado === false`; único lugar del texto «Confirma tu correo…»), `conCorreoVerificado(u)` (sin el campo → `true` al mostrar: S2, lectura sin escribir en la base), clase `Verificacion`: `enviar` (token `verificacion` con `uid`/`oid` + `avisos.emitir("verificar_correo", { nombre, enlace, periodo: id del token })`; no lanza, RN-09), `verificar(token)` (consume y marca `correoVerificado: true`), `reenviar(s)` (ya verificada → nada; un token de verificación creado en los últimos 60 s → 429 con el texto de RF-05; si no, `enviar`) |
| capabase_core/src/cuentas/recuperacion.ts | A | RF-07: `enviarEnlaceRecuperacion` (token `recuperacion` con `uid`/`oid` + aviso `recuperar_contrasena`; lo reutiliza `reset-link`), clase `Recuperacion`: `pedir(email)` (normaliza como el login; con cuenta y `countTokens < 3` en la hora móvil crea y envía; siempre `{ ok, mensaje }` con el texto de RF-07), `restablecer(token, password)` (largo antes de consumir, `consumeToken`, guarda el hash, `sesiones.revocarTodas`, `avisarContrasenaCambiada`; no abre sesión) |
| capabase_core/src/cuentas/invitaciones.ts | A | RF-08: clase `Invitaciones`: `invitar` (validaciones y mensajes de hoy, 409 si el correo tiene cuenta, `createToken` `invitacion`, bitácora «persona invitada», aviso `invitacion` con `invitador`, `empresa`, `rol`, `enlace`), `pendientes`, `reenviar` (token nuevo, anula el anterior por `oid`), `anular` (`revokeTokens` por `{tipo, oid, id}`; 404 si 0), `datos` (`{ empresa, invitador, rol, email }`), `aceptar` (lee → largo → 409 → consume → crea el usuario con `correoVerificado: true` → abre sesión), `enlaceRestablecer` (404 si es de otra empresa; enlace de recuperación; bitácora «acceso restablecido»). No abre `tokens` ni escribe textos de botón |
| capabase_core/src/engine/capabase.ts | M | Solo cableado: crea los 3 módulos; `publicUser` pasa por `conCorreoVerificado`; `register` llama `verificacion.enviar`; `createAccount` con `correoVerificado: false` (única mención); `team` → `{ miembros, invitaciones }`; `invite` = `requireRole` + `exigirCorreoVerificado` + delega; `resendInvitation`, `cancelInvitation`, `sendResetLink` (reemplaza `resetMemberPassword`), `invitation`, `acceptInvitation` delegan; `deleteOrg` llama `deleteOrgTokens(store, org.id, ids de sus personas)` antes de borrarlas |
| capabase_core/src/api/handler.ts | M | Públicas: `POST auth/verify`, `POST auth/forgot`, `POST auth/reset`, `GET auth/invitation/:token`, `POST auth/invitation/:token/accept` (201 + cookie como `register`). Con sesión: `POST auth/verify/resend`, `POST team/:id/reset-link`, `POST team/invitations/:id/resend`, `DELETE team/invitations/:id`. Se quita `reset-password` |
| capabase_core/src/api/rutas.ts | M | +5 públicas, +4 con sesión, − `POST team/:id/reset-password` |
| capabase_core/src/types.ts | M | `User.correoVerificado?`, `Invitacion`, `Equipo`, `DatosInvitacion` |
| capabase_core/src/auth/auth.ts | M | Sale `randomPassword` |
| capabase_core/src/client.ts | M | `team(): Equipo`, `invite(): Invitacion`, `sendResetLink` reemplaza `resetMemberPassword` |
| capabase_core/docs/CONTRATO-UI.md | M | Solo la fila de equipo |
| capabase_core/docs/PRIVACIDAD.md | M | Solo §3 «Contraseñas en claro» (enlaces de un solo uso, solo su SHA-256) |
| capabase_core/test/aislamiento/casos-verificacion.ts | A | Caso propio `POST auth/verify/resend`; `fotoA` = enlace de verificación vigente de la admin de A (gemelo de presencia) |
| capabase_core/test/aislamiento/casos-invitaciones.ts | A | `sembrar` crea una invitación de A con `createToken`; casos ajenos de resend, DELETE y reset-link (editor de A); `fotoA` = tokens vigentes de A |
| capausuario_nicho_generico/components/app/settings/team-tab.tsx | M | Lee `miembros`; tras invitar cierra y avisa «Invitación enviada»; restablecer llama `sendResetLink` y avisa; textos S11; sale el diálogo de credenciales |
| capausuario_nicho_juridico/app/(app)/configuracion/page.tsx | M | Igual: `miembros`, «Invitación enviada», `sendResetLink`, textos S11; sale `TemporaryPasswordDialog` |

## Criterios → test que lo cubre
Verde en local: `pnpm --filter @capabase/core exec vitest run test/tokens.test.ts test/verificacion.test.ts test/recuperacion.test.ts test/invitaciones.test.ts test/core.test.ts test/privacidad.test.ts` → 6 archivos, 93/93.
- RF-09 · C1–C12, C14–C19 → `capabase_core/test/tokens.test.ts` › «Cn · …» (C6 con MemoryStore, FileStore y PGlite)
- RF-09 · C13 → `grep -rlE "[\"']tokens[\"']" capabase_core/src` → solo `capabase_core/src/auth/tokens.ts`
- RF-06 · C1–C13, C18–C21 → `capabase_core/test/verificacion.test.ts` › «Cn · …»
- RF-06 · C14, RF-07 · C15 (parte aislamiento), RF-08 · C20 → `pnpm --filter @capabase/core exec vitest run aislamiento` → 18/18, código 0
- RF-06 · C15 → `grep -rn "Confirma tu correo para continuar" capabase_core/src` → una línea, `cuentas/verificacion.ts:15` (con `git grep` cuando esté commiteado)
- RF-06 · C16 → `correoVerificado` en `handler.ts`: nada; en `capabase.ts`: `1` (el valor inicial)
- RF-07 · C1–C17 → `capabase_core/test/recuperacion.test.ts` › «Cn · …» (C12 con PGlite)
- RF-08 · C1–C19, C25–C30 → `capabase_core/test/invitaciones.test.ts` › «Cn · …»
- RF-08 · C21 → los dos `grep`: salida vacía
- RF-08 · C22 → `grep -l "Invitación enviada"` imprime las dos pantallas; `pnpm --filter capausuario_nicho_generico typecheck` y `… juridico typecheck` en 0 (el `pnpm typecheck` del núcleo falla solo en `store-filtro.test.ts`, ver abajo)
- RF-08 · C23 → `grep -rln "acceso/invitacion\|acceso/restablecer" capabase_core/src` → solo `capabase_core/src/auth/tokens.ts`
- RF-08 · C31 → el `git grep` no imprime nada; los tres `awk … | grep -c` imprimen `1`, `1`, `1`
- RF-06 · C17 y RF-08 · C24 → `core.test.ts` y `privacidad.test.ts` en verde; `grep -c "persona invitada\|acceso restablecido" capabase_core/test/privacidad.test.ts` → `3`. **`pnpm --filter @capabase/core test` sale 1**: 281/282, la única roja es `store-filtro.test.ts` › «C10 · el motor busca por correo y por empresa con filtro» (ver Desvíos)
- Además: `pnpm --filter capausuario_nicho_juridico test` 3/3, `pnpm brain:check` 0 errores, `node scripts/fabrica/alcance.mjs verificar 18` CE1–CE3 OK, `base-vigente.mjs revisar --spec …` sin plantillas, código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **`capabase_core/test/store-filtro.test.ts:202` queda en rojo (y `pnpm typecheck` del núcleo con TS2339/TS7006 en esa línea).** Es una prueba del bloque 1 que lee `app.team(...)` como lista; la forma `{ miembros, invitaciones }` la exigen la spec (RF-08 §3, S3) y `privacidad.test.ts:210` (candado de este bloque). El archivo no está en la §4 de ninguna RF del bloque, así que no lo toqué (FA-128); lo avisó ya el probador. Arreglo propuesto, una línea: `expect(equipo.miembros.map((u) => u.email)).toEqual(["ana@example.com"]);` (la consulta a `users` que mide C10 no cambia: `team` sigue leyendo `users.find({ orgId })`). Hace falta sumarlo a §4 o que lo cambie quien pueda; sin eso RF-06 · C17, RF-08 · C22 (typecheck) y RF-08 · C24 no salen en 0.
- `POST auth/forgot` espera el envío del correo antes de responder: la prueba RF-07 C2 lo exige (crea un segundo mundo que vuelve a simular `fetch` justo después de la respuesta). La diferencia de tiempo según exista el correo queda como dice §8 de RF-07 (fuera de alcance).
- El 429 de `POST auth/verify/resend` repite el literal «Demasiados intentos. Espera unos minutos y vuelve a intentar.» en `cuentas/verificacion.ts`: la constante de `auth/intentos.ts` no se exporta y ese archivo no está en §4.
- El registro de `tokens` lleva además `nombre?` (opcional) para que aceptar sin nombre caiga al de la invitación y luego al del correo (RF-08 S4); no sale en ninguna respuesta.
- `casos-base.ts` no existe (los casos base viven en `aislamiento.test.ts`, ya ajustado por el probador): no se creó.
- `reenviar` de una invitación responde 409 si el correo ya tiene cuenta (RN-08), y quien reenvía queda como `invitador`; ningún criterio lo fija.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/store-filtro.test.ts` › «C10 · el motor busca por correo y por empresa con filtro» (bloque 1): espera `app.team` como lista; con el contrato nuevo debe leer `equipo.miembros` (propuesta arriba).
