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
