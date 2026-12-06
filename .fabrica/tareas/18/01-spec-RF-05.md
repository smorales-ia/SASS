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
