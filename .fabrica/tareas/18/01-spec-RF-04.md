# Spec · tarea 18 · RF-04 Sesiones en servidor (bloque 2 · sesiones)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-04`)

## 1. Objetivo
Cada entrada a la app (registro o ingreso) pasa a ser un registro en la colección `sesiones`, y el token firmado
solo vale mientras ese registro exista, no esté revocado ni vencido. La persona usuaria puede ver sus sesiones,
cerrar una, cerrar las demás y cambiar su contraseña cerrando las demás; quitar a alguien de la empresa cierra las
suyas. Solo núcleo (motor, API y pruebas): las pantallas son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-04** (fila 54 de la Spec, leída por el mapa: línea 54, 1 línea). Sin ⚠ en el mapa.
- Spec §1.1 · **RN-01** (un dato de otra empresa responde 404 como si no existiera).
- Spec §1.3 · RF-05, RF-07, RF-08 y §1.5 · RF-14, RF-17 y §1.7 · RF-28, RF-30: solo para trazar el NO.
- Spec §1.9 · RF-38 (sección Seguridad de Configuración, tanda C): consumidor de `GET auth/sessions`.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (sesiones viven en `auth/`), §3 (campos de `sesiones`), §5 (Pieza 2 · Sesiones), §14 (`POST auth/logout` revoca).
- `capa_estructura_sass/04-prompts-v0.md` línea 75 (tipo `SesionActiva`) y línea 175 (la actual marcada «Esta sesión»).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (sin `idea_base/`).
- Skill `reglas-proyecto`: `src/auth/**`, `src/api/**`, `src/engine/**` son riesgo alto; prueba del núcleo en `capabase_core/test/`.
- Issue #18, Notas: «Los tokens anteriores sin sid dejan de valer: decirlo en el PR» · «capabase.ts delega … y no crece» · «Sin dependencias nuevas: node:crypto y fetch».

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
- `DELETE auth/sessions/:id`: revoca una sesión propia; la de otra persona o de otra empresa, o un id que no existe, responde 404 sin revocar nada.
- `POST auth/sessions/close-others`: revoca todas las sesiones del usuario salvo la actual.
- `POST auth/password { current, next }`: cambia la contraseña y revoca las demás sesiones del usuario.
- `PATCH auth/profile` con `password` (el cambio de contraseña que ya existe) también revoca las demás sesiones.
- `DELETE team/:id` (quitar a una persona) revoca todas las sesiones de esa persona.
- `POST auth/logout` revoca la sesión del token que trae (además de borrar la cookie, como hoy).
- La lógica de sesiones vive en un módulo nuevo `capabase_core/src/auth/sesiones.ts`; `capabase.ts` y `handler.ts` delegan en él.

**NO**
- Límite de intentos en la colección `intentos` (RF-05: misma tanda, bloque 2, su propia spec `01-spec-RF-05.md`). No se toca `loginAttempts` aquí.
- `POST auth/reset` que «cierra todas las sesiones» (RF-07) y `POST team/:id/reset-link` que reemplaza a `team/:id/reset-password`
  (RF-08): misma tanda, bloque 4. Aquí no se toca `team/:id/reset-password` ni `POST team` (invitar).
- Emitir el aviso `contrasena_cambiada` al cambiar la contraseña (Spec §1.7 RF-30): el módulo `avisos` nace en el bloque 3 (ver P2).
- Sesiones de operador de 8 h y su cookie `sameSite=strict` (RF-14, bloque 6) y la sesión de soporte de 30 minutos (RF-17, bloque 7).
- Borrar sesiones vencidas (tarea `limpieza`, Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»).
- La sección Seguridad de Configuración y cualquier pantalla (Spec §1.9 RF-38 → tanda C sin número · recepción «Pedidos hermanos»).
- Cambiar la cookie de usuario (nombre `sessionCookieName`, `HttpOnly`, `SameSite=Lax`, `Max-Age` de 14 días) o `app/api/[...path]/route.ts` de los nichos.
- Métodos nuevos en el SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Dependencias nuevas, refactor de otras funciones de `capabase.ts`, cambios a los tests existentes.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/sesiones.ts` | crear | crear, validar (con el tope de 5 min de `ultimoUso`), listar, revocar una, revocar las demás, revocar todas de un usuario; resumen del `User-Agent` |
| `capabase_core/src/auth/auth.ts` | modificar | `TokenPayload` con `sid`; `verifyToken` rechaza un payload sin `sid` |
| `capabase_core/src/engine/capabase.ts` | modificar | `login`, `register`, `session`, `updateProfile`, `removeMember` y el cambio de contraseña delegan en `auth/sesiones.ts` |
| `capabase_core/src/api/handler.ts` | modificar | rutas `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`, `POST auth/password`; `User-Agent` e IP a login y registro; logout revoca |
| `capabase_core/src/types.ts` | modificar | tipos del registro de sesión y del ítem `{ id, dispositivo, ip, ultimoUso, actual }` |
| `capabase_core/test/sesiones.test.ts` | crear | pruebas de C1..C17 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo RF-04). Datos de prueba comunes: `Capabase` con `MemoryStore`, `secret: "s"`, hora fijada con
`vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`; cuenta registrada «Estudio Prueba» con `ana@example.com` /
`secreta123`. UA-1 = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36`;
UA-2 = `Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0`. Una segunda persona de la misma empresa
(`beto@example.com`) se inserta directo en la colección `users` con `hashPassword("secreta456")`, sin `POST team`
(que cambia en el bloque 4). Las llamadas van por `createHandlers(app)` con `Request` estándar.

- **C1** · Dado la cuenta de Ana y ningún registro en `sesiones` · Cuando `POST auth/login { email: "ana@example.com", password: "secreta123" }`
  con cabeceras `user-agent: UA-1` y `x-forwarded-for: 203.0.113.7, 10.0.0.1` a la hora T · Entonces responde 200 y
  `app.store.collection("sesiones").find()` trae exactamente un registro con `uid` = id de Ana, `oid` = id de su empresa,
  `ip` = `"203.0.113.7"`, `new Date(expira).getTime() - new Date(creada).getTime()` = `1209600000`, `new Date(creada).getTime()` = T,
  `new Date(ultimoUso).getTime()` = T, `agente` contiene «Chrome» y «Windows» y es más corto que UA-1; y `JSON.stringify` del registro no contiene el valor del token de la cookie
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
  · Entonces las tres responden 404, y `GET auth/me` con la cookie de Beto y con la de Carla sigue respondiendo 200 (RN-01)
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C10 · no se cierra una sesión ajena»
- **C11** · Dado S1, S2 y S3 de Ana y una sesión de Beto · Cuando `POST auth/sessions/close-others` con la cookie de S1
  · Entonces responde 200; `GET auth/me` con S1 responde 200, con S2 y S3 responde 401 y con la de Beto responde 200
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C11 · cerrar las demás sesiones»
- **C12** · Dado S1 y S2 de Ana · Cuando `POST auth/password { current: "secreta123", next: "clave-nueva-1" }` con la cookie de S1
  · Entonces responde 200; `GET auth/me` con S1 responde 200 y con S2 responde 401; `POST auth/login` con `secreta123` responde 401 y con `clave-nueva-1` responde 200;
  y la bitácora de la empresa (`app.audit` como admin) tiene una entrada con acción «contraseña cambiada»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C12 · cambiar la contraseña cierra las demás»
- **C13** · Dado S1 y S2 de Ana · Cuando con la cookie de S1 se llama `POST auth/password { current: "otra-clave", next: "clave-nueva-1" }` y luego
  `POST auth/password { current: "secreta123", next: "corta" }` · Entonces la primera responde 400 «La contraseña actual no coincide», la segunda 400
  «La contraseña debe tener al menos 8 caracteres», `GET auth/me` con S2 sigue en 200 y `POST auth/login` con `secreta123` sigue en 200
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C13 · contraseña no cambiada no cierra nada»
- **C14** · Dado S1 y S2 de Ana · Cuando `PATCH auth/profile { currentPassword: "secreta123", password: "clave-nueva-2" }` con la cookie de S1
  · Entonces responde 200, `GET auth/me` con S1 responde 200 y con S2 responde 401
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C14 · el cambio de contraseña del perfil también cierra las demás»
- **C15** · Dado Ana (admin) con S1 y dos sesiones de Beto (rol `editor`) · Cuando `DELETE team/<id de Beto>` con la cookie de S1
  · Entonces responde 200, `GET auth/me` con cada sesión de Beto responde 401, los dos registros de Beto en `sesiones` quedan revocados
  (siguen en la colección y no aparecen como vigentes) y `GET auth/me` con S1 responde 200
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C15 · quitar a una persona cierra sus sesiones»
- **C16** · Dado S1 de Ana · Cuando `POST auth/logout` con la cookie de S1 · Entonces responde 200 con `Set-Cookie` que contiene `Max-Age=0`,
  y luego `GET auth/me` con el mismo token en `Authorization: Bearer` responde 401 «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C16 · salir revoca la sesión»
- **C17** · Dado ninguna cookie ni cabecera `Authorization` · Cuando se llama `GET auth/sessions`, `DELETE auth/sessions/ses_x`,
  `POST auth/sessions/close-others` y `POST auth/password { current: "a", next: "bbbbbbbb" }` · Entonces las cuatro responden 401 «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/sesiones.test.ts` › «C17 · rutas de sesiones exigen sesión»
- **C18** · Dado el cambio construido · Cuando se corre `grep -rlE "[\"']sesiones[\"']" capabase_core/src` desde la raíz
  · Entonces la salida es exactamente la línea `capabase_core/src/auth/sesiones.ts` (la colección se abre en un solo módulo; `capabase.ts` y `handler.ts` delegan)
  · **Verifica:** el comando, con salida de una sola línea (hoy la salida es vacía: lo corrí con Grep sobre `capabase_core` sin coincidencias)
- **C19** · Dado el cambio construido · Cuando se corre `pnpm --filter @capabase/core test` · Entonces sale con código 0, con `api.test.ts`, `core.test.ts`,
  `privacidad.test.ts`, `plantillas.test.ts` y `postgres-store.test.ts` en verde sin modificarlos (siguen entrando con login o registro y su token nuevo)
  · **Verifica:** el comando; el diff `git diff origin/dev...HEAD --name-only -- 'capabase_core/test/' ':(exclude).fabrica'` solo lista `capabase_core/test/sesiones.test.ts`

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base una colección nueva `sesiones` (un `insert` por cada login o registro, `update` de
  `ultimoUso` y del campo de revocación). No borra ni modifica datos existentes. Contiene IP y dispositivo (dato personal): ver P1.
- **Riesgo operativo (irreversible al desplegar):** todos los tokens vigentes sin `sid` dejan de valer: cada persona de cada
  nicho vuelve a entrar una vez. El PR lo dice (issue #18, Notas; diseño §5).
- **Seguridad:** el registro nunca guarda el token (C1); una sesión ajena responde 404 sin revelar que existe (C10, RN-01);
  la protección de origen actual del handler sigue aplicando a `DELETE` y `POST` con cookie.
- **Nivel esperado: alto.** Toca `capabase_core/src/auth/**`, `capabase_core/src/api/**` y `capabase_core/src/engine/**`
  (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`). Ya es el máximo; nunca auto-merge.
- **Tanda:** C10 deja probado el 404 de `DELETE auth/sessions/:id` con el id de otra empresa; si la matriz de RF-03 (bloque 1)
  arma sus casos desde el enrutador y falla por las rutas nuevas, ver P3.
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
  y los tests de este bloque no se tocan después (referencia §Tanda).

## 7. Preguntas abiertas
- P1 · Dar de baja la empresa (`DELETE org`) borra usuarios pero los registros de `sesiones` (IP, dispositivo) quedarían hasta la limpieza: ¿se borran en la baja? · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-28 (`limpieza` borra sesiones vencidas hace más de 30 días, tanda B); si se quiere antes, una línea en la Spec.
- P2 · ¿Quién conecta el aviso `contrasena_cambiada` a `POST auth/password` y `PATCH auth/profile`? `avisos` nace en el bloque 3, después de este · **Bloquea:** no · **Se resuelve con:** spec de RF-30 (bloque 3) o INT-1 de esta tanda; Spec §1.7 tabla «Textos de avisos».
- P3 · Si la matriz de aislamiento de RF-03 (bloque 1) falla con un endpoint sin caso, el caso de `GET/DELETE auth/sessions…` va donde la spec de RF-03 fije su lista de casos (este bloque no toca tests de bloques anteriores) · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-03.md` e INT-1 de esta tanda; Spec §1.2 RF-03 (a).

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para las rutas nuevas y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Orden del listado de `GET auth/sessions`: la Spec no lo fija.
