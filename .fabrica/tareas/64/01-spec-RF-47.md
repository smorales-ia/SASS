# Spec · tarea 64 · RF-47 · Límite por dirección IP (bloque 2 «límites por IP e inactividad»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 2 de 7)

## 1. Objetivo
Además del límite por correo + IP de RF-05, el núcleo limita por dirección IP sola: los ingresos fallidos con
cualquier correo, las cuentas nuevas y los pedidos de enlace para recuperar la contraseña. Afecta a quien usa
`POST auth/login`, `POST auth/register` y `POST auth/forgot` en todos los nichos; frena el ataque que reparte intentos
entre muchos correos desde una misma máquina.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-47** (fila de la tabla, sin ⚠ en el mapa): 30 ingresos fallidos en 15 minutos desde una IP, con
  cualquier correo, la bloquean 15 minutos; crear cuenta admite 5 por hora por IP; recuperar contraseña 10 por hora por
  IP; 429 con el mensaje de RF-05; se guarda en `intentos` con la IP resumida (SHA-256).
- Spec §1.3 · **RF-05**: colección `intentos`, mensaje literal «Demasiados intentos. Espera unos minutos y vuelve a
  intentar.», vale con varios servidores. RF-47 dice «Además de RF-05»: el límite por correo + IP sigue igual.
- Spec §1.3 · **RF-07**: `POST auth/forgot` «responde siempre» el mismo texto. RF-47 es posterior y nombra el 429 para
  recuperar contraseña: el límite por IP es la única excepción a esa respuesta fija (el límite de 3 por correo de RF-07
  sigue sin delatarse).
- Spec §1.7 · RF-28: la tarea `limpieza` borra los `intentos` viejos (solo para C12 y C14).
- Spec §1.1 · RN-06 (textos fijos): no hay texto nuevo.
- ADR-002 (lo común va al núcleo) · RO-106 (tres almacenes, mismo contrato) · RO-99 (lo que agrega no rompe pruebas
  viejas) · RO-118 (no aplica: no hay ruta nueva).
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
- Código medido (FA-48, 22-dic-2026):
  - `capabase_core/src/auth/intentos.ts`: clase `Intentos` (RF-05) con `comprobar`, `fallo`, `limpiar` y `borrarViejos`;
    clave `sha256(correo|ip)`, ventana y bloqueo fijos de 15 min desde el primer fallo; no hay nada por IP sola.
  - `capabase_core/src/engine/capabase.ts:421-439` (`login`): `comprobar` → `fallo` en 401 → `limpiar` al entrar.
  - `capabase_core/src/api/handler.ts:211-229`: `POST auth/login` y `POST auth/register` reciben `ip` (`ipCliente`,
    `x-real-ip` o el último `x-forwarded-for`); `POST auth/forgot` no la usa y llama `app.recuperacion.pedir(email)`.
  - `capabase_core/src/cuentas/recuperacion.ts:49-63` (`pedir`): sin IP.
  - `capabase_core/test/intentos.test.ts` (RF-05) y `capabase_core/test/tareas.test.ts` › «C23 · limpieza de tokens,
    sesiones e intentos» insertan registros de `intentos` sin campos nuevos.
  - `capabase_core/docs/PRIVACIDAD.md:52-57` (§2) describe `intentos` solo como huella de correo + IP.
  - Las pantallas Entrar, Crear cuenta y Olvidé mi contraseña ya muestran el `error` de la API con `mensajeDeError`
    (`capa_estructura_sass/src/comun/use-accion.ts:8`; `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C24 · error
    al pedir enlace»).
- Specs hermanas: ninguna de la tanda existe aún (`tanda.md`, «falta» en todas); Grep `→ #64` en `.fabrica/tareas/`: sin
  resultados.

## 3. Alcance
**SÍ**
- Ingreso por IP: 30 fallos (401) de `POST auth/login` desde una IP en 15 minutos, con cualquier correo, bloquean esa
  IP 15 minutos desde el fallo 30: todo ingreso desde ella responde 429 con el mensaje de RF-05, aun con la contraseña
  buena, y sin cookie.
- Crear cuenta por IP: `POST auth/register` admite 5 pedidos por hora por IP; el 6.º de la hora responde 429 con el
  mensaje de RF-05 y no crea empresa, persona ni sesión.
- Recuperar contraseña por IP: `POST auth/forgot` admite 10 pedidos por hora por IP; el 11.º responde 429 con el mensaje
  de RF-05 y no crea enlace.
- Los tres conteos viven en la colección `intentos`, con la IP resumida en SHA-256 (ni la IP ni el correo en claro), y
  se comparten entre servidores sobre la misma base.
- La tarea `limpieza` (RF-28) no borra un conteo por IP cuya ventana sigue vigente.
- `capabase_core/docs/PRIVACIDAD.md` §2 describe los conteos por IP.

**NO**
- Cambiar RF-05 (8 fallos por correo + IP, su mensaje, su reinicio al entrar) ni sus pruebas.
- El ingreso de operadores (`plataforma/operadores.ts`, RF-14): sigue con RF-05 y su lista de IP (S5).
- Aceptar invitación (`POST auth/invitation/:token/accept`), reenviar verificación y las demás rutas públicas (S4).
- Crear cuenta con Google (RF-50, bloque 3 de esta misma tanda #64 · Spec §1.11): hoy no existe; ver P1.
- Pantallas: Entrar, Crear cuenta y Olvidé mi contraseña ya muestran el error de la API; no se tocan
  `capa_estructura_sass/` ni `capabase_core/src/client.ts`.
- Rutas nuevas, cambios en `rutas.ts` o en `app/api/[...path]/route.ts`; dependencias nuevas.
- Refactor de `Intentos` más allá de lo que piden los tres límites; RO-106 (`MemoryStore.insert`) no se corrige aquí.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/intentos.ts` | modificar | conteos por IP sola (ingreso 30/15 min con bloqueo de 15 min; crear cuenta 5/h; recuperar 10/h) en `intentos`, con la IP en SHA-256; `borrarViejos` respeta la ventana de cada conteo |
| `capabase_core/src/engine/capabase.ts` | modificar | `login`: comprobar y sumar el conteo de ingreso por IP junto al de RF-05 |
| `capabase_core/src/api/handler.ts` | modificar | `POST auth/register` y `POST auth/forgot`: aplicar su límite por IP (`ip` de `ipCliente`) antes de crear nada |
| `capabase_core/src/cuentas/recuperacion.ts` | modificar | solo si el límite de recuperar se aplica dentro de `pedir` (recibe la IP) |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §2, párrafo de `intentos`: los tres conteos por IP y su huella SHA-256 |
| `capabase_core/test/intentos-ip.test.ts` | crear | pruebas de C1..C13 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (datos inventados: IP `203.0.113.7`, otra IP `198.51.100.9`, correos `@example.com`; reloj falso de
vitest con `T0 = 2026-12-01T12:00:00Z`; `M` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.»):
- **C1** · Dado una app con la cuenta `ana@example.com` / `secreta123` y 30 llamadas `app.login(<correo distinto en
  cada una, sin cuenta>, "mala", "203.0.113.7")` entre T0 y T0+10 min, todas 401 · Cuando se llama
  `app.login("ana@example.com", "secreta123", "203.0.113.7")` · Entonces rechaza con status 429 y mensaje `M`
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C1 · 30 fallos con correos distintos bloquean la IP»
- **C2** · Dado el mismo estado de C1 · Cuando se llama `app.login("ana@example.com", "secreta123", "198.51.100.9")` ·
  Entonces devuelve un `token` y `session.user.email` = `ana@example.com` (el bloqueo es solo de esa IP)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C2 · otra IP sigue entrando»
- **C3** · Dado 29 fallos desde `203.0.113.7` con correos distintos entre T0 y T0+10 min · Cuando se llama
  `app.login("ana@example.com", "secreta123", "203.0.113.7")` · Entonces devuelve un `token` (29 no bloquean)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C3 · 29 fallos no bloquean»
- **C4** · Dado 30 fallos desde `203.0.113.7`, el 30.º en T0+10 min · Cuando se llama `app.login("ana@example.com",
  "secreta123", "203.0.113.7")` en T0+24 min y otra vez en T0+25 min + 1 s · Entonces la primera rechaza con 429 y
  mensaje `M` y la segunda devuelve un `token` (el bloqueo dura 15 min desde el fallo 30)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C4 · el bloqueo por IP dura 15 minutos»
- **C5** · Dado 29 fallos desde `203.0.113.7` en T0 · Cuando en T0+15 min + 1 s hay 1 fallo más desde esa IP y luego
  `app.login("ana@example.com", "secreta123", "203.0.113.7")` · Entonces el ingreso devuelve un `token` (los fallos de
  una ventana vencida no cuentan)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C5 · solo cuentan los fallos de la ventana»
- **C6** · Dado 20 fallos desde `203.0.113.7` con correos distintos, luego un ingreso exitoso de `ana@example.com` desde
  esa IP y luego 10 fallos más desde ella, todo antes de T0+15 min · Cuando se llama `app.login("ana@example.com",
  "secreta123", "203.0.113.7")` · Entonces rechaza con 429 y mensaje `M` (un ingreso exitoso no reinicia el conteo por
  IP; S2)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C6 · entrar bien no borra el conteo por IP»
- **C7** · Dado `createHandlers(app)` y 5 llamadas `POST /api/auth/register` con cabecera `x-real-ip: 203.0.113.7` entre
  T0 y T0+5 min: 3 con correos nuevos (201) y 2 con `ana@example.com` ya registrado (409) · Cuando en T0+30 min llega la
  6.ª, con correo nuevo `nuevo6@example.com` y la misma IP · Entonces responde 429, `(await res.json()).error` = `M`, sin
  cabecera `set-cookie`, y la colección `users` no tiene `nuevo6@example.com`; la misma llamada con `x-real-ip:
  198.51.100.9` responde 201 (S3: todo pedido cuenta)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C7 · crear cuenta admite 5 por hora por IP»
- **C8** · Dado 5 `POST /api/auth/register` desde `203.0.113.7`, el primero en T0 · Cuando en T0+60 min + 1 s llega
  otro con correo nuevo desde esa IP · Entonces responde 201
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C8 · la hora de crear cuenta se renueva»
- **C9** · Dado `createHandlers(app)` y 10 llamadas `POST /api/auth/forgot { email: "nadie@example.com" }` con
  `x-real-ip: 203.0.113.7` entre T0 y T0+10 min, todas 200 con `mensaje` «Si el correo está registrado, te enviamos un
  enlace para crear una contraseña nueva.» · Cuando llega la 11.ª, con `{ email: "ana@example.com" }` y la misma IP ·
  Entonces responde 429 con `error` = `M`, y la colección `tokens` no tiene ningún registro `tipo: "recuperacion"` con
  `email: "ana@example.com"`; la misma llamada con `x-real-ip: 198.51.100.9` responde 200 y sí crea ese registro
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C9 · recuperar admite 10 por hora por IP»
- **C10** · Dado 10 `POST /api/auth/forgot` desde `203.0.113.7`, el primero en T0 · Cuando en T0+60 min + 1 s llega otro
  desde esa IP · Entonces responde 200 con el `mensaje` de RF-07
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C10 · la hora de recuperar se renueva»
- **C11** · Dado un `MemoryStore` tras 3 fallos de ingreso, 2 `POST auth/register` y 2 `POST auth/forgot` desde
  `203.0.113.7` con `ana@example.com` y `beto@example.com` · Cuando se leen todos los registros de
  `store.collection("intentos")` · Entonces cada `id` cumple `/^[0-9a-f]{64}$/` y `JSON.stringify` de la colección no
  contiene `203.0.113.7`, `ana@example.com` ni `beto@example.com`
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C11 · intentos guarda la IP solo como huella»
- **C12** · Dado 4 `POST /api/auth/register` desde `203.0.113.7` en T0 · Cuando se corre `new Intentos(store)
  .borrarViejos(new Date(T0 + 20 min))` sobre el mismo store y luego, en T0+21 min, llegan 2 `POST auth/register` más
  desde esa IP · Entonces el primero responde 201 y el segundo 429 con `error` = `M` (la limpieza no borró un conteo de
  ventana vigente)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C12 · la limpieza respeta la hora de crear cuenta»
- **C13** · Dado dos apps A y B sobre el mismo `PostgresStore` (PGlite) con la cuenta `ana@example.com` · Cuando hay 15
  fallos desde `203.0.113.7` en A y 15 en B, con correos distintos, y luego `A.login` y `B.login` de `ana@example.com`
  con `secreta123` desde esa IP · Entonces ambos rechazan con 429 y mensaje `M`
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C13 · el conteo por IP se comparte entre servidores»
- **C14** · Dado la rama terminada · Cuando se corre `git diff origin/dev...HEAD --stat -- capabase_core/test/intentos.test.ts capabase_core/test/tareas.test.ts ':(exclude).fabrica'`
  y luego `pnpm --filter @capabase/core exec vitest run test/intentos.test.ts test/tareas.test.ts` · Entonces el
  primero no imprime nada y el segundo termina con código 0 (RF-05 y la limpieza de RF-28 siguen igual; un comando y no
  un test nuevo porque mide que las pruebas viejas no cambiaron)
  · **Verifica:** los dos comandos y su salida.
- **C15** · Dado la rama terminada · Cuando se corren `grep -c -F '30 ingresos fallidos en 15 minutos' capabase_core/docs/PRIVACIDAD.md`,
  `grep -c -F '5 por hora' capabase_core/docs/PRIVACIDAD.md`, `grep -c -F '10 por hora' capabase_core/docs/PRIVACIDAD.md`
  y `grep -c -F 'SHA-256 de la dirección IP' capabase_core/docs/PRIVACIDAD.md` · Entonces cada uno imprime un número
  ≥ 1 (hoy los cuatro imprimen 0; es un `.md`, por eso un `grep` y no vitest)
  · **Verifica:** los cuatro comandos y su salida.

## 6. Riesgos y supuestos
- **Riesgo de datos:** solo escribe en la colección `intentos` (global, sin `orgId`), que ya existe; nada al orquestador
  ni a la base de producción. Nada irreversible: un conteo se vence solo.
- **Riesgo de seguridad:** un bloqueo por IP puede frenar a una oficina entera detrás de una misma IP (30 fallos en 15
  min, 5 cuentas o 10 enlaces por hora): es lo que pide RF-47. La IP sale de `ipCliente` (`x-real-ip` del borde de
  Railway): no se cambia cómo se obtiene.
- **Riesgo de pruebas (RO-99):** un límite nuevo puede romper una prueba vieja que cree más de 5 cuentas o pida más de 10
  enlaces por `createHandlers` sobre la misma app sin IP. El límite se aplica en las rutas de la API, no en
  `app.register()` llamado directo (lo usan muchas pruebas); si una prueba vieja de la API cae, el constructor lo avisa
  como pendiente en vez de reescribirla.
- **Nivel esperado: alto** — `capabase_core/src/auth/**`, `src/engine/**` y `src/api/**` son riesgo alto por la skill
  `reglas-proyecto` §Qué mira cada agente. Nada lo baja; lo subiría además tocar `package.json` (no se toca).
- **S1** · La ventana es fija desde el primer evento, como RF-05 hoy (`intentos.ts`, `fallo`): «30 en 15 minutos» y
  «5 / 10 por hora» se cuentan desde el primer evento de la ventana, y al vencer se empieza de cero · Fuente: RF-05 y su
  prueba `intentos.test.ts` › «C3 · solo cuentan los fallos de los últimos 15 minutos».
- **S2** · Un ingreso exitoso no borra el conteo por IP (solo el de correo + IP de RF-05): RF-47 cuenta «ingresos
  fallidos desde una IP, con cualquier correo»; si entrar bien lo reiniciara, una cuenta propia bastaría para saltarlo ·
  Fuente: Spec §1.11 RF-47 · `issue.md:16` (supuesto más simple).
- **S3** · En crear cuenta y recuperar contraseña cuenta todo pedido que llega a la ruta (también los que terminan en
  400 o 409), y uno rechazado con 429 no suma; con `CAPABASE_ALLOW_SIGNUP=false` sigue el 403 de hoy, sin contar ·
  Fuente: RF-47 («admite 5 por hora por IP») · `issue.md:16`.
- **S4** · «Crear cuenta» es `POST auth/register` y «recuperar contraseña» es `POST auth/forgot`; aceptar invitación no es
  crear cuenta (la crea un admin que invita, RF-08) · Fuente: Spec §1.3 RF-07 y RF-08.
- **S5** · El ingreso de operadores no entra: RF-47 amplía RF-05, que es de usuarios (§1.3), y la consola ya filtra por
  lista de IP (`operadores.ts:68`, `ipPermitida`) · Fuente: Spec §1.3 RF-05 y RF-14 · `issue.md:16`.
- **S6** · Una IP vacía (sin `x-real-ip` ni `x-forwarded-for`) cuenta como una IP más, sin excepción: en Railway el
  borde siempre la pone · Fuente: `capabase_core/src/api/handler.ts:58-71`.
- **S7** · El orden en el ingreso es: bloqueo por IP, luego bloqueo de RF-05, luego la contraseña; un 429 no suma a
  ningún conteo · Fuente: `intentos.ts:38` («no cuenta como intento»).

## 7. Preguntas abiertas
- P1 · ¿Crear cuenta con Google (RF-50) también suma al límite de 5 cuentas por hora por IP? · **Bloquea:** no (RF-50
  aún no existe; supuesto: sí suma, y lo fija la spec de RF-50 en el bloque 3 o INT-1 de esta tanda) · **Se resuelve
  con:** Spec §1.11 RF-47 y RF-50.

## 8. Fuera de la Spec
- Nada: el issue no pide para RF-47 nada fuera de la fila de la Spec.
