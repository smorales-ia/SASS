# Spec · bloque 2/7 · límites por IP e inactividad (tarea 64)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-47 · C1». -->

- **Bloque:** 2/7 · **RF:** RF-47, RF-52 · **Base:** no

---

<!-- 01-spec-RF-47.md -->
# Spec · tarea 64 · RF-47 · Límite por dirección IP (bloque 2 «límites por IP e inactividad»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 2 de 7)
- Reescrita con las «Respuestas» del issue (`issue.md:18-51`): aplica RF-47 · P1 (C16, S10) e INT-1 · P1 (C14).

## 1. Objetivo
Además del límite por correo + IP de RF-05, el núcleo limita por dirección IP sola los ingresos fallidos con cualquier
correo, las cuentas nuevas y los pedidos de enlace para recuperar la contraseña. Vale para quien usa Entrar, Crear cuenta
y Olvidé mi contraseña en todos los nichos y frena a quien reparte intentos entre muchos correos desde una misma máquina.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-47** (sin ⚠ en el mapa): 30 ingresos fallidos en 15 minutos desde una IP, con cualquier correo, la
  bloquean 15 minutos; crear cuenta admite 5 por hora por IP; recuperar contraseña, 10 por hora por IP; 429 con el
  mensaje de RF-05; se guarda en `intentos` con la IP resumida (SHA-256).
- Spec §1.3 · **RF-05**: colección `intentos`, mensaje literal «Demasiados intentos. Espera unos minutos y vuelve a
  intentar.», vale con varios servidores. RF-47 dice «Además de RF-05»: el límite por correo + IP sigue igual.
- Spec §1.3 · **RF-07**: `POST auth/forgot` «responde siempre» el mismo texto. RF-47 nombra el 429 para recuperar
  contraseña: el límite por IP es la única excepción a esa respuesta (el tope de 3 por correo de RF-07 sigue sin delatarse).
- Spec §1.11 · **RF-50**: «si no, pide el nombre de la empresa y crea la cuenta» (crear cuenta con Google).
- Spec §1.7 · RF-28: la tarea `limpieza` borra los `intentos` viejos (C12, C14).
- Spec §1.1 · RN-06 (textos fijos): no hay texto nuevo.
- ADR-002 (lo común va al núcleo) · RO-106 (tres almacenes, mismo contrato) · RO-99 (lo que agrega no rompe pruebas
  viejas: las que cuentan registros van en §4 o se respetan) · RO-118 (no aplica: no hay ruta nueva).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-47 · P1: «sí, crear cuenta con Google suma al mismo límite de 5 por hora por IP».
  - RF-50 · P3: «sí, igual que RF-47 · P1; lo une INT-1».
  - INT-1 · P1: RF-47 · C14 «se reescribe para medir por nombre los casos que protege, sin exigir un `git diff` vacío».
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
- Código medido (FA-48, 22-dic-2026; el bloque 2 no está construido):
  - `capabase_core/src/auth/intentos.ts`: clase `Intentos` (RF-05) con `comprobar`, `fallo`, `limpiar` y `borrarViejos`;
    clave `sha256(correo|ip)`, ventana y bloqueo fijos de 15 min desde el primer fallo; nada por IP sola.
  - `capabase_core/src/engine/capabase.ts:421-439` (`login`): `comprobar` → `fallo` en 401 → `limpiar` al entrar.
  - `capabase_core/src/api/handler.ts:211-229`: `POST auth/login` y `POST auth/register` reciben `ip` (`ipCliente`,
    `handler.ts:63-71`: `x-real-ip` o el último `x-forwarded-for`, `""` si no viene ninguna); `POST auth/forgot` no la usa
    y llama `app.recuperacion.pedir(email)` (`capabase_core/src/cuentas/recuperacion.ts:49-63`).
  - `capabase_core/test/intentos.test.ts:108-119` › «C6 · el registro guarda solo la huella de correo e IP» llama
    `app.login` directo 3 veces y exige **un solo** registro en `intentos` (`toHaveLength(1)`). Por eso el conteo por IP se
    suma en las rutas de la API y no dentro de `app.login` (S8): así ese caso sigue en verde sin tocar su archivo.
  - `capabase_core/test/tareas.test.ts:494-524` › «C23 · limpieza de tokens, sesiones e intentos» inserta registros de
    `intentos` sin campos nuevos y espera que `limpieza` borre los de ventana de 15 min vencida.
  - `capabase_core/docs/PRIVACIDAD.md:52-57` describe `intentos` solo como huella de correo + IP.
  - Entrar, Crear cuenta y Olvidé mi contraseña ya muestran el `error` de la API con `mensajeDeError`
    (`capa_estructura_sass/src/comun/use-accion.ts:8`).
- Specs hermanas (leídas, 22-dic-2026): `01-spec-INT-1.md` §3 SÍ («Crear cuenta con Google cuenta en los 5 por hora por
  IP de crear cuenta (C6)» y «`POST auth/google/cuenta` usa el conteo de crear cuenta por IP de RF-47») y su C6;
  `01-spec-RF-54.md` §3 SÍ (contacto cuenta «por la misma vía que los conteos de RF-47»); `01-spec-RF-55.md` §3 SÍ
  (`aceptaTerminos: true` en `auth/register` y `auth/login`, bloque 5); `01-spec-RF-51.md` §3 NO (deja RF-47 aquí, sin
  pedir nada más); `01-spec-RF-52.md` (mismo bloque, toca `handler.ts` en otras líneas). Grep `→ #64` en `.fabrica/tareas/`:
  `01-spec-RF-51.md:90` («Límite por IP de RF-47 (→ #64 RF-47 …)»), que está en el SÍ de esta spec.

## 3. Alcance
**SÍ**
- Ingreso por IP: 30 fallos (401) de `POST auth/login` desde una IP en 15 minutos, con cualquier correo, bloquean esa
  IP 15 minutos desde el fallo 30: todo ingreso desde ella responde 429 con el mensaje de RF-05, aun con la contraseña
  buena, y sin cookie.
- Crear cuenta por IP: `POST auth/register` admite 5 pedidos por hora por IP; el 6.º de la hora responde 429 con el
  mensaje de RF-05 y no crea empresa, persona ni sesión.
- El conteo de crear cuenta es uno solo por IP, expuesto como método público de `Intentos`
  (`pedidoPorIp("crear-cuenta", ip)`), para que el alta con Google sume al mismo cupo de 5 por hora
  (Respuesta RF-47 · P1). Recuperar usa el mismo método con `"recuperar"`.
- Recuperar contraseña por IP: `POST auth/forgot` admite 10 pedidos por hora por IP; el 11.º responde 429 con el mensaje
  de RF-05 y no crea enlace.
- Los tres conteos viven en la colección `intentos`, con la IP resumida en SHA-256 (ni la IP ni el correo en claro), y
  se comparten entre servidores sobre la misma base.
- La tarea `limpieza` (RF-28) no borra un conteo por IP cuya ventana sigue vigente y sigue borrando los registros de
  RF-05 como hoy.
- `capabase_core/docs/PRIVACIDAD.md` describe los conteos por IP.

**NO**
- Aplicar el conteo de crear cuenta a `POST auth/google/cuenta`: esa ruta nace en el bloque 3 y la une INT-1, que lo
  tiene en su SÍ y en su C6 (→ #64 INT-1, bloque 7 · Spec §1.11 RF-47 y RF-50 · Respuesta RF-50 · P3).
- Cambiar RF-05 (8 fallos por correo + IP, su mensaje, su reinicio al entrar) ni `capabase_core/test/intentos.test.ts`.
- Sumar el conteo por IP dentro de `app.login`, `app.register` o `recuperacion.pedir` llamados directo (S8).
- El ingreso de operadores (`plataforma/operadores.ts`, RF-14): sigue con RF-05 y su lista de IP (S5).
- Que un código errado del segundo factor sume al conteo de 30 ingresos (RF-51): ninguna fuente lo pide.
- Aceptar invitación (`POST auth/invitation/:token/accept`), reenviar verificación y las demás rutas públicas (S4).
- El límite de contacto (RF-54, bloque 5): lo agrega su spec sobre el mismo método.
- Pantallas: Entrar, Crear cuenta y Olvidé mi contraseña ya muestran el error de la API; no se tocan
  `capa_estructura_sass/` ni `capabase_core/src/client.ts`.
- `capabase_core/src/engine/capabase.ts`, `src/cuentas/recuperacion.ts`, `rutas.ts`, `app/api/[...path]/route.ts`;
  rutas nuevas; dependencias nuevas.
- Refactor de `Intentos` más allá de los tres límites; RO-106 (`MemoryStore.insert`) no se corrige aquí.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/intentos.ts` | modificar | conteos por IP sola: ingreso (30 en 15 min, bloqueo de 15 min), `pedidoPorIp("crear-cuenta" \| "recuperar", ip)` (5 y 10 por hora); IP en SHA-256; `borrarViejos` respeta la ventana de cada conteo |
| `capabase_core/src/api/handler.ts` | modificar | `POST auth/login`, `POST auth/register` y `POST auth/forgot`: aplicar su límite por IP (`ip` de `ipCliente`) antes de crear nada |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | párrafo de `intentos` (líneas 52-57): los tres conteos por IP y su huella SHA-256 |
| `capabase_core/test/intentos-ip.test.ts` | crear | pruebas de C1–C13 y C16 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos inventados: IP `203.0.113.7`, otra IP `198.51.100.9`, correos `@example.com`; reloj falso de
vitest con `T0 = 2026-12-01T12:00:00Z`; `M` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.». Sobre
`h = createHandlers(app)`, con la cuenta `ana@example.com` / `secreta123` creada con `app.register(...)` directo:
- `entrar(correo, clave, ip)` = `POST /api/auth/login` con cuerpo `{ email, password, aceptaTerminos: true }` y
  cabecera `x-real-ip: ip`;
- `alta(correo, ip)` = `POST /api/auth/register` con `{ orgName: "Empresa Prueba", name: "Persona Prueba", email,
  password: "secreta123", aceptaTerminos: true }` y `x-real-ip: ip`;
- `pedir(correo, ip)` = `POST /api/auth/forgot` con `{ email }` y `x-real-ip: ip`.

(`aceptaTerminos` lo ignora hoy el núcleo y lo exige RF-55 en el bloque 5: así los casos siguen valiendo después, S9.)

- **C1** · Dado 30 `entrar(<correo distinto en cada uno, sin cuenta>, "mala", "203.0.113.7")` entre T0 y T0+10 min,
  todas 401 · Cuando se llama `entrar("ana@example.com", "secreta123", "203.0.113.7")` · Entonces responde 429,
  `(await res.json()).error` = `M` y no trae cabecera `set-cookie`
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C1 · 30 fallos con correos distintos bloquean la IP»
- **C2** · Dado el mismo estado de C1 · Cuando se llama `entrar("ana@example.com", "secreta123", "198.51.100.9")` ·
  Entonces responde 200, trae `set-cookie` y `(await res.json()).user.email` = `ana@example.com` (el bloqueo es solo de
  esa IP)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C2 · otra IP sigue entrando»
- **C3** · Dado 29 fallos desde `203.0.113.7` con correos distintos entre T0 y T0+10 min · Cuando se llama
  `entrar("ana@example.com", "secreta123", "203.0.113.7")` · Entonces responde 200 (29 no bloquean)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C3 · 29 fallos no bloquean»
- **C4** · Dado 30 fallos desde `203.0.113.7`, el 30.º en T0+10 min · Cuando se llama `entrar("ana@example.com",
  "secreta123", "203.0.113.7")` en T0+24 min y otra vez en T0+25 min + 1 s · Entonces la primera responde 429 con
  `error` = `M` y la segunda responde 200 (el bloqueo dura 15 min desde el fallo 30)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C4 · el bloqueo por IP dura 15 minutos»
- **C5** · Dado 29 fallos desde `203.0.113.7` en T0 · Cuando en T0+15 min + 1 s hay 1 fallo más desde esa IP y luego
  `entrar("ana@example.com", "secreta123", "203.0.113.7")` · Entonces el ingreso responde 200 (los fallos de una ventana
  vencida no cuentan, S1)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C5 · solo cuentan los fallos de la ventana»
- **C6** · Dado 20 fallos desde `203.0.113.7` con correos distintos, luego un `entrar` exitoso de `ana@example.com` desde
  esa IP y luego 10 fallos más desde ella, todo antes de T0+15 min · Cuando se llama `entrar("ana@example.com",
  "secreta123", "203.0.113.7")` · Entonces responde 429 con `error` = `M` (entrar bien no reinicia el conteo por IP, S2)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C6 · entrar bien no borra el conteo por IP»
- **C7** · Dado 5 pedidos desde `203.0.113.7` entre T0 y T0+5 min: 3 `alta` con correos nuevos (201) y 2
  `alta("ana@example.com", …)` (409) · Cuando en T0+30 min llega `alta("nuevo6@example.com", "203.0.113.7")` · Entonces
  responde 429 con `error` = `M`, sin `set-cookie`, y `store.collection("users")` no tiene `nuevo6@example.com`; la misma
  llamada desde `198.51.100.9` responde 201 (todo pedido cuenta, S3)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C7 · crear cuenta admite 5 por hora por IP»
- **C8** · Dado 5 `alta` desde `203.0.113.7`, la primera en T0 · Cuando en T0+60 min + 1 s llega otra con correo nuevo
  desde esa IP · Entonces responde 201
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C8 · la hora de crear cuenta se renueva»
- **C9** · Dado 10 `pedir("nadie@example.com", "203.0.113.7")` entre T0 y T0+10 min, todas 200 con `mensaje` «Si el
  correo está registrado, te enviamos un enlace para crear una contraseña nueva.» · Cuando llega `pedir("ana@example.com",
  "203.0.113.7")` · Entonces responde 429 con `error` = `M`, y `store.collection("tokens")` no tiene ningún registro
  `tipo: "recuperacion"` con `email: "ana@example.com"`; la misma llamada desde `198.51.100.9` responde 200 y sí crea ese
  registro
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C9 · recuperar admite 10 por hora por IP»
- **C10** · Dado 10 `pedir` desde `203.0.113.7`, el primero en T0 · Cuando en T0+60 min + 1 s llega otro desde esa IP ·
  Entonces responde 200 con el `mensaje` de RF-07
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C10 · la hora de recuperar se renueva»
- **C11** · Dado un `MemoryStore` tras 3 `entrar` fallidos, 2 `alta` y 2 `pedir` desde `203.0.113.7` con
  `ana@example.com` y `beto@example.com` · Cuando se leen todos los registros de `store.collection("intentos")` ·
  Entonces cada `id` cumple `/^[0-9a-f]{64}$/` y `JSON.stringify` de la colección no contiene `203.0.113.7`,
  `ana@example.com` ni `beto@example.com`
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C11 · intentos guarda la IP solo como huella»
- **C12** · Dado 4 `alta` desde `203.0.113.7` en T0 · Cuando se corre `new Intentos(store).borrarViejos(new Date(T0 +
  20 min))` sobre el mismo store y luego, en T0+21 min, llegan 2 `alta` más desde esa IP · Entonces la primera responde
  201 y la segunda 429 con `error` = `M` (la limpieza no borró un conteo de ventana vigente)
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C12 · la limpieza respeta la hora de crear cuenta»
- **C13** · Dado dos apps A y B sobre el mismo `PostgresStore` (PGlite) con la cuenta `ana@example.com`, y
  `createHandlers` de cada una · Cuando hay 15 `entrar` fallidos desde `203.0.113.7` en A y 15 en B, con correos
  distintos, y luego `entrar("ana@example.com", "secreta123", "203.0.113.7")` en A y en B · Entonces ambos responden 429
  con `error` = `M`
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C13 · el conteo por IP se comparte entre servidores»
- **C14** · Dado la rama terminada · Cuando se corre `pnpm --filter @capabase/core exec vitest run test/intentos.test.ts test/tareas.test.ts`
  y luego estos 12 `grep -c -F` · Entonces el `vitest` termina con código 0 y cada `grep` imprime `1` (hoy los 12
  imprimen `1`). Mide por nombre los casos de RF-05 y de la limpieza de RF-28 que este cambio no debe romper, sin exigir
  un `git diff` vacío: `tareas.test.ts` lo cambian otros bloques de la tanda
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  - `grep -c -F 'it("C1 · 8 fallos bloquean aun con la contraseña buena"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C2 · el bloqueo dura 15 minutos desde el octavo fallo"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C3 · solo cuentan los fallos de los últimos 15 minutos"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C4 · un ingreso exitoso reinicia el conteo"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C5 · la clave es correo normalizado más IP"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C6 · el registro guarda solo la huella de correo e IP"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C7 · el conteo se comparte entre dos servidores"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C8 · fallos simultáneos en dos servidores no se pierden"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C9 · la API responde 429 con el mensaje actual"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("cambiar x-forwarded-for en cada intento con la misma x-real-ip no salta el bloqueo"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("sin x-real-ip, un valor inventado al principio de x-forwarded-for no cuenta"' capabase_core/test/intentos.test.ts`
  - `grep -c -F 'it("C23 · limpieza de tokens, sesiones e intentos"' capabase_core/test/tareas.test.ts`

  · **Verifica:** el comando `vitest`, los 12 `grep` y su salida (un comando y no un test nuevo: mide que las pruebas
  viejas siguen con su nombre y en verde).
- **C15** · Dado la rama terminada · Cuando se corren `grep -c -F '30 ingresos fallidos en 15 minutos' capabase_core/docs/PRIVACIDAD.md`,
  `grep -c -F '5 por hora' capabase_core/docs/PRIVACIDAD.md`, `grep -c -F '10 por hora' capabase_core/docs/PRIVACIDAD.md`
  y `grep -c -F 'SHA-256 de la dirección IP' capabase_core/docs/PRIVACIDAD.md` · Entonces cada uno imprime un número
  ≥ 1 (hoy los cuatro imprimen 0; es un `.md`, por eso un `grep` y no vitest)
  · **Verifica:** los cuatro comandos y su salida.
- **C16** · Dado 3 `alta` con correos nuevos desde `203.0.113.7` entre T0 y T0+5 min (201) y luego 2 llamadas
  `new Intentos(store).pedidoPorIp("crear-cuenta", "203.0.113.7")` sobre el mismo store, que resuelven sin error ·
  Cuando en T0+10 min llega `alta("nuevo6@example.com", "203.0.113.7")` y luego una 3.ª llamada a
  `pedidoPorIp("crear-cuenta", "203.0.113.7")` · Entonces el `alta` responde 429 con `error` = `M`, y la llamada rechaza
  con `status` 429 y `message` = `M` (una sola cuenta de 5 por hora para toda forma de crear cuenta; el alta con Google
  la usa al unirse en INT-1)
  · **Respuesta:** issue.md §Respuestas RF-47 · P1
  · **Verifica:** `capabase_core/test/intentos-ip.test.ts` › «C16 · crear cuenta comparte un solo cupo por IP»

## 6. Riesgos y supuestos
- **Riesgo de datos:** solo escribe en la colección `intentos` (global, sin `orgId`), que ya existe; nada al orquestador
  ni a la base de producción. Nada irreversible: un conteo se vence solo.
- **Riesgo de seguridad:** un bloqueo por IP puede frenar a una oficina entera detrás de una misma IP (30 fallos en 15
  min, 5 cuentas o 10 enlaces por hora): es lo que pide RF-47. La IP sale de `ipCliente` (`x-real-ip` del borde de
  Railway); no se cambia cómo se obtiene.
- **Riesgo de pruebas (RO-99):** un límite en las rutas puede romper una prueba vieja que cree más de 5 cuentas o pida más
  de 10 enlaces por la API sobre una misma app sin IP (todas cuentan como IP `""`). Medido el 22-dic-2026 con Grep: las
  que más altas hacen por la API en un mismo caso son 4 (`tareas.test.ts` › «C19 · la prueba vencida queda suspendida
  (fin_prueba)»); `app.register()` directo no cuenta (S8). Si aun así cae una, el constructor lo avisa como pendiente en
  vez de reescribirla (no está en §4).
- **Nivel esperado: alto** — `capabase_core/src/auth/**` y `src/api/**` son riesgo alto por la skill `reglas-proyecto`
  §Qué mira cada agente. Nada lo baja; lo subiría además tocar `package.json` (no se toca).
- **S1** · La ventana es fija desde el primer evento, como RF-05 hoy (`intentos.ts`, `fallo`): «30 en 15 minutos» y
  «5 / 10 por hora» se cuentan desde el primer evento de la ventana, y al vencer se empieza de cero · Fuente: RF-05 y
  `intentos.test.ts` › «C3 · solo cuentan los fallos de los últimos 15 minutos» · `issue.md:16`.
- **S2** · Un ingreso exitoso no borra el conteo por IP (solo el de correo + IP de RF-05): RF-47 cuenta «ingresos
  fallidos desde una IP, con cualquier correo»; si entrar bien lo reiniciara, una cuenta propia bastaría para saltarlo ·
  Fuente: Spec §1.11 RF-47 · `issue.md:16`.
- **S3** · En crear cuenta y recuperar contraseña cuenta todo pedido que llega a la ruta (también los que terminan en
  400 o 409); uno rechazado con 429 no suma; con `CAPABASE_ALLOW_SIGNUP=false` sigue el 403 de hoy, sin contar ·
  Fuente: RF-47 («admite 5 por hora por IP») · `issue.md:16`.
- **S4** · «Crear cuenta» es `POST auth/register` y el alta con Google (RF-50, Respuesta RF-47 · P1); «recuperar
  contraseña» es `POST auth/forgot`; aceptar invitación no es crear cuenta (la crea un admin que invita, RF-08) ·
  Fuente: Spec §1.3 RF-07 y RF-08 · `issue.md` §Respuestas.
- **S5** · El ingreso de operadores no entra: RF-47 amplía RF-05, que es de usuarios (§1.3), y la consola ya filtra por
  lista de IP (`operadores.ts:68`, `ipPermitida`) · Fuente: Spec §1.3 RF-05 y RF-14 · `issue.md:16`.
- **S6** · Una IP vacía (sin `x-real-ip` ni `x-forwarded-for`) cuenta como una IP más, sin excepción: en Railway el
  borde siempre la pone · Fuente: `capabase_core/src/api/handler.ts:63-71`.
- **S7** · El orden en el ingreso es: bloqueo por IP, luego bloqueo de RF-05, luego la contraseña; un 429 no suma a
  ningún conteo · Fuente: `intentos.ts:38` («no cuenta como intento»).
- **S8** · Los conteos por IP se aplican en las rutas de la API (`handler.ts`), no dentro de `app.login`, `app.register`
  ni `recuperacion.pedir`: toda entrada pública pasa por ellas, y `intentos.test.ts` › «C6» exige un solo registro tras
  3 `app.login` directos · Fuente: `capabase_core/test/intentos.test.ts:108-119` · RO-99.
- **S9** · Los cuerpos de prueba llevan `aceptaTerminos: true` para que C1–C16 sigan en verde cuando el bloque 5 exija
  aceptar términos al crear cuenta y al entrar · Fuente: `01-spec-RF-55.md` §3 SÍ · RO-99.
- **S10** · El nombre `pedidoPorIp(tipo, ip)` es el contrato que reutilizan INT-1 (alta con Google) y RF-54 (contacto,
  que agrega su tipo) · Fuente: Respuesta RF-47 · P1 y RF-50 · P3 · `01-spec-INT-1.md` §3 · `01-spec-RF-54.md` §3.

## 7. Preguntas abiertas
- Ninguna. La única (P1, Google en el límite de crear cuenta) la respondió el responsable: está en C16 y S4.

## 8. Fuera de la Spec
- Nada: el issue no pide para RF-47 nada fuera de la fila de la Spec.

---

<!-- 01-spec-RF-52.md -->
# Spec · tarea 64 · RF-52 · Cierre por inactividad (bloque 2 «límites por IP e inactividad»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 2 de 7)
- **Vuelta con respuestas** (DF-047): rehecha entera con la sección «Respuestas» del issue (22-dic-2026). Ninguna
  respuesta es de RF-52. Tres tocan lo mismo y se aplican aquí (§2, línea «Respuestas»).

## 1. Objetivo
Cada empresa elige en Configuración › Seguridad cuánto tiempo sin uso cierra una sesión: 30 minutos, 1 hora, 8 horas
(por omisión) o nunca. El núcleo cierra la sesión que pasó ese plazo sin uso. Quien vuelve ve «Tu sesión se cerró por
inactividad.» en Entrar y, después de entrar, vuelve a la pantalla donde estaba. Afecta a todas las personas de una
empresa del nicho jurídico: una sesión olvidada en un equipo deja de servir.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-52** (fila de la tabla, sin ⚠ en el mapa): plazos 30 minutos, 1 hora, 8 horas (por omisión) o
  nunca. Lo elige la empresa en Seguridad. Texto literal «Tu sesión se cerró por inactividad.». Tras entrar, se vuelve a
  la pantalla donde estaba la persona.
- Spec §1.3 · **RF-04**: la colección `sesiones` guarda el «último uso cada 5 min como mucho», y las sesiones de usuario
  duran 14 días. De ahí sale la tolerancia de S2.
- Spec §1.9 · **RF-38**: Seguridad muestra las sesiones activas y permite cerrar una o cerrar las demás. Esta tarea agrega
  una tarjeta a esa pantalla. En Empresa solo un admin edita (RF-19).
- Spec §1.4 · RF-17 (sesión de soporte de 30 minutos fijos) y §1.5 · RF-14 (operadores: otra cookie y 8 h), para S4.
- Spec §1.1 · RN-06 (textos fijos en español sobrio, sin exclamaciones).
- Respuesta RF-35 · P1 de #27: `/entrar?volver=<ruta>` y, tras entrar, vuelta a esa ruta si es del mismo sitio
  (`capa_estructura_sass/src/comun/volver.ts`, `destinoTrasEntrar`).
- ADR-002 (lo común va al núcleo) · ADR-050 (cierre del producto jurídico) · RO-118 (no hay ruta nueva: se usa
  `PATCH settings`, que ya exige sesión y rol admin) · RO-106 (`settings` y `sesiones` son JSON en los tres almacenes, sin
  migración) · RO-99 (lo que se agrega no rompe pruebas viejas).
- Issue #64, Notas: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» y «Páginas y
  formularios nuevos con los componentes de `@capabase/estructura` y a 375 px sin desborde».
- **Respuestas** (issue §Respuestas). Ninguna es de RF-52 y ningún supuesto de esta spec cambia. Estas tres tocan lo mismo:
  - RF-50 · P6: al enlazar Google a una cuenta sin confirmar se cierran todas las sesiones anteriores de esa persona, que
    después «responden 401». Ese cierre no es por inactividad. C19 fija que un cierre por otra causa conserva el 401
    genérico sin `code` aunque después pase el plazo, y que solo el cierre por inactividad lleva `sesion_inactiva`.
  - RF-51 · P2: Seguridad suma, en el bloque 3, desactivar el propio segundo factor y generar códigos de respaldo
    nuevos. Esos archivos de Seguridad son los mismos que toca esta spec (§6, «Archivos compartidos»), y la tarjeta de
    inactividad no cambia por eso.
  - RF-55 · P3: el orden al entrar es credenciales, términos, segundo factor y sesión. INT-1 une la vuelta de RF-52
    (C12, C13) con ese orden. Aquí, Entrar con `motivo` solo agrega el aviso y conserva `volver`.
- Código medido otra vez (FA-48, 22-dic-2026, sin cambios desde la primera spec). Nada de RF-52 existe:
  - `capabase_core/src/auth/sesiones.ts:102-113` (`validar`): rechaza un registro solo si no existe, está revocado o
    está vencido (`expira`). Escribe `ultimoUso` si pasaron 5 min o más (`ULTIMO_USO_MS`, línea 13). No mira la
    inactividad. `listar` (`:116-122`) filtra solo por `vigente`.
  - `capabase_core/src/engine/capabase.ts:124` `DEFAULT_SETTINGS` no trae plazo de inactividad. `:139` es `SETTING_LABELS`.
    `:611` es `updateSettings`: solo admin, mezcla el parche sin validar valores y anota «ajustes cambiados» con
    `etiqueta: antes → después` en la bitácora (`:624`).
  - `capabase_core/src/types.ts`: `OrgSettings` y `RegistroSesion` sin campos de inactividad.
  - `capabase_core/src/api/handler.ts:534`: toda ruta con sesión, sin una sesión válida, responde 401 «Tu sesión terminó.
    Vuelve a entrar.». `:547` serializa `{ error, code }` (sin `code`, el cuerpo es solo `{ "error": … }`). `:295-296`
    son `DELETE auth/sessions/:id` y `POST auth/sessions/close-others`.
  - `capabase_core/src/client.ts:88-89`: un 401 emite `capabase:unauthorized` sin detalle y nunca en rutas `/auth/*`
    (tampoco en `GET auth/me`).
  - `capausuario_nicho_juridico/components/session-provider.tsx:43-45` y `:56-59`: un 401 lleva a `/` (el evento,
    además, muestra el aviso «Tu sesión terminó. Vuelve a entrar.»), sin ruta de vuelta.
  - `capausuario_nicho_juridico/middleware.ts`: solo mira si la cookie existe. Tras un cierre por inactividad la cookie
    sigue (14 días), así que la pantalla carga y el 401 llega por la API.
  - `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx` y `componentes/configuracion/seccion-seguridad.tsx`:
    solo «Sesiones activas» (casos RF-38 C23 a C25 en `pagina-seguridad.test.tsx`).
  - `capa_estructura_sass/src/rutas/entrar.tsx` y `acceso/paginas.tsx` (`PaginaEntrar`): leen solo `volver`.
- Specs hermanas: `01-spec-RF-47.md` (mismo bloque) toca `intentos.ts`, `capabase.ts` (`login`) y `handler.ts`
  (`auth/register`, `auth/forgot`), no las partes de esta spec. Grep `→ #64`: solo `01-spec-RF-51.md` §3 NO deja algo a
  esta («Elegir el tiempo de inactividad en Seguridad (→ #64 RF-52…)»), y está en el SÍ. INT-1 cita RF-52 · C2, C4, C5,
  C12, C13, C15 y C18: esos números se conservan.

## 3. Alcance
**SÍ**
- Ajuste de empresa `settings.inactividadMinutos` con los valores `30`, `60`, `480` u `0` (nunca). Una empresa nueva nace
  con `480`, y una sin la clave se trata como `480`.
- `PATCH settings` acepta solo esos cuatro valores numéricos. Cualquier otro responde 400 sin cambiar nada. Solo un admin
  lo cambia (como hoy), y el cambio queda en la bitácora como «cierre por inactividad: <antes> → <después>».
- El núcleo cierra una sesión de usuario cuando, según `ultimoUso`, lleva el plazo de su empresa sin uso (con la
  tolerancia de S2). Desde esa petición, ese token responde 401 con `error` «Tu sesión se cerró por inactividad.» y
  `code` `"sesion_inactiva"`, también en las peticiones siguientes. El registro queda revocado y no revive si la empresa
  cambia el plazo después.
- Una sesión cerrada por otra causa (salir, cerrar desde Seguridad, cerrar las demás o cualquier otro cierre del núcleo)
  sigue respondiendo 401 «Tu sesión terminó. Vuelve a entrar.» sin `code`, aunque después pase el plazo.
- `GET auth/sessions` no lista una sesión que ya pasó el plazo sin uso.
- El SDK emite `capabase:unauthorized` con `detail.code`, y lo emite para un 401 `sesion_inactiva` en cualquier ruta,
  también en `/auth/me`.
- Ayudante `entradaPorInactividad(code, rutaActual)` en `@capabase/estructura`, que arma
  `/entrar?volver=<ruta>&motivo=inactividad`. El proveedor de sesión del nicho jurídico lo usa ante ese 401, tanto en la
  carga como en el evento.
- `/entrar?motivo=inactividad` muestra «Tu sesión se cerró por inactividad.» sobre el formulario. Tras entrar se vuelve
  a `volver` (comportamiento actual de `destinoTrasEntrar`).
- Seguridad muestra la tarjeta «Cierre por inactividad» con el plazo actual. Un admin lo cambia y lo guarda con Regla D.
  Un editor o un lector lo ve sin poder cambiarlo.
- `capabase_core/docs/CONTRATO-UI.md` §2, línea «401», describe `detail.code` y `sesion_inactiva`.

**NO**
- Las pantallas y el proveedor de sesión del nicho genérico (`capausuario_nicho_generico/**`): el núcleo aplica el cierre
  igual, pero el aviso y la vuelta solo van al jurídico (S8).
- `capausuario_nicho_juridico/middleware.ts` y su `matcher` (riesgo alto; no hace falta, S7).
- El destino `/` y el aviso «Tu sesión terminó. Vuelve a entrar.» de los demás 401 en el proveedor de sesión.
- Validar los demás campos de `PATCH settings` (`language`, `retentionDays`…).
- Un aviso o una cuenta regresiva antes del cierre, o un cierre desde el navegador sin pedirlo a la API: la Spec no lo pide.
- Sesiones de operadores (`/plataforma`, RF-14) y sesiones de soporte (RF-17) (S4).
- El segundo factor en Seguridad y en Entrar, con lo que suma RF-51 · P2 (desactivar el propio factor, códigos de respaldo
  nuevos) (→ #64 RF-51, bloque 3 · Spec §1.11 RF-51).
- «Continuar con Google» en Entrar y el cierre de sesiones al enlazar Google de RF-50 · P6 (→ #64 RF-50, bloque 3 ·
  Spec §1.11 RF-50).
- El paso de términos al entrar (→ #64 RF-55, bloque 5 · Spec §1.12 RF-55) y su orden junto a la vuelta por
  inactividad (→ #64 INT-1, bloque 7 · RF-55 · P3).
- El límite por IP (→ #64 RF-47, mismo bloque · Spec §1.11 RF-47).
- Cambiar los 14 días de RF-04, la escritura de `ultimoUso` cada 5 min o la cookie.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OrgSettings.inactividadMinutos` (opcional en lo guardado) y, si hace falta, la marca del motivo de cierre en `RegistroSesion` |
| `capabase_core/src/auth/sesiones.ts` | modificar | `validar` y `listar` aplican el plazo (S2) y distinguen el cierre por inactividad; el registro queda revocado |
| `capabase_core/src/engine/capabase.ts` | modificar | `DEFAULT_SETTINGS` con `480`, etiqueta «cierre por inactividad», validación en `updateSettings`, plazo de la empresa hacia `sesiones` |
| `capabase_core/src/api/handler.ts` | modificar | 401 con `code: "sesion_inactiva"` y el texto de RF-52 cuando el cierre es por inactividad |
| `capabase_core/src/client.ts` | modificar | `capabase:unauthorized` con `detail.code`; se emite también en `/auth/*` para `sesion_inactiva` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | §2, línea «401»: `detail.code` y `sesion_inactiva` |
| `capabase_core/test/inactividad.test.ts` | crear | casos C1 a C9 y C19 |
| `capabase_core/test/client-inactividad.test.ts` | crear | caso C10 |
| `capa_estructura_sass/src/comun/volver.ts` | modificar | `entradaPorInactividad(code, rutaActual)` |
| `capa_estructura_sass/src/comun/volver.test.ts` | modificar | caso C11 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exporta `entradaPorInactividad` (el nicho ya importa `@capabase/estructura/marco`) |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | pasa `motivo` (solo si es un texto) a `PaginaEntrar` |
| `capa_estructura_sass/src/acceso/rutas.test.tsx` | modificar | caso C12 |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `PaginaEntrar` muestra el texto de RF-52 con `motivo === "inactividad"` |
| `capa_estructura_sass/src/acceso/paginas.test.tsx` | modificar | caso C13 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx` | modificar | tarjeta «Cierre por inactividad» (componente por props) |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx` | modificar | carga el rol y el plazo (`api.me()`) y guarda con `api.updateSettings` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` | modificar | casos C15 a C18 (los de RF-38, C23 a C25, siguen) |
| `capausuario_nicho_juridico/components/session-provider.tsx` | modificar | ante un 401 `sesion_inactiva` (carga y evento) va a `entradaPorInactividad(...)` sin el aviso genérico |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Los tests del núcleo usan `MemoryStore`, `createHandlers` y el reloj
simulado (`vi.setSystemTime`), sin red. T es una hora fija inventada. «Entra en T» significa `POST auth/login` a la hora T,
usando después la cookie que devuelve. Personas y empresas inventadas («Empresa Prueba», `admin@prueba.test`,
`editor@prueba.test`). En C5 a C9 y C19, quien entra es la admin de su empresa. En los archivos de prueba que ya traen
casos con el mismo número (`volver.test.ts`, `rutas.test.tsx`, `paginas.test.tsx`), los casos de esta spec van dentro de
`describe("RF-52 · cierre por inactividad")` y no renombran ni quitan los casos que ya existen (RO-99).
- **C1** · Dado una empresa recién creada con `POST auth/register` · Cuando su admin llama `GET settings` · Entonces
  responde 200 con `settings.inactividadMinutos === 480`
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C1 · ocho horas por omisión»
- **C2** · Dado la empresa de C1 con su admin con sesión · Cuando el admin llama `PATCH settings` con
  `{ "inactividadMinutos": 30 }` · Entonces responde 200 con `settings.inactividadMinutos === 30`, un `GET settings`
  posterior devuelve `30` y `GET audit` trae un evento con `action` «ajustes cambiados» cuyo `detail` contiene
  «cierre por inactividad: 480 → 30». Con `60` y con `0`, también responde 200 y el valor guardado es ese
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C2 · el admin elige el plazo»
- **C3** · Dado la empresa de C1 con `480` · Cuando el admin llama `PATCH settings` con `{ "inactividadMinutos": 45 }`,
  luego con `"30"` (texto) y luego con `-1` · Entonces cada uno responde 400 con `error` «Plazo de inactividad no
  válido», `GET settings` sigue en `480` y `GET audit` no suma ningún evento «ajustes cambiados»
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C3 · plazo no válido»
- **C4** · Dado la empresa de C1 con `480` y una persona con rol `editor` con sesión · Cuando el editor llama
  `PATCH settings` con `{ "inactividadMinutos": 30 }` · Entonces responde 403 con `error` «Tu rol no permite esta
  acción» y `GET settings` sigue en `480`
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C4 · solo el admin cambia el plazo»
- **C5** · Dado una empresa con `inactividadMinutos` = 30 y una persona que entra en T y no vuelve a usar la sesión ·
  Cuando llama `GET auth/me` en T + 34 min · Entonces responde 200. Y dado otra sesión de la misma persona que entra
  en T, cuando llama `GET auth/me` en T + 36 min, entonces responde 401 con el cuerpo exacto
  `{ "error": "Tu sesión se cerró por inactividad.", "code": "sesion_inactiva" }`. Lo mismo para `60` (T + 64 min → 200;
  T + 66 min → 401 `sesion_inactiva`), para `480` (T + 484 min → 200; T + 486 min → 401 `sesion_inactiva`) y para una
  empresa cuyo `settings` no tiene la clave (T + 484 min → 200; T + 486 min → 401 `sesion_inactiva`)
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C5 · cierre según el plazo de la empresa»
- **C6** · Dado una empresa con `inactividadMinutos` = 0 y una persona que entra en T y no vuelve a usar la sesión ·
  Cuando llama `GET auth/me` en T + 13 días · Entonces responde 200. Y en T + 15 días responde 401 con `error` «Tu
  sesión terminó. Vuelve a entrar.» y sin `code` `"sesion_inactiva"` (vence por los 14 días de RF-04)
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C6 · nunca»
- **C7** · Dado una empresa con `30` y una persona que entra en T · Cuando llama `GET auth/me` en T + 20 min (200),
  luego en T + 50 min y luego en T + 86 min · Entonces la de T + 50 min responde 200 (30 min después del último uso) y
  la de T + 86 min responde 401 `sesion_inactiva` (36 min después del último uso)
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C7 · el plazo se cuenta desde el último uso»
- **C8** · Dado una empresa con `30`, su admin con una sesión que entra en T y queda cerrada por inactividad (401
  `sesion_inactiva` en T + 36 min) y una segunda sesión de la misma admin abierta en T + 36 min · Cuando la admin,
  desde la segunda sesión, cambia el plazo a `0` y después se llama `GET auth/me` con el token cerrado · Entonces
  responde otra vez 401 con `code` `"sesion_inactiva"`. El registro de `sesiones` de ese token tiene `revocada`
  distinto de `null`, y `GET auth/sessions` desde la segunda sesión no lo lista
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C8 · un cierre por inactividad no se revierte»
- **C9** · Dado una empresa con `30` y una persona con dos sesiones, A y B, que entran en T, donde A llama
  `GET auth/me` en T + 20 min y B no hace ninguna petición · Cuando A llama `GET auth/sessions` en T + 40 min ·
  Entonces la respuesta trae solo la sesión A (con `actual: true`): B lleva 40 min sin uso y no aparece
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C9 · la lista no muestra sesiones inactivas»
- **C10** · Dado `fetch` simulado y un `window` simulado con un escucha de `capabase:unauthorized` · Cuando `api.me()`
  recibe 401 `{ "error": "Tu sesión se cerró por inactividad.", "code": "sesion_inactiva" }` · Entonces lanza
  `ApiError` con `status` 401, ese `message` y `code` `"sesion_inactiva"`, y el evento se emite una vez con
  `detail.code === "sesion_inactiva"`. Con `api.account()` y 401 `{ "error": "Tu sesión terminó. Vuelve a entrar." }`, el
  evento se emite con `detail.code` `undefined`. Con `api.login(...)` y 401 sin `code`, no se emite
  · **Verifica:** `capabase_core/test/client-inactividad.test.ts` › «C10 · el evento lleva el código»
- **C11** · Dado `entradaPorInactividad` · Cuando se llama con `("sesion_inactiva", "/operaciones/abc?paso=2")` ·
  Entonces devuelve `"/entrar?volver=%2Foperaciones%2Fabc%3Fpaso%3D2&motivo=inactividad"`. Con
  `("sesion_inactiva", "//otro.ejemplo/x")` devuelve `"/entrar?motivo=inactividad"`. Con `(undefined, "/avisos")` y con
  `("otro", "/avisos")` devuelve `null`. El caso «C14 · solo vuelve a rutas del mismo sitio» del archivo sigue en verde
  · **Verifica:** `capa_estructura_sass/src/comun/volver.test.ts` › «C11 · entrada por inactividad»
- **C12** · Dado la ruta `Entrar` de `@capabase/estructura/rutas/entrar` · Cuando recibe `searchParams`
  `{ volver: "/operaciones/abc", motivo: "inactividad" }` · Entonces devuelve `PaginaEntrar` con
  `props.motivo === "inactividad"` y `props.volver === "/operaciones/abc"`. Con `motivo: ["a", "b"]`, `props.motivo` es
  `undefined`
  · **Verifica:** `capa_estructura_sass/src/acceso/rutas.test.tsx` › «C12 · entrar recibe el motivo»
- **C13** · Dado `PaginaEntrar` con `motivo="inactividad"`, `volver="/operaciones/abc"` y `api.login` simulado que
  resuelve con una sesión · Cuando se monta y se entra con correo y contraseña · Entonces antes del formulario se ve el
  texto «Tu sesión se cerró por inactividad.» en un elemento `role="status"`, y al entrar `router.replace` se llama con
  `"/operaciones/abc"`. Sin `motivo`, o con `motivo="otro"`, ese texto no está en la página
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C13 · aviso de cierre por inactividad»
- **C14** · Dado el proveedor de sesión del nicho jurídico · Cuando se buscan sus usos del ayudante y se compila el
  nicho · Entonces `grep -c "entradaPorInactividad" capausuario_nicho_juridico/components/session-provider.tsx`
  imprime un número mayor o igual a 3 (importación, el 401 de la carga y el escucha del evento; hoy imprime 0) y
  `pnpm --filter capausuario_nicho_juridico typecheck` termina con código 0. El nicho no tiene `jsdom` ni Testing
  Library, y la única dependencia nueva que permite el issue es la de Sentry. Por eso se verifica con grep y typecheck,
  y la lógica se prueba en C11
  · **Verifica:** los dos comandos citados, desde la raíz del repo
- **C15** · Dado `PaginaSeguridad` con `api.me()` simulado (rol `admin`, `org.settings` sin `inactividadMinutos`) ·
  Cuando se monta · Entonces se ve la tarjeta titulada «Cierre por inactividad» con un control etiquetado «Cerrar una
  sesión sin uso después de» que muestra «8 horas». Al abrirlo ofrece exactamente «30 minutos», «1 hora», «8 horas» y
  «Nunca», en ese orden, y el botón «Guardar» de la tarjeta está deshabilitado mientras el valor no cambie. La tarjeta
  «Sesiones activas» sigue en la página
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C15 · plazo actual»
- **C16** · Dado C15 y `api.updateSettings` simulado con una promesa que se resuelve a mano · Cuando el admin elige
  «30 minutos» y hace clic en «Guardar» · Entonces `api.updateSettings` se llama una vez con
  `{ inactividadMinutos: 30 }`. Mientras la promesa está pendiente, el botón dice «Guardando…» y está deshabilitado. Al
  resolverse, `toast.success` se llama con «Cierre por inactividad guardado», el control muestra «30 minutos» y
  «Guardar» vuelve a estar deshabilitado
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C16 · guardar el plazo»
- **C17** · Dado C15 y `api.updateSettings` que rechaza con `ApiError(400, "Plazo de inactividad no válido")` ·
  Cuando el admin elige «1 hora» y hace clic en «Guardar» · Entonces dentro de la tarjeta aparece un `role="alert"` con
  «Plazo de inactividad no válido», el botón vuelve a «Guardar» habilitado y el control sigue en «1 hora». Con
  `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`, la alerta muestra ese texto
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C17 · error al guardar el plazo»
- **C18** · Dado `PaginaSeguridad` con `api.me()` de rol `lector` y `org.settings.inactividadMinutos` = 60 · Cuando se
  monta · Entonces el control muestra «1 hora» y está deshabilitado, la tarjeta «Cierre por inactividad» no tiene botón
  «Guardar» y `api.updateSettings` no se llama. Lo mismo con rol `editor`
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C18 · sin admin solo se ve»
- **C19** · Dado una empresa con `30` y una persona con dos sesiones, A y B, que entran en T · Cuando A llama
  `POST auth/sessions/close-others` en T + 10 min (200) y después se llama `GET auth/me` con el token de B en T + 11 min y
  otra vez en T + 40 min · Entonces las dos responden 401 con el cuerpo exacto
  `{ "error": "Tu sesión terminó. Vuelve a entrar." }`, sin `code`: un cierre que no fue por inactividad no se informa
  como tal aunque después pase el plazo. Y con `POST auth/logout` de A en T + 12 min, `GET auth/me` con el token de A en
  T + 40 min responde ese mismo cuerpo
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C19 · otro cierre conserva el 401 genérico»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base en dos lugares. Marca `revocada` en `sesiones` al cerrar por inactividad, y eso
  no se deshace (la persona entra de nuevo). Agrega `settings.inactividadMinutos` en `orgs` cuando un admin guarda. No hay
  migración: las empresas existentes quedan en 8 horas. Al desplegar, toda sesión de `dev` sin uso por más de 8 h 05 min se
  cierra en su próxima petición, y es lo esperado. Sin orquestador ni correos.
- **Riesgo de seguridad:** el cierre lo decide el servidor (el navegador no puede alargarlo). El parámetro `motivo` de
  `/entrar` solo cambia un texto fijo. La vuelta pasa por `destinoTrasEntrar`, que ya rechaza destinos fuera del sitio.
  C19 impide que `sesion_inactiva` disfrace otro cierre (salir, cerrar las demás o el cierre al enlazar Google de
  RF-50 · P6).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/auth/sesiones.ts` (`src/auth/**`),
  `capabase_core/src/api/handler.ts` (`src/api/**`) y `capabase_core/src/engine/capabase.ts` (`src/engine/**`), los
  tres de riesgo alto por la skill `reglas-proyecto`, y la tanda ya es alta. Nada aquí lo baja. No toca `middleware.ts`,
  `next.config.ts`, `package.json` ni el lockfile.
- **Archivos compartidos con bloques posteriores:** `seccion-seguridad.tsx`, `pagina-seguridad.tsx` y su test (RF-51,
  bloque 3, también con lo que suma RF-51 · P2), y `paginas.tsx`, `paginas.test.tsx` y `entrar.tsx` (RF-50 y RF-51, bloque 3;
  RF-55, bloque 5). Este bloque va antes. Los que vienen después parten de esta tarjeta y de la prop `motivo`, y los casos
  C13, C15 a C18 deben seguir en verde (RO-99). Lo une INT-1 (C7 y C14 de su spec).
- **A 375 px:** la tarjeta usa `TarjetaSeccion`, `Select` y `BotonAccion` del paquete, como Empresa (`w-full sm:w-auto`
  en el botón). La revisa el revisor de UI, porque jsdom no mide ancho.
- **S1** · Solo un admin cambia el plazo. RF-52 dice «cada empresa elige» sin nombrar un rol. `PATCH settings` ya exige
  admin (`capabase.ts:611`), igual que Empresa en RF-38 y RF-19.
- **S2** · Tolerancia: RF-04 escribe `ultimoUso` como mucho cada 5 min, así que el último uso real puede ser hasta 5 min
  posterior al guardado. La sesión se cierra cuando `ahora − ultimoUso` llega al plazo + 5 min. Nunca cierra antes del
  plazo y puede cerrar hasta 5 min después. C5 y C7 lo fijan con 34 y 36 min, sin depender de cómo se implemente.
- **S3** · «Nunca» (`0`) quita el cierre por inactividad, y la sesión sigue venciendo a los 14 días de RF-04 (C6).
- **S4** · Quedan fuera las sesiones de soporte (RF-17: 30 minutos fijos que no se renuevan) y las de operadores (RF-14:
  otra cookie y 8 h). RF-52 habla de la sesión que la empresa configura para sus personas.
- **S5** · El plazo se guarda en minutos (`30`, `60`, `480`, `0`) en `settings.inactividadMinutos`, igual que
  `retentionDays` usa `0` para «sin límite». Una empresa sin la clave vale `480`.
- **S6** · Textos que la Spec no fija, tomados de RF-52 o del patrón del núcleo (issue, Notas):
  - título «Cierre por inactividad» (nombre de RF-52);
  - etiqueta «Cerrar una sesión sin uso después de» (RF-52: «cuándo se cierra una sesión sin uso»);
  - opciones «30 minutos», «1 hora», «8 horas» y «Nunca» (RF-52);
  - aviso «Cierre por inactividad guardado» (patrón «Nombre de la empresa guardado» de `seccion-empresa.tsx`);
  - error 400 «Plazo de inactividad no válido» (patrón «Rol no válido», `capabase.ts:586`);
  - etiqueta de bitácora «cierre por inactividad» (patrón `SETTING_LABELS`, `capabase.ts:139`);
  - código `sesion_inactiva` (campo `code` de `HttpError`, serializado en `handler.ts:547`).
- **S7** · La vuelta usa `/entrar?volver=<ruta>&motivo=inactividad`, con el `volver` de RF-35 · P1. El middleware no
  interviene: la cookie sigue presente y el 401 llega por la API. El proveedor de sesión del nicho redirige usando
  `window.location.pathname + window.location.search` como ruta actual.
- **S8** · Las pantallas cambian solo en el nicho jurídico: ADR-050 cierra el producto jurídico y la skill `stack-app`
  dice que solo se despliega `juridico`. El núcleo cierra igual las sesiones del genérico, que conserva su vuelta a `/`.
- **S9** · Un cierre por otra causa conserva el 401 genérico (C19). La Spec solo da el texto de RF-52 para la sesión «sin
  uso», y RF-50 · P6 (issue §Respuestas) pide que las sesiones cerradas al enlazar Google «respondan 401», sin otro texto.

## 7. Preguntas abiertas
Ninguna. Ninguna respuesta del issue es de RF-52. Los puntos sin fuente se resolvieron con el supuesto más simple que
pide el issue (S1 a S9), y smorales-ia puede corregirlos en la revisión.

## 8. Fuera de la Spec
- Nada. El issue no pide sobre RF-52 nada distinto de lo que dice la Spec.
