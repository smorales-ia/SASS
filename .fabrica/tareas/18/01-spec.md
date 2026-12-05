# Spec · bloque 2/8 · sesiones (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-04 · C1». -->

- **Bloque:** 2/8 · **RF:** RF-04, RF-05 · **Base:** no

---

<!-- 01-spec-RF-04.md -->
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

---

<!-- 01-spec-RF-05.md -->
# Spec · tarea 18 · RF-05 · Límite de intentos compartido (bloque 2 «sesiones»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, bloque 2 de 8)
- **Rehecha con las respuestas** de `issue.md` §Respuestas, primera y segunda ronda (DF-047): la regla de cableado de
  `capabase.ts` (INT-1 · P8) es C11; la P1 anterior (¿quién corrige `PRIVACIDAD.md` §3?) la cierra RF-05 · P1 de la
  segunda ronda: la corrige RF-04 y esta RF toca solo el párrafo de `intentos` de §2 (C12, NO y S6).

## 1. Objetivo
El conteo de intentos fallidos de ingreso deja de vivir en la memoria de un proceso del núcleo y pasa a la colección
`intentos` del `Store`, para que el bloqueo de 15 minutos tras 8 fallos valga igual cuando el SaaS corre en varios
servidores. Afecta a quien entra por `POST auth/login` en todos los nichos; el mensaje al bloquear no cambia.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-05** (fila de la tabla de §1.3, línea 55; sin ⚠ en el mapa): colección `intentos`, clave SHA-256 de
  correo + IP, 8 fallos en 15 minutos bloquean 15 minutos, mensaje actual «Demasiados intentos. Espera unos minutos y
  vuelve a intentar.», vale con varios servidores.
- Spec §1.1 · RN-06 (textos fijos en español sobrio): el mensaje no cambia.
- Spec §1.2 · RF-03 (b): la lista blanca alcanza solo a las colecciones **por empresa** (ver S5).
- Spec §1.3 · RF-04 (sesiones en servidor): solo para trazar el NO de `PRIVACIDAD.md` §3.
- Spec §1.7 · RF-28: la tarea `limpieza` borra «intentos viejos» (solo para trazar el NO).
- ADR-002 (lo común va al núcleo, `capabase_core`) · ADR-034 (capa estructural propia).
- Issue #18, Notas (`issue.md:16`): «capabase.ts delega en ellos y no crece» · «Sin dependencias nuevas: node:crypto y fetch».
- **Respuestas** (`issue.md` §Respuestas):
  - INT-1 · P8 (`issue.md:29`): «Desde el bloque 2, `capabase.ts` puede crecer solo con cableado: líneas que crean o
    pasan módulos y delegan en ellos, sin lógica propia» → C11.
  - RF-25 · P2 (`issue.md:34`): la baja de la empresa borra `avisos`, `sesiones`, `tokens`, suscripción e
    invitaciones; no nombra `intentos` → S7.
  - «Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec» (`issue.md:35`) → S1, S2 y S5.
  - RF-05 · P1, segunda ronda (`issue.md:39`): `PRIVACIDAD.md` §3 lo corrige RF-04 en su bloque (su §4 lo nombra y su
    C24 lo mide); «RF-05 toca solo el párrafo de `intentos` de §2; INT-1 no toca `PRIVACIDAD.md`»; corrige S6 (RF-04,
    RF-25 y RF-16 sí nombran `PRIVACIDAD.md` en su §4) → C12, NO y S6.
  - «Todas las demás preguntas abiertas de esta segunda ronda: se acepta el supuesto» (`issue.md:49`).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (fila `intentos`: global, `id = sha256(correo + ip)`, campos `cuenta, desde, bloqueadoHasta`) y §5 último punto
  («mismos valores que hoy»).
- Código actual medido (FA-48, 05-12, sin cambios desde la spec anterior): `capabase_core/src/engine/capabase.ts:104`
  (`loginAttempts`, un `Map` en memoria) y `:261-282` (`login(emailIn, password, ip = "")`: clave `${email}|${ip}`, 429
  antes de verificar la contraseña, éxito borra el conteo). La IP ya llega desde `capabase_core/src/api/handler.ts`
  (`x-forwarded-for`); esta spec no cambia el handler. `PostgresStore.update`
  (`capabase_core/src/store/postgres-store.ts`) bloquea la fila con `for update` e `insert` rechaza un id repetido con
  «Duplicado». `capabase_core/src/auth/` hoy solo tiene `auth.ts`.
- `capabase_core/docs/PRIVACIDAD.md:41-43` (§2) dice hoy que el conteo vive «solo en memoria y por 15 minutos»: deja de
  ser cierto con RF-05.
- Specs hermanas leídas: `01-spec-RF-04.md` (mismo bloque; su NO deja aquí `intentos`, `loginAttempts` y el párrafo de
  `intentos` de `PRIVACIDAD.md` §2; su SÍ y su §4 toman `PRIVACIDAD.md` §2 fila de `sesiones`, §3 y §7, con C24),
  `01-spec-RF-03.md` (lista blanca solo de colecciones por empresa, C10), `01-spec-RF-14.md` (reusa el módulo
  `capabase_core/src/auth/intentos.ts` con otra clave, bloque 6; su S9 trata `intentos` como global),
  `01-spec-RF-25.md` (§4 nombra `PRIVACIDAD.md`: fila de `avisos` y §7), `01-spec-RF-06.md` S3 y `01-spec-RF-07.md`
  (reusan el mensaje del 429; cada una trae su límite).
- Skill `reglas-proyecto`: `capabase_core/src/engine/**` y `src/auth/**` son riesgo alto; el cambio del núcleo lleva
  prueba en `capabase_core/test/`.

## 3. Alcance
**SÍ**
- Cada ingreso fallido (correo inexistente o contraseña errada) suma uno en un registro de la colección `intentos` cuyo
  `id` es el SHA-256 (hex) del correo normalizado (sin espacios, minúsculas) más la IP; el registro no guarda el correo
  ni la IP en claro.
- 8 fallos con la misma clave dentro de 15 minutos dejan esa clave bloqueada 15 minutos contados desde el 8.º fallo:
  todo ingreso con esa clave (aun con la contraseña buena) responde 429 «Demasiados intentos. Espera unos minutos y
  vuelve a intentar.» sin verificar la contraseña.
- Un intento rechazado con 429 no suma ni alarga el bloqueo.
- Fallos de más de 15 minutos atrás no cuentan para un bloqueo nuevo.
- Un ingreso exitoso deja la clave sin fallos acumulados (como hoy).
- El conteo es compartido: dos instancias de `Capabase` sobre la misma base (`PostgresStore`) suman sobre el mismo
  registro, también con fallos simultáneos.
- Se quita el `Map` `loginAttempts` del motor; la lógica del conteo (umbral, ventana, mensaje del 429) vive en un módulo
  nuevo `capabase_core/src/auth/intentos.ts` y `capabase.ts` solo lo cablea y delega (Respuesta INT-1 · P8).
- `capabase_core/docs/PRIVACIDAD.md` §2: el párrafo «Datos que guarda el servidor y no son de una organización»
  describe el conteo en la colección `intentos` (ya no «solo en memoria») (Respuesta RF-05 · P1).

**NO**
- Sesiones en servidor, `sid`, endpoints `auth/sessions*` y `auth/password` (→ #18 RF-04 · Spec §1.3; `01-spec-RF-04.md`
  §3 SÍ, mismo bloque 2).
- `capabase_core/docs/PRIVACIDAD.md` §3 «Tokens de sesión» (la frase «El servidor no guarda una lista de tokens»), la
  fila de `sesiones` de §2 y la §7 (baja) (→ #18 RF-04 · Spec §1.3; `01-spec-RF-04.md` §3 SÍ, §4 y C24; Respuesta
  RF-05 · P1, `issue.md:39`). La fila de `avisos` (→ #18 RF-25 · Spec §1.7; `01-spec-RF-25.md` §3 SÍ y §4).
- `capabase_core/docs/PRIVACIDAD.md` §4 (plazos) y el borrado periódico de intentos viejos en la tarea `limpieza`
  (Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»): no está en el issue #18.
- Límite de intentos propio de los operadores de plataforma (→ #18 RF-14 · Spec §1.5; `01-spec-RF-14.md` §3 SÍ, que
  reusa este módulo con otra clave, bloque 6).
- Límite en `register`, `auth/forgot`, `auth/verify/resend` u otras rutas (→ #18 RF-06 y RF-07 · Spec §1.3, bloque 4;
  cada una trae el suyo en su spec).
- Cambiar el texto del 401 «El correo o la contraseña no coinciden», el del 429, ni los eventos de bitácora del login
  («inicio de sesión fallido» e «inicio de sesión»).
- Editar `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts` o `app/api/[...path]/route.ts` de un
  nicho; el filtro de igualdad de `Collection` (→ #18 RF-02 · Spec §1.2, bloque 1); dependencias nuevas.
- Cambiar pruebas existentes de `capabase_core/test/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/intentos.ts` | crear | registrar fallo, consultar bloqueo (con el 429 y su mensaje) y limpiar, sobre la colección `intentos` de un `Store` |
| `capabase_core/src/engine/capabase.ts` | modificar | quitar `loginAttempts` y el conteo de `login`; solo cableado que delega en `auth/intentos.ts` |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | solo el párrafo de `intentos` de §2: el conteo vive en la colección `intentos` |
| `capabase_core/test/intentos.test.ts` | crear | pruebas de C1..C9 (las pruebas del núcleo van en `capabase_core/test/`, skill `reglas-proyecto`) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo RF-05). Datos inventados: cuenta registrada `ana@example.com` / `secreta123`, IP `203.0.113.7`;
reloj controlado en la prueba (`vi.useFakeTimers` / `vi.setSystemTime`, t0 = `2026-12-01T12:00:00.000Z`). C1–C6 usan
`Capabase` con `MemoryStore`. `app.login(correo, contraseña, ip)` lleva la IP como tercer argumento; si RF-04 le agrega
argumentos después de ese, van con su valor por omisión.
- **C1** · Dado la cuenta de Ana y 8 llamadas a `app.login("ana@example.com", "mala", "203.0.113.7")` en t0 (cada una rechazada con `HttpError` status 401) · Cuando se llama `app.login("ana@example.com", "secreta123", "203.0.113.7")` · Entonces rechaza con `HttpError` status 429 y mensaje «Demasiados intentos. Espera unos minutos y vuelve a intentar.»
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C1 · 8 fallos bloquean aun con la contraseña buena»
- **C2** · Dado 1 fallo de Ana desde `203.0.113.7` en t0 y 7 fallos más en t0+10 min · Cuando se llama con la contraseña buena en t0+20 min y luego en t0+25 min 1 s · Entonces la primera rechaza con 429 (el bloqueo cuenta 15 min desde el 8.º fallo y el intento rechazado no lo alarga) y la segunda devuelve `{ token, session }` con `session.user.email` = `ana@example.com`
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C2 · el bloqueo dura 15 minutos desde el octavo fallo»
- **C3** · Dado 7 fallos en t0 · Cuando hay 1 fallo en t0+15 min 1 s y después un ingreso con la contraseña buena en ese mismo instante · Entonces el ingreso devuelve sesión (los 7 fallos viejos no cuentan); y, en un caso aparte, con 7 fallos en t0 y 1 en t0+14 min, el ingreso con la contraseña buena en t0+14 min rechaza con 429
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C3 · solo cuentan los fallos de los últimos 15 minutos»
- **C4** · Dado 7 fallos de Ana desde `203.0.113.7` · Cuando entra con la contraseña buena, falla 7 veces más y vuelve a entrar con la contraseña buena · Entonces ambos ingresos buenos devuelven sesión (el éxito dejó la clave sin fallos)
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C4 · un ingreso exitoso reinicia el conteo»
- **C5** · Dado 8 fallos de Ana desde `203.0.113.7` y una segunda cuenta `beto@example.com` / `secreta123` · Cuando entra `ana@example.com` desde `198.51.100.9` y `beto@example.com` desde `203.0.113.7`, ambos con su contraseña buena · Entonces los dos devuelven sesión (la clave es correo + IP); y `app.login("  ANA@Example.com ", "secreta123", "203.0.113.7")` rechaza con 429 (el correo se normaliza antes de la huella)
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C5 · la clave es correo normalizado más IP»
- **C6** · Dado 3 fallos de Ana desde `203.0.113.7` · Cuando se lee `app.store.collection("intentos").find()` · Entonces hay exactamente 1 registro, su `id` cumple `/^[0-9a-f]{64}$/`, su campo `cuenta` vale 3 y `JSON.stringify` del registro no contiene `ana@example.com` ni `203.0.113.7`
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C6 · el registro guarda solo la huella de correo e IP»
- **C7** · Dado dos instancias `Capabase` A y B, cada una con su `new PostgresStore(db)` sobre el mismo `PGlite` `db`, y la cuenta de Ana creada desde A · Cuando hay 4 fallos desde A y 4 desde B (misma IP), uno tras otro · Entonces el ingreso con la contraseña buena rechaza con 429 tanto en A como en B
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C7 · el conteo se comparte entre dos servidores»
- **C8** · Dado el mismo par A y B de C7, sin fallos previos · Cuando se lanzan a la vez (`Promise.all`) 4 fallos desde A y 4 desde B, con la misma IP · Entonces los 8 rechazan con `HttpError` status 401 (ninguno con otro status ni con «Duplicado») y el ingreso siguiente con la contraseña buena, en A, rechaza con 429 (no se pierde ningún fallo)
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C8 · fallos simultáneos en dos servidores no se pierden»
- **C9** · Dado `createHandlers(app)` con la cuenta de Ana y 8 `POST auth/login` con `{ email: "ana@example.com", password: "mala" }` y cabecera `x-forwarded-for: 203.0.113.7` (cada uno con status 401) · Cuando se envía el mismo `POST auth/login` con `password: "secreta123"` · Entonces el status es 429, el cuerpo JSON trae `error` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.» y la respuesta no trae cabecera `set-cookie`
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C9 · la API responde 429 con el mensaje actual»
- **C10** · Dado el cambio construido · Cuando se busca `loginAttempts` en `capabase_core/src/` · Entonces no hay coincidencias (hoy hay 5, en `capabase.ts:104,265,266,271,275`)
  · **Verifica:** `git grep -n "loginAttempts" -- capabase_core/src` sin salida (código de salida 1)
- **C11** · Dado el cambio construido · Cuando se busca la lógica del conteo en el motor · Entonces `capabase_core/src/engine/capabase.ts` no contiene el texto «Demasiados intentos» ni `60_000` (hoy 2 líneas: `:266` y `:270`), y `capabase_core/src/auth/intentos.ts` sí contiene «Demasiados intentos» (el umbral, la ventana y el mensaje viven en el módulo; el motor solo cablea) · **Respuesta:** issue.md §Respuestas INT-1 · P8
  · **Verifica:** `git grep -n -e "Demasiados intentos" -e "60_000" -- capabase_core/src/engine/capabase.ts` sin salida (código de salida 1), y `git grep -c "Demasiados intentos" -- capabase_core/src/auth/intentos.ts` imprime `capabase_core/src/auth/intentos.ts:N` con N ≥ 1 (grep: mide dónde vive el código, no un comportamiento)
- **C12** · Dado el cambio construido · Cuando se lee `capabase_core/docs/PRIVACIDAD.md` · Entonces no contiene la frase «solo en memoria y por 15 minutos» (hoy en la línea 42, §2) y nombra la colección con el texto «colección» seguido del nombre `intentos` entre comillas invertidas (hoy 0 apariciones); §3 «Tokens de sesión», la fila de `sesiones` y §7 son de RF-04 y este criterio no los mide · **Respuesta:** issue.md §Respuestas RF-05 · P1 (segunda ronda)
  · **Verifica:** `git grep -n "solo en memoria y por 15 minutos" -- capabase_core/docs/PRIVACIDAD.md` sin salida, y `git grep -n "colección .intentos." -- capabase_core/docs/PRIVACIDAD.md` con al menos una línea (un `.md`: no se prueba con vitest)

## 6. Riesgos y supuestos
- **Riesgo de datos:** escritura nueva en la base de cada SaaS: registros en la colección global `intentos` (tabla
  `capabase_entities` en Postgres). No es irreversible ni toca datos de una empresa; no hay migración: al desplegar se
  pierde el conteo en memoria (una clave bloqueada queda libre una vez). Sin escrituras al orquestador ni correos.
- **Riesgo de seguridad:** el registro no guarda correo ni IP en claro (C6). Una falla al escribir en `intentos`
  propaga el error (500 genérico del handler); no se agrega un camino que deje entrar sin contar. Los registros
  `intentos` no se borran hasta la tarea `limpieza` (RF-28, tanda B): crecen con cada par correo + IP que falla.
- **Nivel esperado: alto** por `capabase_core/src/engine/capabase.ts` y `capabase_core/src/auth/intentos.ts`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo). Nada lo baja; tocar
  `src/api/**` (fuera de alcance) agregaría otro motivo alto.
- **Choque en el mismo bloque:** RF-04 y RF-05 editan `capabase.ts` (`login`) y `PRIVACIDAD.md`. En `PRIVACIDAD.md`
  RF-05 cambia solo el párrafo de `intentos` de §2 (líneas 41-43 de hoy) y RF-04 la fila de `sesiones`, §3 y §7
  (Respuesta RF-05 · P1); en `login`, el conteo de RF-05 va antes de crear la sesión de RF-04 y no depende de ella.
- **S1** · El bloqueo dura 15 minutos desde el 8.º fallo (no desde el primero, como hace hoy el `Map`): lo dice la letra
  de RF-05 («bloquean 15 minutos») y el campo `bloqueadoHasta` del diseño §3. Aceptado (`issue.md:35`).
- **S2** · Un intento rechazado con 429 no suma ni alarga el bloqueo, y un éxito borra el conteo: así funciona hoy
  (`capabase.ts:266` corta antes de contar; `:275` borra) y el diseño §5 pide «mismos valores que hoy». Aceptado (`issue.md:35`).
- **S3** · Cuentan como fallo el correo inexistente y la contraseña errada, igual que hoy (`capabase.ts:269`).
- **S4** · Los nombres de campo `cuenta`, `desde`, `bloqueadoHasta` salen del diseño §3 (no de la Spec); la prueba solo
  fija `cuenta` (C6).
- **S5** · `intentos` es colección **global**, no por empresa: la lista blanca de RF-03 (b) cubre solo colecciones por
  empresa (Spec RF-03; `01-spec-RF-03.md` C10 «ninguna colección por empresa se abre fuera de datos»), así que abrirla
  con `store.collection` en `src/auth/intentos.ts` no la rompe ni entra en esa lista. Aceptado con `issue.md:35`. Igual
  criterio usan `01-spec-RF-04.md` (`sesiones`) y `01-spec-RF-14.md` S9.
- **S6** · (corregido por la Respuesta RF-05 · P1, `issue.md:39`) `capabase_core/docs/PRIVACIDAD.md` lo nombran en su §4,
  además de esta spec, `01-spec-RF-04.md` (fila de `sesiones`, §3 y §7; C24) y `01-spec-RF-25.md` (fila de `avisos` y
  §7; C23), medido con Grep el 05-12; RF-16 lo suma en su reescritura para los cobros y la bitácora de plataforma
  (Respuesta RF-16 · P1, `issue.md:48`; su spec anterior aún no lo trae). Cada una cambia solo su parte; RF-05, el
  párrafo de `intentos` de §2. INT-1 no lo toca.
- **S7** · `intentos` no lleva `orgId`: la baja de una empresa (Respuesta RF-25 · P2, `issue.md:34`, que no la nombra)
  no la alcanza; su borrado es de `limpieza` (RF-28, tanda B).

## 7. Preguntas abiertas
Ninguna. La P1 anterior (quién corrige `PRIVACIDAD.md` §3) la respondió el responsable en `issue.md:39` (RF-05 · P1):
la corrige RF-04; está aplicada en C12, en el NO y en S6.

## 8. Fuera de la Spec
- La regla «`capabase.ts` delega y no crece» sale del issue (Notas) y de la Respuesta INT-1 · P8, no de la Spec: se mide
  en C11. Lo demás es RF-05 tal como está en Spec §1.3.
- El reparto de `PRIVACIDAD.md` entre RF-04 y RF-05 sale de la Respuesta RF-05 · P1, no de la Spec (la Spec no nombra
  ese archivo).
