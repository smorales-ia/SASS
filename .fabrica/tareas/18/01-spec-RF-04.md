# Spec · tarea 18 · RF-04 Sesiones en servidor (bloque 2 · sesiones)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-04`, reescrita con las dos rondas de Respuestas del issue)

## 1. Objetivo
Cada entrada a la app (registro o ingreso) pasa a ser un registro en la colección `sesiones`, y el token firmado
solo vale mientras ese registro exista, no esté revocado ni vencido. La persona usuaria puede ver sus sesiones,
cerrar una, cerrar las demás y cambiar su contraseña cerrando las demás; quitar a alguien de la empresa cierra las
suyas y dar de baja la empresa borra las de todos. Solo núcleo (motor, API, matriz de aislamiento y la nota de
privacidad): las pantallas son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-04** (línea 54 de la Spec, leída por el mapa; sin ⚠ en el mapa).
- Spec §1.1 · **RN-01** (un dato de otra empresa responde 404 como si no existiera).
- Spec §1.2 · **RF-03** (a) (la lista de endpoints sale del enrutador; un endpoint con sesión sin caso hace fallar la
  matriz) y su spec `01-spec-RF-03.md` §3 (`RUTAS` en `capabase_core/src/api/rutas.ts`; casos en
  `capabase_core/test/aislamiento/casos-*.ts`, un archivo por bloque).
- Spec §1.3 · RF-05, RF-07, RF-08 · §1.5 · RF-14, RF-16, RF-17 · §1.7 · RF-25, RF-28, RF-30 · §1.9 · RF-38: solo para trazar el NO.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (sesiones viven en `auth/`), §3 (campos de `sesiones`), §5 (Pieza 2 · Sesiones), §14 (`POST auth/logout` revoca).
- `capa_estructura_sass/04-prompts-v0.md` línea 75 (tipo `SesionActiva`) y línea 175 (la actual marcada «Esta sesión»).
- `capabase_core/docs/PRIVACIDAD.md` §2 (tabla, sin fila de `sesiones`), §3 (líneas 49-51, «Tokens de sesión»: «El
  servidor no guarda una lista de tokens») y §7 (baja, paso 2 sin `sesiones`): dejan de ser ciertos con RF-04 (medido).
- Specs hermanas: `01-spec-RF-05.md` (mismo bloque; su NO deja aquí `PRIVACIDAD.md` §3 y su §4 toca solo el párrafo de
  intentos de §2), `01-spec-RF-07.md` NO (llama a «revocar todas de un usuario» de `auth/sesiones.ts`),
  `01-spec-RF-14.md` S2 y S3 (el token de operador y el `challenge` también se firman con el secreto del motor y no usan
  `sesiones`), `01-spec-RF-17.md` §4 (amplía `auth/sesiones.ts` en el bloque 7 y repite el C18 de aquí),
  `01-spec-RF-30.md` §4 (conecta el aviso `contrasena_cambiada`), `01-spec-RF-25.md` §4 y `01-spec-RF-08.md` (también
  editan `PRIVACIDAD.md`, en los bloques 3 y 4), `01-spec-INT-1.md` C2, C3, C8, C10, C11 y sus «une RF-04 C3, C8, C12,
  C15, C17, C18, C20, C22» (esos números no cambian).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (sin `idea_base/`).
- Skill `reglas-proyecto`: `src/auth/**`, `src/api/**`, `src/engine/**` son riesgo alto; prueba del núcleo en `capabase_core/test/`.
- Issue #18, Notas: «Los tokens anteriores sin sid dejan de valer: decirlo en el PR» · «capabase.ts delega … y no crece» ·
  «Sin dependencias nuevas: node:crypto y fetch».
- **Respuestas, primera ronda** (issue §Respuestas): RF-25 · P2 (la baja borra `sesiones`; responde RF-04 P1; la Spec
  §1.3 RF-04 no lo dice) · INT-1 · P1 y P2 (`casos-sesiones.ts` en el §4 de RF-04; responde RF-04 P3) · INT-1 · P5
  (`core.test.ts` y `privacidad.test.ts` salen del diff de C19) · INT-1 · P8 (`capabase.ts` crece solo con cableado) ·
  «Todas las demás preguntas: se acepta el supuesto» (RF-04 P2: el aviso queda con `01-spec-RF-30.md`).
- **Respuestas, segunda ronda** (issue §Respuestas, «Segunda ronda»): **RF-05 · P1** — `PRIVACIDAD.md` lo corrige RF-04 en
  su bloque (tabla de §2, §3 «Tokens de sesión» y §7; C24 lo mide); en §3 la frase «El servidor no guarda una lista de
  tokens» se reemplaza por: el servidor guarda un registro por sesión en `sesiones`, sin el token, y un token vale
  mientras su sesión exista y no esté revocada ni vencida. RF-05 toca solo el párrafo de `intentos` de §2; INT-1 no toca
  `PRIVACIDAD.md`. **RF-08 · PRIVACIDAD** — el punto de §3 sobre contraseñas temporales es de RF-08. Ninguna otra
  respuesta de la segunda ronda toca RF-04 (las de RF-07, RF-08 y RF-09 son de `tokens`; la de RF-16 · P1, de `cobros`).
- Código medido (FA-48), sin cambios desde la versión anterior: no existe nada de RF-04. `auth/auth.ts:21-25`
  (`TokenPayload` sin `sid`), `:31` `signToken`, `:37` `verifyToken`; `capabase.ts:257-259` (`tokenFor` firma con `exp`
  fijo), `:261` `login(email, password, ip)`, `:284-293` (`session` sin registro), `:299-314` (`updateProfile` cambia la
  contraseña sin revocar), `:357-364` (`removeMember`), `:1363` (`deleteOrg` no conoce `sesiones`); `handler.ts:60`
  (IP de `x-forwarded-for`), `:77` (logout solo borra la cookie), `:83` (401 «Tu sesión terminó. Vuelve a entrar.»).
  Grep de `["']sesiones["']` en `capabase_core/src`: sin coincidencias. `verifyToken` en `capabase.ts`: líneas 52 y 286.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `POST auth/login` y `POST auth/register` crean un registro en `sesiones` con `uid`, `oid`, `creada`, `expira`
  (creada + 14 días), `ultimoUso`, `ip` (primer valor de `x-forwarded-for`) y `agente` (dispositivo resumido del
  `User-Agent`); el registro no guarda el token.
- El token firmado lleva `{ sid, uid, oid, exp }`, con `sid` = id del registro.
- Toda ruta con sesión (cookie o `Authorization: Bearer`) acepta el token solo si: trae `sid`, el registro existe,
  no está revocado, no está vencido y el usuario sigue en esa empresa. Si no, 401 «Tu sesión terminó. Vuelve a entrar.».
- Un token sin `sid` (los emitidos antes de este cambio) responde 401.
- `ultimoUso` se escribe como mucho una vez cada 5 minutos por sesión.
- `GET auth/sessions`: sesiones vigentes (no revocadas ni vencidas) del usuario de la sesión, cada una
  `{ id, dispositivo, ip, ultimoUso, actual }`.
- `DELETE auth/sessions/:id`: revoca una sesión propia; la de otra persona o de otra empresa, o un id que no existe,
  responde 404 sin revocar nada y con el mismo cuerpo en los tres casos.
- `POST auth/sessions/close-others`: revoca todas las sesiones del usuario salvo la actual.
- `POST auth/password { current, next }`: cambia la contraseña y revoca las demás sesiones del usuario.
- `PATCH auth/profile` con `password` (el cambio de contraseña que ya existe) también revoca las demás sesiones.
- `DELETE team/:id` (quitar a una persona) revoca todas las sesiones de esa persona.
- `POST auth/logout` revoca la sesión del token que trae (además de borrar la cookie, como hoy); sigue sin exigir sesión.
- `DELETE org` (baja de la empresa) borra de `sesiones` todos los registros con `oid` = esa empresa; los de otras
  empresas quedan igual (Respuesta RF-25 · P2).
- Las 4 rutas nuevas entran a `RUTAS` con `sesion: true`, y su caso de la matriz de aislamiento vive en
  `capabase_core/test/aislamiento/casos-sesiones.ts`, con la forma de `casos-base.ts` (Respuesta INT-1 · P1 y P2).
- La lógica de sesiones (crear el registro y su token, validarlo, listar, revocar, borrar) vive en un módulo nuevo
  `capabase_core/src/auth/sesiones.ts` (la colección `sesiones` se abre solo ahí); `capabase.ts` y `handler.ts` delegan
  en él y `capabase.ts` crece solo con cableado (Respuesta INT-1 · P8).
- `capabase_core/docs/PRIVACIDAD.md` (Respuesta RF-05 · P1, segunda ronda): §2 suma a la tabla una fila de la colección
  `sesiones` (persona, empresa, fechas, IP y dispositivo resumido, sin el token); en §3, el punto «Tokens de sesión»
  reemplaza «El servidor no guarda una lista de tokens: un token vale mientras su persona y su organización existan y
  no haya vencido» por: el servidor guarda un registro por sesión en `sesiones`, sin el token, y un token vale mientras
  su sesión exista y no esté revocada ni vencida; §7 dice que la baja borra las sesiones de la organización.

**NO**
- Límite de intentos en la colección `intentos` y su párrafo de `PRIVACIDAD.md` §2 (→ #18 RF-05 · Spec §1.3, mismo bloque 2,
  `01-spec-RF-05.md` §3 SÍ y §4; Respuesta RF-05 · P1). No se toca `loginAttempts` aquí.
- En `PRIVACIDAD.md` §3, el punto de las contraseñas temporales de invitación y restablecimiento (→ #18 RF-08 · Spec §1.3,
  bloque 4; `issue.md:40`, Respuesta «RF-08 · PRIVACIDAD»); la fila de `avisos` en §2 y §7 (→ #18 RF-25 · Spec §1.7,
  bloque 3, `01-spec-RF-25.md` §3 SÍ); los cobros y la bitácora de plataforma tras la baja (→ #18 RF-16 · Spec §1.5,
  bloque 7; `issue.md:48`, Respuesta RF-16 · P1). Aquí solo la fila de `sesiones`, el punto «Tokens de sesión» y su línea de §7.
- `POST auth/reset` que «cierra todas las sesiones» (→ #18 RF-07 · Spec §1.3, bloque 4) y `POST team/:id/reset-link` que
  reemplaza a `team/:id/reset-password` (→ #18 RF-08 · Spec §1.3, bloque 4). Aquí no se toca `team/:id/reset-password` ni
  `POST team` (invitar).
- Emitir el aviso `contrasena_cambiada` al cambiar la contraseña (→ #18 RF-30 · Spec §1.7, bloque 3: `01-spec-RF-30.md` §4
  pone la llamada en `capabase.ts` tras `updateProfile` y `POST auth/password`).
- Sesiones de operador de 8 h y su cookie `sameSite=strict` (→ #18 RF-14 · Spec §1.5, bloque 6) y la sesión de soporte de
  30 minutos (→ #18 RF-17 · Spec §1.5, bloque 7: `01-spec-RF-17.md` §4 amplía `auth/sesiones.ts`).
- Hacer que `verifyToken` de `auth/auth.ts` exija `sid`: sigue sirviendo a otros tokens firmados (`01-spec-RF-14.md` S2 y
  S3); el rechazo de un token de usuario sin `sid` es de `auth/sesiones.ts`.
- Borrar sesiones vencidas y su plazo en `PRIVACIDAD.md` §4 (tarea `limpieza`, Spec §1.7 RF-28 → tanda B sin número ·
  recepción «Pedidos hermanos»).
- La sección Seguridad de Configuración y cualquier pantalla (Spec §1.9 RF-38 → tanda C sin número · recepción «Pedidos hermanos»).
- Cambiar la cookie de usuario (nombre `sessionCookieName`, `HttpOnly`, `SameSite=Lax`, `Max-Age` de 14 días),
  `lastLoginAt` (lo sigue escribiendo `login`; `01-spec-RF-15.md` S6 lo lee) o `app/api/[...path]/route.ts` de los nichos.
- Métodos nuevos en el SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md` (§8).
- Tocar `capabase_core/test/aislamiento.test.ts` o `capabase_core/test/aislamiento/casos-base.ts` (bloque 1; referencia
  de la fábrica §Tanda).
- Dependencias nuevas, refactor de otras funciones de `capabase.ts`, cambios a los tests existentes.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/sesiones.ts` | crear | crear (registro + token), validar (token con `sid`, registro vigente, persona en la empresa, tope de 5 min de `ultimoUso`), listar, revocar una, revocar las demás, revocar todas de un usuario, borrar las de una empresa; resumen del `User-Agent` |
| `capabase_core/src/auth/auth.ts` | modificar | `TokenPayload` admite `sid`; `signToken` y `verifyToken` siguen genéricos |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: `login`, `register`, `session`, `updateProfile`, `removeMember`, `deleteOrg` y el cambio de contraseña de `POST auth/password` delegan en `auth/sesiones.ts` |
| `capabase_core/src/api/handler.ts` | modificar | handlers de `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`, `POST auth/password`; `User-Agent` e IP a login y registro; logout revoca |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03) las 4 rutas nuevas con `sesion: true` |
| `capabase_core/src/types.ts` | modificar | tipos del registro de sesión y del ítem `{ id, dispositivo, ip, ultimoUso, actual }` |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §2 fila de `sesiones`; §3 «Tokens de sesión» con el texto de la Respuesta RF-05 · P1; §7 la baja borra las sesiones |
| `capabase_core/test/aislamiento/casos-sesiones.ts` | crear | casos de la matriz de RF-03 para las 4 rutas nuevas |
| `capabase_core/test/sesiones.test.ts` | crear | pruebas de C1..C17, C20 y C22 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-04). Datos de prueba comunes: `Capabase` con `MemoryStore`, `secret: "s"`, hora fijada con
`vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`; cuenta registrada «Estudio Prueba» con `ana@example.com` /
`secreta123`. UA-1 = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36`;
UA-2 = `Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0`. Una segunda persona de la misma empresa
(`beto@example.com`, rol `editor`) se inserta directo en la colección `users` con `hashPassword("secreta456")`, sin
`POST team` (que cambia en el bloque 4). Las llamadas van por `createHandlers(app)` con `Request` estándar.

- **C1** · Dado la cuenta de Ana y ningún registro en `sesiones` · Cuando `POST auth/login { email: "ana@example.com", password: "secreta123" }`
  con cabeceras `user-agent: UA-1` y `x-forwarded-for: 203.0.113.7, 10.0.0.1` a la hora T · Entonces responde 200 y
  `app.store.collection("sesiones").find()` trae exactamente un registro con `uid` = id de Ana, `oid` = id de su empresa,
  `ip` = `"203.0.113.7"`, `new Date(expira).getTime() - new Date(creada).getTime()` = `1209600000`, `new Date(creada).getTime()` = T,
  `new Date(ultimoUso).getTime()` = T, `agente` contiene «Chrome» y «Windows» y es más corto que UA-1; y `JSON.stringify` del
  registro no contiene el valor del token de la cookie
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C1 · entrar crea el registro de sesión»
- **C2** · Dado el login de C1 · Cuando se decodifica en base64url la parte antes del punto del token de la cookie `cb_session_<pack>` · Entonces el JSON tiene
  `sid` igual al `id` del registro de C1, `uid` = id de Ana y `oid` = id de su empresa
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C2 · el token lleva sid»
- **C3** · Dado ningún usuario con `carla@example.com` · Cuando `POST auth/register { orgName: "Empresa Prueba", name: "Carla", email: "carla@example.com", password: "secreta789" }` con `user-agent: UA-2`
  · Entonces responde 201, `sesiones` tiene un registro con `uid` = id de Carla y `agente` que contiene «Firefox», y `GET auth/me` con la cookie devuelta responde 200 con `user.email` = `"carla@example.com"`
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C3 · registrarse crea la sesión»
- **C4** · Dado un token firmado con el mismo secreto por `signToken({ uid: <id de Ana>, oid: <id de su empresa>, exp: T + 3600000 }, "s")` (sin `sid`)
  · Cuando `GET auth/me` con ese token como cookie, y aparte como `Authorization: Bearer` · Entonces ambas responden 401 con cuerpo `error` = «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C4 · un token sin sid no vale»
- **C5** · Dado una sesión de Ana creada por login cuyo registro se marca revocado directamente en la colección (por el
  mismo campo que usa `DELETE auth/sessions/:id`), y otra cuyo registro se borró de la colección · Cuando `GET auth/me` con cada token
  · Entonces ambas responden 401 «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C5 · sesión revocada o inexistente no vale»
- **C6** · Dado un login de Ana a la hora T · Cuando `GET auth/me` con su cookie a T + 13 días y luego a T + 14 días + 1 minuto
  · Entonces la primera responde 200 y la segunda 401 «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C6 · la sesión vence a los 14 días»
- **C7** · Dado un login de Ana a la hora T y ningún pedido después · Cuando `GET auth/me` a T + 4 minutos y luego a T + 6 minutos
  · Entonces tras el primero `ultimoUso` del registro sigue en T, y tras el segundo `new Date(ultimoUso).getTime()` = T + 6 minutos
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C7 · último uso cada 5 minutos como mucho»
- **C8** · Dado dos logins de Ana (S1 con UA-1 y S2 con UA-2), un tercero de Ana (S3) revocado con `DELETE auth/sessions/<S3>` y un login de Beto
  · Cuando `GET auth/sessions` con la cookie de S1 · Entonces responde 200 con un arreglo de 2 ítems, cada uno con exactamente las claves
  `actual`, `dispositivo`, `id`, `ip`, `ultimoUso`; los `id` son los de S1 y S2; solo el de S1 tiene `actual: true`; ningún ítem es de Beto ni es S3
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C8 · listar mis sesiones»
- **C9** · Dado S1 y S2 de Ana · Cuando `DELETE auth/sessions/<id de S2>` con la cookie de S1 · Entonces responde 200,
  `GET auth/me` con S2 responde 401 y con S1 responde 200
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C9 · cerrar una sesión»
- **C10** · Dado S1 de Ana, una sesión de Beto (misma empresa) y una sesión de Carla (otra empresa, registrada como en C3)
  · Cuando con la cookie de S1 se llama `DELETE auth/sessions/<id de la de Beto>`, `DELETE auth/sessions/<id de la de Carla>` y `DELETE auth/sessions/ses_no_existe`
  · Entonces las tres responden 404 con el mismo cuerpo JSON (el mismo `error`), y `GET auth/me` con la cookie de Beto y con la de Carla sigue respondiendo 200 (RN-01)
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C10 · no se cierra una sesión ajena»
- **C11** · Dado S1, S2 y S3 de Ana y una sesión de Beto · Cuando `POST auth/sessions/close-others` con la cookie de S1
  · Entonces responde 200; `GET auth/me` con S1 responde 200, con S2 y S3 responde 401 y con la de Beto responde 200
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C11 · cerrar las demás sesiones»
- **C12** · Dado S1 y S2 de Ana · Cuando `POST auth/password { current: "secreta123", next: "clave-nueva-1" }` con la cookie de S1
  · Entonces responde 200; `GET auth/me` con S1 responde 200 y con S2 responde 401; `POST auth/login` con `secreta123` responde 401 y con `clave-nueva-1` responde 200;
  y la bitácora de la empresa (`app.audit` con la sesión de Ana) tiene una entrada con acción «contraseña cambiada»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C12 · cambiar la contraseña cierra las demás»
- **C13** · Dado S1 y S2 de Ana · Cuando con la cookie de S1 se llama `POST auth/password { current: "otra-clave", next: "clave-nueva-1" }` y luego
  `POST auth/password { current: "secreta123", next: "corta" }` · Entonces la primera responde 400 «La contraseña actual no coincide», la segunda 400
  «La contraseña debe tener al menos 8 caracteres», `GET auth/me` con S2 sigue en 200 y `POST auth/login` con `secreta123` sigue en 200
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C13 · contraseña no cambiada no cierra nada»
- **C14** · Dado S1 y S2 de Ana · Cuando `PATCH auth/profile { currentPassword: "secreta123", password: "clave-nueva-2" }` con la cookie de S1
  · Entonces responde 200, `GET auth/me` con S1 responde 200 y con S2 responde 401
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C14 · el cambio de contraseña del perfil también cierra las demás»
- **C15** · Dado Ana (admin) con S1 y dos sesiones de Beto (rol `editor`) · Cuando `DELETE team/<id de Beto>` con la cookie de S1
  · Entonces responde 200, `GET auth/me` con cada sesión de Beto responde 401, los dos registros de Beto siguen en `sesiones`
  con el campo de revocación de C5 puesto y `GET auth/me` con S1 responde 200
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C15 · quitar a una persona cierra sus sesiones»
- **C16** · Dado S1 de Ana · Cuando `POST auth/logout` con la cookie de S1 · Entonces responde 200 con `Set-Cookie` que contiene `Max-Age=0`,
  y luego `GET auth/me` con el mismo token en `Authorization: Bearer` responde 401 «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C16 · salir revoca la sesión»
- **C17** · Dado ninguna cookie ni cabecera `Authorization` · Cuando se llama `GET auth/sessions`, `DELETE auth/sessions/ses_x`,
  `POST auth/sessions/close-others` y `POST auth/password { current: "a", next: "bbbbbbbb" }` · Entonces las cuatro responden 401 «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C17 · rutas de sesiones exigen sesión»
- **C18** · Dado el cambio construido · Cuando se corre `grep -rlE "[\"']sesiones[\"']" capabase_core/src` desde la raíz
  · Entonces la salida es exactamente la línea `capabase_core/src/auth/sesiones.ts` (la colección se abre en un solo módulo; `capabase.ts` y `handler.ts` delegan)
  · **Verifica:** el comando, con salida de una sola línea (hoy la salida es vacía: medido con Grep del mismo patrón sobre `capabase_core/src`, sin coincidencias)
- **C19** · Dado el cambio construido · Cuando se corre `pnpm --filter @capabase/core test` · Entonces sale con código 0, con `api.test.ts`, `core.test.ts`,
  `privacidad.test.ts`, `plantillas.test.ts`, `postgres-store.test.ts` y `s3-storage.test.ts` en verde, y de ellos solo
  `core.test.ts` y `privacidad.test.ts` pueden cambiar en la rama (los cambian RF-06 y RF-08 a propósito)
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** el comando, código 0; y `git diff origin/dev...HEAD --name-only -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'` sin salida
- **C20** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` y los casos que exporta `capabase_core/test/aislamiento/casos-sesiones.ts`
  · Cuando la prueba los importa · Entonces `RUTAS` trae `GET auth/sessions`, `DELETE auth/sessions/:id`,
  `POST auth/sessions/close-others` y `POST auth/password` con `sesion: true` y `POST auth/logout` sigue con `sesion: false`;
  y las claves `"<METODO> <patron>"` de los casos de `casos-sesiones.ts` son exactamente esas 4
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y P2
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C20 · las rutas de sesiones están en RUTAS y en la matriz»
- **C21** · Dado el bloque 1 construido (matriz de RF-03) y este cambio · Cuando se corre
  `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` desde la raíz · Entonces sale con código 0
  con `FileStore` y con `PostgresStore`: la completitud de la matriz no encuentra ruta con sesión sin caso, y en los casos
  de `casos-sesiones.ts` la sesión de B recibe 404 en `DELETE auth/sessions/<id de una sesión de A>` y su
  `GET auth/sessions` no contiene ningún `id` de sesión de A
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y P2
  · **Verifica:** ese comando, código 0
- **C22** · Dado Ana con S1 y S2, Beto con una sesión (misma empresa «Estudio Prueba») y Carla con su sesión de C3 (otra empresa)
  · Cuando `DELETE org { confirmacion: "Estudio Prueba" }` con la cookie de S1 · Entonces responde 200; `sesiones` no tiene
  ningún registro con `oid` = id de la empresa de Ana; el registro de Carla sigue igual y `GET auth/me` con su cookie responde 200
  · **Respuesta:** issue.md §Respuestas RF-25 · P2
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C22 · la baja de la empresa borra sus sesiones»
- **C23** · Dado el cambio construido · Cuando se corre `grep -c "verifyToken" capabase_core/src/engine/capabase.ts` desde la raíz
  · Entonces imprime `0` (hoy imprime `2`: el `import` de la línea 52 y `session`, línea 286); la validación del token de
  usuario vive en `auth/sesiones.ts` y `capabase.ts` solo la llama
  · **Respuesta:** issue.md §Respuestas INT-1 · P8
  · **Verifica:** el comando → `0`
- **C24** · Dado el cambio construido · Cuando se lee `capabase_core/docs/PRIVACIDAD.md` con los saltos de línea y los
  espacios repetidos convertidos en un solo espacio · Entonces: no contiene «no guarda una lista de tokens» (hoy en la
  línea 50); contiene «un registro por sesión» y «no esté revocada ni vencida» (hoy 0 de cada una); contiene al menos una
  vez «colección» seguido de `sesiones` entre comillas invertidas (hoy 0); y su §7 nombra las sesiones (hoy §7 solo dice «sesión»)
  · **Respuesta:** issue.md §Respuestas, segunda ronda, RF-05 · P1
  · **Verifica:** `git grep -n "no guarda una lista de tokens" -- capabase_core/docs/PRIVACIDAD.md` sin salida;
  `tr -s '\n ' ' ' < capabase_core/docs/PRIVACIDAD.md | grep -c "un registro por sesión"` imprime `1`;
  `tr -s '\n ' ' ' < capabase_core/docs/PRIVACIDAD.md | grep -c "no esté revocada ni vencida"` imprime `1`;
  `git grep -n "colección .sesiones." -- capabase_core/docs/PRIVACIDAD.md` con al menos una línea;
  `awk '/^## 7\./,/^## 8\./' capabase_core/docs/PRIVACIDAD.md | grep -c sesiones` imprime 1 o más
  (un `.md`: no se prueba con vitest; `tr` junta el archivo en una línea para que un salto de línea dentro de la frase no la oculte)

Camino de error y Regla D: el camino de error son el 401 «Tu sesión terminó. Vuelve a entrar.» (C4–C6, C16, C17), los
400 de C13 con sus literales de hoy y el 404 de C10. Sin pantalla en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base una colección nueva `sesiones` (un `insert` por cada login o registro, `update` de
  `ultimoUso` y del campo de revocación). La baja de la empresa ahora además **borra** sus registros de `sesiones`
  (irreversible, como el resto de la baja; C22 prueba que no toca los de otra empresa). No modifica datos existentes.
  Contiene IP y dispositivo (dato personal): lo documenta `PRIVACIDAD.md` (C24). Sin escrituras al orquestador.
- **Riesgo operativo (irreversible al desplegar):** todos los tokens vigentes sin `sid` dejan de valer: cada persona de cada
  nicho vuelve a entrar una vez. El PR lo dice (issue #18, Notas; diseño §5).
- **Seguridad:** el registro nunca guarda el token (C1); una sesión ajena responde 404 con el mismo cuerpo que una que no
  existe (C10, RN-01); la protección de origen actual del handler sigue aplicando a `DELETE` y `POST` con cookie.
- **Nivel esperado: alto.** Toca `capabase_core/src/auth/**`, `capabase_core/src/api/**` (`handler.ts`, `rutas.ts`) y
  `capabase_core/src/engine/**` (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`). Ya es el
  máximo; nunca auto-merge.
- **Tanda:** este bloque depende de `rutas.ts`, `aislamiento.test.ts` y `casos-base.ts` del bloque 1 (RF-03). Comparte
  `capabase.ts` (`login`) y `PRIVACIDAD.md` con RF-05 en el mismo bloque: RF-05 toca el párrafo de intentos de §2 (líneas
  41-43) y esta RF la tabla de §2, el punto «Tokens de sesión» de §3 y §7 (Respuesta RF-05 · P1). Después editan el mismo
  archivo RF-25 (bloque 3), RF-08 (bloque 4) y RF-16 (bloque 7): ninguno toca el texto que C24 mide; RF-08 reescribe el
  punto de contraseñas temporales que está justo antes en §3.
- **S1** · Nombres de campos del registro (`id, uid, oid, creada, expira, ultimoUso, ip, agente`, más el de revocación) y payload
  `{ sid, uid, oid, exp }`: diseño §3 y §5. El formato de fecha (ISO o milisegundos) lo elige el constructor; los criterios lo leen con `new Date(...)`.
- **S2** · Forma de cada ítem de `GET auth/sessions` = `{ id, dispositivo, ip, ultimoUso, actual }`: `04-prompts-v0.md` línea 75
  (tipo `SesionActiva`), que RF-38 consume por `v0/configuracion`.
- **S3** · `POST auth/logout` revoca la sesión: diseño §14 («Revoca la sesión»); la Spec no lo prohíbe.
- **S4** · Mensajes de `POST auth/password`: los literales que hoy usa `updateProfile` (`capabase.ts:304-305`); el 401 es el literal de `handler.ts:83`.
- **S5** · `expira` es fijo (creada + 14 días) y no se extiende con el uso: RF-04 «Usuarios: 14 días» y diseño §5 «igual que hoy» (hoy `exp` fijo, `capabase.ts:258`).
- **S6** · Cerrar la sesión de otra persona de la misma empresa responde 404 como la de otra empresa: RN-01 y RF-01 («responde 404 "no existe"»); diseño §5 solo da al usuario «cerrar una» de las suyas.
- **S7** · `sesiones` es global por `uid` (diseño §3), no una colección por empresa: la lista blanca de RF-03 (b) no la alcanza.
- **S8** · La segunda persona de las pruebas se inserta directo en `users`: `POST team` deja de devolver contraseña temporal en el bloque 4 (RF-08)
  y los tests de este bloque no se tocan después (referencia de la fábrica §Tanda).
- **S9** · La forma de `casos-sesiones.ts` (nombre de la exportación, datos de partida) es la que fije `casos-base.ts` del
  bloque 1 (`01-spec-RF-03.md` §3: «cada uno exporta sus casos y, si los necesita, los datos de partida»).
- **S10** · `verifyToken` queda genérico (solo firma y `exp`) porque RF-14 firma con el mismo secreto el token de operador y
  el `challenge`, sin `sid` (`01-spec-RF-14.md` S2 y S3); el «trae `sid`» de RF-04 lo comprueba `auth/sesiones.ts` (C4).

## 7. Preguntas abiertas
Ninguna. Las de las versiones anteriores quedan resueltas por el issue (§Respuestas): RF-04 P1 por RF-25 · P2 (C22),
RF-04 P2 por «se acepta el supuesto» (el aviso lo conecta `01-spec-RF-30.md`, ver NO), RF-04 P3 por INT-1 · P1 y P2 (C20,
C21) y la de `PRIVACIDAD.md` §3 (era RF-05 · P1) por la segunda ronda, RF-05 · P1 (§3 SÍ y C24).

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para las rutas nuevas y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Orden del listado de `GET auth/sessions`: la Spec no lo fija.
