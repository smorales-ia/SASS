# Construcción · tarea 18 · bloque 2/8 «sesiones» (RF-04, RF-05) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/auth/sesiones.ts | A | RF-04: clase `Sesiones` (única que abre la colección `sesiones`): `crear` (registro + token `{ sid, uid, oid, exp }`), `validar` (sid, registro vigente, misma persona y empresa, `ultimoUso` como mucho cada 5 min), `listar`, `revocar` (404 «La sesión no existe» igual para ajena, de otra empresa o inexistente), `revocarOtras`, `revocarTodas`, `revocarToken` (salir), `borrarDeEmpresa`; `resumirAgente` («Chrome en Windows»). Campo de revocación: `revocada` (ISO o `null`) |
| capabase_core/src/auth/intentos.ts | A | RF-05: clase `Intentos` sobre la colección `intentos`: id = sha256(correo normalizado + IP), campos `cuenta`, `desde`, `bloqueadoHasta`; 8 fallos en 15 min bloquean 15 min desde el 8.º; el 429 no suma; éxito borra el registro. Con dos servidores: `update` (FOR UPDATE en Postgres) y, si no existe, `insert`; si otro lo creó («Duplicado»), vuelve a `update` |
| capabase_core/src/auth/auth.ts | M | `TokenPayload` admite `sid?`; `signToken`/`verifyToken` siguen genéricos (S10) |
| capabase_core/src/engine/capabase.ts | M | Cableado: `sesiones` (público, lo usa el handler) e `intentos`; `register(input, origen)` y `login(…, ip, agente)` crean la sesión; `session` = `sessionWithId(token)?.session`; `sessionWithId` delega la validación en `sesiones.validar` (0 `verifyToken`); `updateProfile(s, input, sid)` delega el cambio de contraseña en `changePassword` (mismos literales) que revoca las demás; `removeMember` revoca todas; `deleteOrg` borra las sesiones de la empresa; sin `loginAttempts`, «Demasiados intentos» ni `60_000` |
| capabase_core/src/api/handler.ts | M | Las acciones con sesión reciben `sid`; `POST auth/password`, `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`; IP y `User-Agent` a login y registro; `POST auth/logout` revoca la sesión del token (bearer o cookie) y sigue sin exigir sesión |
| capabase_core/src/api/rutas.ts | M | Las 4 rutas nuevas con `sesion: true` |
| capabase_core/src/types.ts | M | `RegistroSesion` y `SesionActiva` (`{ id, dispositivo, ip, ultimoUso, actual }`) |
| capabase_core/docs/PRIVACIDAD.md | M | §2 fila de la colección `sesiones` (sin el token) y párrafo de `intentos` (RF-05); §3 «Tokens de sesión» con el texto de la Respuesta RF-05 · P1; §7 paso 2 borra las sesiones |
| capabase_core/test/aislamiento/casos-sesiones.ts | A | Casos de la matriz de RF-03 para las 4 rutas (`DELETE auth/sessions/:id` ajeno con una sesión real de A; `sembrar` la toma de `sesiones.listar(sA)`); `fotoA` deja las sesiones de A en la foto de C8 y comprueba que la lista de B no trae ningún id de A (con gemelo de presencia) |

## Criterios → test que lo cubre
Verde en local: `pnpm --filter @capabase/core exec vitest run test/sesiones.test.ts test/intentos.test.ts` → 28/28.
- RF-04 · C1–C17, C20, C22 → `capabase_core/test/sesiones.test.ts` › «Cn · …» (19/19 verdes)
- RF-04 · C18 → `grep -rlE "[\"']sesiones[\"']" capabase_core/src` → una línea: `capabase_core/src/auth/sesiones.ts`
- RF-04 · C19 → `pnpm --filter @capabase/core test` → 11 archivos, 134 pruebas, código 0; el `git diff origin/dev...HEAD --name-only` de los 4 archivos, sin salida
- RF-04 · C21 → `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` → 18/18 (FileStore y PostgresStore), código 0
- RF-04 · C23 → `grep -c "verifyToken" capabase_core/src/engine/capabase.ts` → `0`
- RF-04 · C24 → sin «no guarda una lista de tokens»; «un registro por sesión» 1; «no esté revocada ni vencida» 1; «colección `sesiones`» en las líneas 31 y 119; §7 nombra sesiones (1)
- RF-05 · C1–C9 → `capabase_core/test/intentos.test.ts` › «Cn · …» (9/9 verdes, C7 y C8 con dos `PostgresStore` sobre el mismo PGlite)
- RF-05 · C10 → `loginAttempts` en `capabase_core/src`: sin coincidencias
- RF-05 · C11 → «Demasiados intentos» y `60_000` en `capabase.ts`: sin coincidencias; en `auth/intentos.ts`: 1
- RF-05 · C12 → sin «solo en memoria y por 15 minutos»; «colección `intentos`» en la línea 43
- Además: `pnpm typecheck` (3 proyectos `Done`), `pnpm test` (núcleo 134, jurídico 3), `pnpm brain:check` código 0, `node scripts/fabrica/alcance.mjs verificar 18` → CE1–CE3 OK, `base-vigente.mjs revisar` → sin plantillas, código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `capabase.ts` pasa de 1492 a 1508 líneas (Respuesta INT-1 · P8: solo cableado). Lo que no es una línea de cableado pura: el cambio de contraseña que ya vivía dentro de `updateProfile` se separó en `changePassword` para que `POST auth/password` lo use sin duplicarlo (mismos literales y la misma bitácora; solo suma la línea que revoca las demás sesiones), y `session` se apoya en `sessionWithId` para que el handler reciba el `sid` de la sesión actual sin cambiar la forma de `Session` (ni la respuesta de `GET auth/me`). El aprobador decide si eso cabe en «cableado».
- `createAccount` ahora devuelve `{ user, org }` y `register` crea la sesión: así el usuario demo que se crea al arrancar no deja un registro de sesión huérfano.
- `casos-base.ts` no existe (el bloque 1 dejó sus casos dentro de `aislamiento.test.ts`); `casos-sesiones.ts` sigue la interfaz `ModuloCasos` de ese archivo (`casos`, `sembrar`, `fotoA`) y declara sus tipos localmente (no se exportan desde el test).
- La segunda parte de C21 («su `GET auth/sessions` no contiene ningún id de A») la comprueba `fotoA` con `sesiones.listar(sB)`, porque la matriz solo busca los marcadores fijos de A en las lecturas y no deja agregar otros; el 404 de `DELETE auth/sessions/<sesión de A>` lo mide el C6 de la matriz.

## Notas fuera de alcance (FA-128)
- `capabase_core/README.md`, el SDK (`client.ts`) y `CONTRATO-UI.md` no nombran las 4 rutas nuevas (NO de la spec y §8; los pide el diseño §14).
- El PR debe decir que todos los tokens vigentes sin `sid` dejan de valer al desplegar (cada persona vuelve a entrar una vez) y que el conteo de intentos en memoria se pierde (issue #18, Notas; spec §6).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
