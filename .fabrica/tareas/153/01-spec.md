# Spec · tarea 153 · Enlace de alta de operador: nunca en el log y en la respuesta solo fuera de producción (RF-14)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #153

## 1. Objetivo
El enlace de alta de un operador abre la consola completa: el secreto TOTP sale del mismo token
(`capabase_core/src/plataforma/operadores.ts:124-127`). Hoy se escribe en el log al arrancar con el proveedor `consola`
y vuelve en la respuesta de invitar también en producción. Con este cambio el enlace nunca va al log: sin proveedor de
correo, el log avisa que falta configurarlo. Y `POST plataforma/operators` solo devuelve `enlace` con el proveedor
`consola` fuera de producción. El cambio protege a quien opera la plataforma, en todos los nichos (núcleo).

## 2. Contexto (fuentes)
- **RF-14** (Spec §1.5, leída por el mapa, sin ⚠): «Si no hay operadores y existe `CAPABASE_OPERADOR_EMAIL`, al arrancar se
  envía un enlace de alta (sin proveedor de correo, el log avisa que falta configurarlo, sin el enlace; el enlace nunca se
  escribe en el log)» y «con `CORREO_PROVEEDOR` en `consola` y fuera de producción (`NODE_ENV` distinto de `production`),
  la respuesta 201 trae `enlace`; en producción o con otro proveedor, nunca».
- **RF-26** (Spec §1.7): `CORREO_PROVEEDOR` = `consola` «por omisión», `brevo` o `webhook`. La línea de log de `consola`
  va «sin el token ni el correo completo». El contrato del adaptador no cambia.
- **RN-09** (Spec §1.1): sin proveedor de correo configurado, el sistema funciona igual.
- **RF-30** (Spec §1.7): textos de `alta_operador`. No cambian.
- **ADR-034** (consola del operador, TOTP obligatorio, avisos por Brevo o webhook): contexto. No tiene regla propia del log.
- **RO-119** (`docs/brain/reglas/tests.md`): si una prueba busca texto en el código, se salta los comentarios.
- **RO-118** (`docs/brain/reglas/capa-servidor.md`): sin ruta nueva. Las pruebas nuevas que muten con cookie siguen la
  forma de las vecinas de `operadores.test.ts`.
- Código medido (FA-48), el problema existe todavía. `operadores.ts:150-152` escribe `enviado.enlace` con `console.info`
  si `correo.proveedor === "consola"`. `operadores.ts:306` devuelve `enlace` con solo `correo.proveedor === "consola"`,
  sin mirar `NODE_ENV`. `client-types.ts:38` dice «`enlace` llega solo con el proveedor de correo `consola` (desarrollo)».
  La prueba `operadores.test.ts` › «C6 · sin correo el enlace sale una vez en el log» (línea 261) exige el comportamiento
  que RF-14 prohíbe.

## 3. Alcance
**SÍ**
- Al arrancar, ninguna línea del log lleva el enlace ni el token de alta, en ningún ambiente ni con ningún proveedor.
- Al arrancar con el proveedor efectivo `consola` (sin `CORREO_PROVEEDOR`, o con `brevo`/`webhook` sin sus variables), se
  crea el enlace igual que hoy. El log trae una línea que avisa que falta configurar el correo, sin el enlace.
- Con un proveedor real (`brevo` o `webhook`) no sale esa línea de aviso.
- `POST plataforma/operators` (201) trae `enlace` solo si el proveedor es `consola` y `NODE_ENV` no es `production`.
  En producción (con `consola`), o con `brevo` o `webhook` en cualquier ambiente, la respuesta es `{ ok, email }` sin
  `enlace`.
- El comentario de `InvitacionOperador` en `client-types.ts` y los comentarios de `arrancar` e `invitar` en
  `operadores.ts` dicen la regla nueva.
- Pruebas de los dos casos, producción y desarrollo, en `operadores.test.ts`. La prueba C6 actual se reescribe porque
  contradice RF-14. La C30 actual se acota a fuera de producción.

**NO**
- Cambiar `capabase_core/src/avisos/correo.ts`: ni `correoFromEnv`, ni la línea de `correoConsola`, ni su contrato
  (`Correo.proveedor` sigue siendo lo que RF-14 lee). No se agrega un aviso general cuando el adaptador cae en `consola`
  (ver §8).
- Editar `capabase_core/test/operadores-correo-real.test.ts`: tiene que seguir en verde sin cambios (C9).
- Tocar el handler (`capabase_core/src/api/**`), `RUTAS`, el SDK `client.ts` o la pantalla de la consola
  (`capa_estructura_sass/src/plataforma/**`, incluido su comentario de `controlador.ts:242`).
- Cambiar el 502 «No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos.», los textos de RF-30, el
  vencimiento de 24 horas, la regla de un solo enlace vigente (C5 actual) o la línea de error de `enviarAlta`, que ya sale
  sin el enlace.
- Otros enlaces de un solo uso (invitación de empresa, recuperar contraseña, verificar correo): no son de RF-14.
- Variables de entorno nuevas o cambios en `docs/brain/**`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/operadores.ts` | modificar | `arrancar`: quita el enlace del log y, con proveedor `consola`, avisa que falta configurar el correo. `invitar`: `enlace` solo con `consola` y `NODE_ENV` distinto de `production`. Comentarios de los dos métodos. |
| `capabase_core/src/client-types.ts` | modificar | comentario de `InvitacionOperador` (línea 38) |
| `capabase_core/test/operadores.test.ts` | modificar | C1–C6 y C8: reescribe la C6 actual, acota la C30 actual y agrega los casos de producción y desarrollo |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/153/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** «Líneas del log» = todas las llamadas a `console.log`, `console.info`, `console.warn`, `console.error` y
`console.debug`, espiadas con `vi.spyOn`, con sus argumentos unidos con `String` y un espacio. `BASE` =
`https://app.example.com/plataforma/alta?t=` (con `CAPABASE_APP_URL` = `https://app.example.com`, como en el archivo).

- **C1** · Dado `NODE_ENV` = `development` (`vi.stubEnv`), `CAPABASE_OPERADOR_EMAIL` = `op@example.com`, una base
  `MemoryStore` vacía (sin operadores ni enlaces) y el correo `correoFromEnv({})` (proveedor `consola`) · Cuando el motor
  arranca (`await app.whenReady()`) · Entonces `tokens` tiene exactamente 1 registro `tipo: "alta_operador"` con
  `email: "op@example.com"`. Ninguna línea del log contiene `plataforma/alta?t=`. Exactamente una línea del log cumple
  `/falta configurar/i` y `/correo/i` a la vez.
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C1 · sin proveedor de correo el arranque avisa en el log sin el enlace»
- **C2** · Dado `NODE_ENV` = `production`, el mismo correo de operador, una base vacía y el correo
  `correoFromEnv({ CORREO_PROVEEDOR: "brevo" })` sin `BREVO_API_KEY` ni `CORREO_REMITENTE` (`app.correo.proveedor` es
  `"consola"`) · Cuando el motor arranca · Entonces `tokens` tiene 1 registro `alta_operador` para `op@example.com`.
  Ninguna línea del log contiene `plataforma/alta?t=`. Exactamente una cumple `/falta configurar/i` y `/correo/i`.
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C2 · en producción con Brevo sin sus variables el arranque avisa sin el enlace»
- **C3** · Dado `NODE_ENV` = `production`, una base vacía y un doble de correo con `proveedor: "brevo"` que envía sin
  fallar · Cuando el motor arranca · Entonces `enviar` se llama 1 vez con `para: "op@example.com"` y su `texto` contiene
  `BASE`. Ninguna línea del log contiene `plataforma/alta?t=` ni cumple `/falta configurar/i`.
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C3 · con proveedor real el arranque no avisa ni escribe el enlace»
- **C4** · Dado `NODE_ENV` = `production` y un operador activo `op@example.com` con sesión, armado una vez con
  `correoFromEnv({})` y otra con `correoFromEnv({ CORREO_PROVEEDOR: "consola" })` · Cuando hace
  `POST plataforma/operators` con `{ "email": "otro@example.com" }` · Entonces responde 201. `Object.keys` del JSON es
  exactamente `["ok", "email"]` (`ok: true`, `email: "otro@example.com"`). El texto de la respuesta no contiene
  `plataforma/alta?t=`. `tokens` tiene 1 registro `alta_operador` con `email: "otro@example.com"`. Ninguna línea del log
  desde el POST contiene `plataforma/alta?t=`.
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C4 · en producción la invitación con consola no devuelve el enlace»
- **C5** · Dado `NODE_ENV` = `development` (y, en una segunda corrida del caso, `test`), un operador activo con sesión y el
  correo `correoFromEnv({})` · Cuando hace `POST plataforma/operators` con `{ "email": "otro@example.com" }` · Entonces
  responde 201 y el JSON trae `enlace`, un texto que empieza con `BASE`. El SHA-256 del resto del enlace es igual al
  `hash` del registro `alta_operador` de `otro@example.com`. `GET plataforma/auth/setup/<ese resto>` responde 200 con
  `email: "otro@example.com"`. Ninguna línea del log desde el POST contiene `plataforma/alta?t=`.
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C5 · fuera de producción la invitación con consola devuelve el enlace»
- **C6** · Dado `NODE_ENV` = `development`, un operador activo con sesión y un doble de correo con
  `proveedor: "webhook"` (y, en una segunda corrida del caso, `"brevo"`) que envía sin fallar · Cuando hace
  `POST plataforma/operators` con `{ "email": "otro@example.com" }` · Entonces responde 201 y `Object.keys` del JSON no
  contiene `"enlace"`.
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C6 · con otro proveedor la invitación nunca devuelve el enlace»
- **C7** · Dado `capabase_core/src/client-types.ts` · Cuando se lee la línea de comentario justo encima de
  `export interface InvitacionOperador` · Entonces esa línea contiene `consola`, `NODE_ENV` y `production`. Hoy la
  línea 38 no contiene `NODE_ENV`, así que el criterio falla antes del cambio.
  · **Verifica:** `grep -B1 "export interface InvitacionOperador" capabase_core/src/client-types.ts | head -1 | grep -c "NODE_ENV.*production\|production.*NODE_ENV"`
  imprime `1`, y la misma línea contiene `consola`. Es un comentario: no lo mide vitest.
- **C8** · Dado `capabase_core/src/plataforma/operadores.ts` · Cuando se busca la frase que hoy documenta el enlace en
  el log · Entonces `grep -c "el enlace sale una vez en el log" capabase_core/src/plataforma/operadores.ts` imprime `0`.
  Hoy imprime `1` (línea 138).
  · **Verifica:** ese comando. Es un comentario: no lo mide vitest.
- **C9** · Dado el cambio construido · Cuando se corre
  `pnpm --filter @capabase/core exec vitest run test/operadores.test.ts test/operadores-correo-real.test.ts` · Entonces
  termina con código 0, y `git diff origin/dev...HEAD --stat -- capabase_core/test/operadores-correo-real.test.ts ':(exclude).fabrica'`
  no imprime nada (esa prueba no cambió).
  · **Verifica:** esos dos comandos y su salida.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura nueva en la base ni en el orquestador. `tokens` se escribe igual que hoy
  (`createToken`/`revokeTokens`). El correo de alta se envía igual. Nada irreversible cambia.
- **Riesgo de seguridad:** es un arreglo de seguridad, porque el enlace equivale al secreto TOTP del alta. Lo que sube
  el riesgo: dejar el enlace o el token en otra línea del log (p. ej. en el aviso nuevo, o interpolando el texto del
  correo), o leer `NODE_ENV` de modo que un valor ausente o distinto de `production` en un despliegue real devuelva el
  enlace. En Railway, `NODE_ENV` de producción sale de la plataforma y del build de Next, no de este cambio.
- **Nivel esperado: alto.** `capabase_core/src/plataforma/operadores.ts` cae en `riesgo.reglas_proyecto` de
  `factory.config.json` (`capabase_core/src/plataforma/**`, alto, `excepto_tests`). Las pruebas no suben el nivel. Lo
  subiría más (y lo sacaría del alcance) tocar `capabase_core/src/avisos/**` o `src/api/**`. Lo revisa
  `<responsable>`, sin auto-merge.
- **Carril:** `sin-ui`. Son código del núcleo y sus pruebas, sin pantalla ni Route Handler de una app.
- **S1 · «con `CORREO_PROVEEDOR` en `consola`» se lee como el proveedor efectivo del adaptador (`correo.proveedor`).**
  Fuente: RF-26, donde `consola` es el valor «por omisión». El comentario de `Correo.proveedor` en `correo.ts:54` dice
  «RF-14 lo lee para decidir si devuelve el enlace». La prueba C30 actual arma el correo con `correoFromEnv({})` y espera
  el enlace. Consecuencia: fuera de producción, un `brevo` o `webhook` sin sus variables cae en `consola` y la invitación
  devuelve el enlace. Como el correo no sale, es la única forma de entregarlo en desarrollo. En producción no cambia
  nada: nunca hay enlace. La recepción suponía la lectura literal de la variable. Ver P1. Ningún criterio fija el caso de
  desarrollo con Brevo mal configurado.
- **S2 · «sin proveedor de correo» (aviso del log) = proveedor efectivo `consola`.** Fuente: RN-09 («sin proveedor de
  correo configurado») y `correoFromEnv` (`correo.ts:66-78`). Por eso C2 espera el aviso con `brevo` sin sus variables.
- **S3 · El texto del aviso no es un literal de la Spec.** RF-14 dice qué avisa, no con qué palabras. Es una línea del
  log del servidor, no un mensaje en pantalla (skill `reglas-proyecto` §Mensajes rige lo visible). C1 y C2 solo exigen
  que diga «falta configurar» y «correo», el verbo de RF-14. El resto lo redacta el constructor: en español, sin
  exclamaciones, sin el enlace, el token, el correo completo ni el valor de ningún secreto. Puede nombrar variables por
  su nombre, como ya hace `operadores.ts:144`.
- **S4 · Efecto en desarrollo:** sin el enlace en el log, el primer operador de un ambiente sin correo real solo lo
  recibe invitándolo desde otro operador o configurando Brevo. `dev` ya tiene `BREVO_API_KEY`
  (`docs/brain/puesta-en-marcha.md:72-79`), así que hoy no queda sin acceso. Es lo que pide RF-14.

## 7. Preguntas abiertas
- P1 · Fuera de producción, con `CORREO_PROVEEDOR=brevo` sin `BREVO_API_KEY` (el adaptador cae en `consola`), ¿la
  invitación devuelve `enlace`? La spec sigue S1 (sí, por el proveedor efectivo). La otra lectura exige tocar
  `avisos/correo.ts`. · **Bloquea:** no · **Se resuelve con:** RF-26 («`consola` (por omisión…)») y `correo.ts:54`. Si
  `<responsable>` prefiere la lectura literal, va en otra tarea que abra `avisos/**`.

## 8. Fuera de la Spec
- Avisar en el log cada vez que `correoFromEnv` cae en `consola` por falta de `BREVO_API_KEY`, `CORREO_REMITENTE` o
  `CORREO_WEBHOOK_*` («Qué pasa hoy», tercer punto del issue). RF-26 dice que un proveedor sin sus variables cae en
  `consola` sin impedir el arranque, pero no pide aviso. Esta tarea solo cubre el aviso del arranque del primer operador
  (RF-14). Un aviso general sería una regla nueva de RF-26.
