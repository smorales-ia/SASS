# Spec · tarea 18 · RF-05 · Límite de intentos compartido (bloque 2 «sesiones»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, bloque 2 de 8)

## 1. Objetivo
El conteo de intentos fallidos de ingreso deja de vivir en la memoria de un proceso del núcleo y pasa a la colección
`intentos` del `Store`, para que el bloqueo de 15 minutos tras 8 fallos valga igual cuando el SaaS corre en varios
servidores. Afecta a quien entra por `POST auth/login` en todos los nichos; el mensaje al bloquear no cambia.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-05** (fila de la tabla de §1.3; sin ⚠ en el mapa): colección `intentos`, clave SHA-256 de correo + IP,
  8 fallos en 15 minutos bloquean 15 minutos, mensaje actual «Demasiados intentos. Espera unos minutos y vuelve a
  intentar.», vale con varios servidores.
- Spec §1.1 · RN-06 (textos fijos en español sobrio): el mensaje no cambia.
- ADR-002 (lo común va al núcleo, `capabase_core`) · ADR-034 (capa estructural propia).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (fila `intentos`: global, `id = sha256(correo + ip)`, campos `cuenta, desde, bloqueadoHasta`) y §5 último punto
  («mismos valores que hoy»).
- Código actual medido (FA-48): `capabase_core/src/engine/capabase.ts:104` (`loginAttempts`, un `Map` en memoria) y
  `:261-282` (`login`: clave `${email}|${ip}`, 429 antes de verificar la contraseña, éxito borra el conteo). La IP ya
  llega desde `capabase_core/src/api/handler.ts:60` (`x-forwarded-for`); el handler no cambia.
- `capabase_core/docs/PRIVACIDAD.md:41-43` dice hoy que el conteo vive «solo en memoria»: deja de ser cierto con RF-05.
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
- Se quita el `Map` `loginAttempts` del motor; `capabase.ts` delega en un módulo nuevo de `src/auth/`.
- `capabase_core/docs/PRIVACIDAD.md` §2 describe el conteo en la colección `intentos` (ya no «solo en memoria»).

**NO**
- Sesiones en servidor, `sid`, endpoints `auth/sessions*` y `auth/password` (RF-04, misma tanda, bloque 2 · Spec §1.3).
- Límite de intentos propio de los operadores de plataforma (RF-14, misma tanda, bloque 6 · Spec §1.5).
- Borrado periódico de intentos viejos en la tarea `limpieza` (RF-28 · Spec §1.7): otra RF, no pedida en el issue #18.
- Límite de intentos en `register`, `auth/forgot`, `auth/verify/resend` u otras rutas (RF-06 y RF-07 traen sus propios
  límites, bloque 4 · Spec §1.3).
- Cambiar el texto del 401 «El correo o la contraseña no coinciden», el del 429, ni los eventos de bitácora del login.
- Editar `capabase_core/src/api/handler.ts` o `app/api/[...path]/route.ts` de un nicho; el filtro declarativo de
  `Collection` (RF-02, bloque 1 · Spec §1.2); dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/intentos.ts` | crear | registrar fallo, consultar bloqueo y limpiar, sobre la colección `intentos` de un `Store` |
| `capabase_core/src/engine/capabase.ts` | modificar | quitar `loginAttempts`; `login` delega en `auth/intentos.ts` |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §2: el conteo vive en la colección `intentos` |
| `capabase_core/test/intentos.test.ts` | crear | pruebas de C1..C9 (las pruebas del núcleo van en `capabase_core/test/`, skill `reglas-proyecto`) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados: `ana@example.com`, contraseña `secreta123`, IP `203.0.113.7`; reloj controlado en la prueba):
- **C1** · Dado una cuenta `ana@example.com` / `secreta123` y 8 llamadas a `app.login("ana@example.com", "mala", "203.0.113.7")` (cada una rechazada con 401) · Cuando se llama `app.login("ana@example.com", "secreta123", "203.0.113.7")` · Entonces rechaza con `HttpError` status 429 y mensaje «Demasiados intentos. Espera unos minutos y vuelve a intentar.»
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C1 · 8 fallos bloquean aun con la contraseña buena»
- **C2** · Dado 1 fallo de `ana@example.com` desde `203.0.113.7` en t0 y 7 fallos más en t0+10 min · Cuando se llama con la contraseña buena en t0+20 min y luego en t0+25 min 1 s · Entonces la primera rechaza con 429 (el bloqueo cuenta 15 min desde el 8.º fallo y el intento rechazado no lo alarga) y la segunda devuelve `{ token, session }` con `session.user.email` = `ana@example.com`
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C2 · el bloqueo dura 15 minutos desde el octavo fallo»
- **C3** · Dado 7 fallos en t0 · Cuando hay 1 fallo en t0+15 min 1 s y después un ingreso con la contraseña buena en ese mismo instante · Entonces el ingreso devuelve sesión (los 7 fallos viejos no cuentan); y, en un caso aparte, con 7 fallos en t0 y 1 en t0+14 min, el ingreso con la contraseña buena en t0+14 min rechaza con 429
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C3 · solo cuentan los fallos de los últimos 15 minutos»
- **C4** · Dado 7 fallos de `ana@example.com` desde `203.0.113.7` · Cuando entra con la contraseña buena, falla 7 veces más y vuelve a entrar con la contraseña buena · Entonces ambos ingresos buenos devuelven sesión (el éxito dejó la clave sin fallos)
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C4 · un ingreso exitoso reinicia el conteo»
- **C5** · Dado 8 fallos de `ana@example.com` desde `203.0.113.7` y una segunda cuenta `beto@example.com` / `secreta123` · Cuando entra `ana@example.com` desde `198.51.100.9` y `beto@example.com` desde `203.0.113.7`, ambos con su contraseña buena · Entonces los dos devuelven sesión (la clave es correo + IP)
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C5 · la clave es correo más IP»
- **C6** · Dado 3 fallos de `ana@example.com` desde `203.0.113.7` · Cuando se lee `store.collection("intentos").find()` · Entonces hay exactamente 1 registro, su `id` cumple `/^[0-9a-f]{64}$/`, su campo `cuenta` vale 3 y `JSON.stringify` del registro no contiene `ana@example.com` ni `203.0.113.7`
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C6 · el registro guarda solo la huella de correo e IP»
- **C7** · Dado dos instancias `Capabase` A y B, cada una con su `new PostgresStore(db)` sobre el mismo `PGlite` `db`, y la cuenta `ana@example.com` creada desde A · Cuando hay 4 fallos desde A y 4 desde B (misma IP), uno tras otro · Entonces el ingreso con la contraseña buena rechaza con 429 tanto en A como en B
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C7 · el conteo se comparte entre dos servidores»
- **C8** · Dado el mismo par A y B de C7 · Cuando se lanzan a la vez (`Promise.all`) 4 fallos desde A y 4 desde B, con la misma IP · Entonces los 8 rechazan con 401 (ninguno con otro error) y el ingreso siguiente con la contraseña buena, en A, rechaza con 429 (no se pierde ningún fallo)
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C8 · fallos simultáneos en dos servidores no se pierden»
- **C9** · Dado `createHandlers(app)` con la cuenta `ana@example.com` y 8 `POST auth/login` con `{ email: "ana@example.com", password: "mala" }` y cabecera `x-forwarded-for: 203.0.113.7` (cada uno con status 401) · Cuando se envía el mismo `POST auth/login` con `password: "secreta123"` · Entonces el status es 429, el cuerpo JSON trae `error` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.» y la respuesta no trae cabecera `set-cookie`
  · **Verifica:** `capabase_core/test/intentos.test.ts` › «C9 · la API responde 429 con el mensaje actual»
- **C10** · Dado el cambio construido · Cuando se busca `loginAttempts` en `capabase_core/src/` · Entonces no hay coincidencias (hoy hay 5, en `capabase.ts:104,265,266,271,275`)
  · **Verifica:** `git grep -n "loginAttempts" -- capabase_core/src` sin salida (código de salida 1)
- **C11** · Dado el cambio construido · Cuando se lee `capabase_core/docs/PRIVACIDAD.md` · Entonces no contiene la frase «solo en memoria y por 15 minutos» (hoy en la línea 42) y nombra la colección con el texto «colección» seguido del nombre `intentos` entre comillas invertidas (hoy 0 apariciones)
  · **Verifica:** `git grep -n "solo en memoria y por 15 minutos" -- capabase_core/docs/PRIVACIDAD.md` sin salida, y `git grep -n "colección .intentos." -- capabase_core/docs/PRIVACIDAD.md` con al menos una línea (un `.md`: no se prueba con vitest)

## 6. Riesgos y supuestos
- **Riesgo de datos:** escritura nueva en la base de cada SaaS: registros en la colección global `intentos` (tabla
  `capabase_entities` en Postgres). No es irreversible ni toca datos de una empresa; no hay migración: al desplegar se
  pierde el conteo en memoria (una clave bloqueada queda libre una vez). Sin escrituras al orquestador ni correos.
- **Riesgo de seguridad:** el registro no guarda correo ni IP en claro (C6). Una falla al escribir en `intentos`
  propaga el error (500 genérico del handler); no se agrega un camino que deje entrar sin contar.
- **Nivel esperado: alto** por `capabase_core/src/engine/capabase.ts` y `capabase_core/src/auth/intentos.ts`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo). Nada lo baja; tocar
  `src/api/**` (fuera de alcance) agregaría otro motivo alto.
- **S1** · El bloqueo dura 15 minutos desde el 8.º fallo (no desde el primero, como hace hoy el `Map`): lo dice la letra
  de RF-05 («bloquean 15 minutos») y el campo `bloqueadoHasta` del diseño §3.
- **S2** · Un intento rechazado con 429 no suma ni alarga el bloqueo, y un éxito borra el conteo: así funciona hoy
  (`capabase.ts:266` corta antes de contar; `:275` borra) y el diseño §5 pide «mismos valores que hoy».
- **S3** · Cuentan como fallo el correo inexistente y la contraseña errada, igual que hoy (`capabase.ts:269`).
- **S4** · Los nombres de campo `cuenta`, `desde`, `bloqueadoHasta` salen del diseño §3 (no de la Spec); la prueba solo
  fija `cuenta` (C6).
- **S5** · `intentos` es colección **global**, no por empresa: la prueba de lista blanca de RF-03 (b) (bloque 1) cubre
  solo colecciones por empresa (Spec RF-03), así que abrirla con `store.collection` en `src/auth/intentos.ts` no la
  rompe. Ver P1.
- **S6** · El bloque 2 comparte `capabase.ts` (`login`) con RF-04, que crea la sesión en servidor al entrar: el conteo
  de RF-05 va antes de crear la sesión y no depende de ella. `PRIVACIDAD.md` §3 (tokens de sesión) lo toca RF-04, no
  esta spec.

## 7. Preguntas abiertas
- P1 · Si la spec de RF-03 (bloque 1, aún sin escribir) hace que la prueba de uso de colecciones cubra también las
  globales con una lista cerrada (diseño §3, último párrafo), ¿`src/auth/intentos.ts` entra en esa lista desde ese
  bloque? · **Bloquea:** no · **Se resuelve con:** la spec de RF-03 de esta tanda y Spec RF-03 (b)

## 8. Fuera de la Spec
- Nada: el issue pide RF-05 tal como está en la Spec §1.3.
